-- =====================================================
-- App Huerta - Row Level Security Policies
-- Ejecutar después de 01_tables.sql
-- =====================================================

-- Función helper para obtener el rol del usuario actual
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT rol_id FROM usuarios WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Función helper para verificar si es admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN get_user_role() = 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Función helper para verificar si es empleado
CREATE OR REPLACE FUNCTION is_empleado()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN get_user_role() = 2;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Función helper para verificar si es cliente
CREATE OR REPLACE FUNCTION is_cliente()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN get_user_role() = 3;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- =====================================================
-- ROLES - Solo lectura para todos, admin gestiona
-- =====================================================
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "roles_select" ON roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "roles_admin" ON roles FOR ALL TO authenticated USING (is_admin());

-- =====================================================
-- USUARIOS
-- =====================================================
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- Admin ve todo
CREATE POLICY "usuarios_admin_all" ON usuarios FOR ALL TO authenticated
  USING (is_admin());

-- Empleados ven todos pero solo editan el suyo
CREATE POLICY "usuarios_empleado_select" ON usuarios FOR SELECT TO authenticated
  USING (is_empleado());
CREATE POLICY "usuarios_empleado_update" ON usuarios FOR UPDATE TO authenticated
  USING (is_empleado() AND id = auth.uid())
  WITH CHECK (is_empleado() AND id = auth.uid());

-- Clientes solo ven y editan el suyo
CREATE POLICY "usuarios_cliente_select" ON usuarios FOR SELECT TO authenticated
  USING (is_cliente() AND id = auth.uid());
CREATE POLICY "usuarios_cliente_update" ON usuarios FOR UPDATE TO authenticated
  USING (is_cliente() AND id = auth.uid())
  WITH CHECK (is_cliente() AND id = auth.uid());

-- Permitir insert durante registro (sin rol aún)
CREATE POLICY "usuarios_insert_self" ON usuarios FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

-- =====================================================
-- CATEGORÍAS - Todos ven, admin gestiona
-- =====================================================
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "categorias_select" ON categorias FOR SELECT TO authenticated USING (true);
CREATE POLICY "categorias_admin" ON categorias FOR ALL TO authenticated USING (is_admin());

-- =====================================================
-- PRODUCTOS - Todos ven activos, admin/empleado gestionan
-- =====================================================
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "productos_select" ON productos FOR SELECT TO authenticated USING (true);
CREATE POLICY "productos_admin" ON productos FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "productos_empleado_update" ON productos FOR UPDATE TO authenticated
  USING (is_empleado());

-- =====================================================
-- PRODUCTO HISTORIAL
-- =====================================================
ALTER TABLE producto_historial ENABLE ROW LEVEL SECURITY;

CREATE POLICY "prod_hist_select" ON producto_historial FOR SELECT TO authenticated
  USING (is_admin() OR is_empleado());
CREATE POLICY "prod_hist_insert" ON producto_historial FOR INSERT TO authenticated
  WITH CHECK (is_admin() OR is_empleado());

-- =====================================================
-- COMBO DETALLE
-- =====================================================
ALTER TABLE combo_detalle ENABLE ROW LEVEL SECURITY;

CREATE POLICY "combo_det_select" ON combo_detalle FOR SELECT TO authenticated USING (true);
CREATE POLICY "combo_det_admin" ON combo_detalle FOR ALL TO authenticated USING (is_admin());

-- =====================================================
-- PEDIDOS
-- =====================================================
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;

-- Admin acceso total
CREATE POLICY "pedidos_admin" ON pedidos FOR ALL TO authenticated USING (is_admin());

-- Empleado ve todos, modifica estados
CREATE POLICY "pedidos_empleado_select" ON pedidos FOR SELECT TO authenticated
  USING (is_empleado());
CREATE POLICY "pedidos_empleado_update" ON pedidos FOR UPDATE TO authenticated
  USING (is_empleado());

-- Cliente ve y gestiona solo los suyos
CREATE POLICY "pedidos_cliente_select" ON pedidos FOR SELECT TO authenticated
  USING (is_cliente() AND cliente_id = auth.uid());
CREATE POLICY "pedidos_cliente_insert" ON pedidos FOR INSERT TO authenticated
  WITH CHECK (is_cliente() AND cliente_id = auth.uid());
CREATE POLICY "pedidos_cliente_update" ON pedidos FOR UPDATE TO authenticated
  USING (is_cliente() AND cliente_id = auth.uid() AND estado = 'nuevo');
CREATE POLICY "pedidos_cliente_delete" ON pedidos FOR DELETE TO authenticated
  USING (is_cliente() AND cliente_id = auth.uid() AND estado = 'nuevo');

-- =====================================================
-- PEDIDO DETALLE
-- =====================================================
ALTER TABLE pedido_detalle ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ped_det_admin" ON pedido_detalle FOR ALL TO authenticated USING (is_admin());

CREATE POLICY "ped_det_empleado_select" ON pedido_detalle FOR SELECT TO authenticated
  USING (is_empleado());
CREATE POLICY "ped_det_empleado_update" ON pedido_detalle FOR UPDATE TO authenticated
  USING (is_empleado());

CREATE POLICY "ped_det_cliente_select" ON pedido_detalle FOR SELECT TO authenticated
  USING (is_cliente() AND EXISTS (
    SELECT 1 FROM pedidos WHERE pedidos.id = pedido_detalle.pedido_id AND pedidos.cliente_id = auth.uid()
  ));
CREATE POLICY "ped_det_cliente_insert" ON pedido_detalle FOR INSERT TO authenticated
  WITH CHECK (is_cliente() AND EXISTS (
    SELECT 1 FROM pedidos WHERE pedidos.id = pedido_detalle.pedido_id AND pedidos.cliente_id = auth.uid() AND pedidos.estado = 'nuevo'
  ));
CREATE POLICY "ped_det_cliente_update" ON pedido_detalle FOR UPDATE TO authenticated
  USING (is_cliente() AND EXISTS (
    SELECT 1 FROM pedidos WHERE pedidos.id = pedido_detalle.pedido_id AND pedidos.cliente_id = auth.uid() AND pedidos.estado = 'nuevo'
  ));
CREATE POLICY "ped_det_cliente_delete" ON pedido_detalle FOR DELETE TO authenticated
  USING (is_cliente() AND EXISTS (
    SELECT 1 FROM pedidos WHERE pedidos.id = pedido_detalle.pedido_id AND pedidos.cliente_id = auth.uid() AND pedidos.estado = 'nuevo'
  ));

-- =====================================================
-- HISTORIAL PEDIDOS
-- =====================================================
ALTER TABLE historial_pedidos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hist_ped_select" ON historial_pedidos FOR SELECT TO authenticated
  USING (is_admin() OR is_empleado() OR EXISTS (
    SELECT 1 FROM pedidos WHERE pedidos.id = historial_pedidos.pedido_id AND pedidos.cliente_id = auth.uid()
  ));
CREATE POLICY "hist_ped_insert" ON historial_pedidos FOR INSERT TO authenticated
  WITH CHECK (true);

-- =====================================================
-- LIQUIDACIONES
-- =====================================================
ALTER TABLE liquidaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "liq_admin" ON liquidaciones FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "liq_empleado_select" ON liquidaciones FOR SELECT TO authenticated
  USING (is_empleado() AND empleado_id = auth.uid());
CREATE POLICY "liq_empleado_update" ON liquidaciones FOR UPDATE TO authenticated
  USING (is_empleado() AND empleado_id = auth.uid() AND estado = 'pendiente_aceptacion');

-- =====================================================
-- LIQUIDACIÓN ITEMS
-- =====================================================
ALTER TABLE liquidacion_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "liq_items_admin" ON liquidacion_items FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "liq_items_empleado_select" ON liquidacion_items FOR SELECT TO authenticated
  USING (is_empleado() AND EXISTS (
    SELECT 1 FROM liquidaciones WHERE liquidaciones.id = liquidacion_items.liquidacion_id AND liquidaciones.empleado_id = auth.uid()
  ));

-- =====================================================
-- INGRESOS Y GASTOS (Maestro)
-- =====================================================
ALTER TABLE ingresos_gastos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ing_gas_select" ON ingresos_gastos FOR SELECT TO authenticated
  USING (is_admin() OR is_empleado());
CREATE POLICY "ing_gas_admin" ON ingresos_gastos FOR ALL TO authenticated USING (is_admin());

-- =====================================================
-- MOVIMIENTOS
-- =====================================================
ALTER TABLE movimientos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mov_admin" ON movimientos FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "mov_empleado_select" ON movimientos FOR SELECT TO authenticated
  USING (is_empleado());
CREATE POLICY "mov_empleado_insert" ON movimientos FOR INSERT TO authenticated
  WITH CHECK (is_empleado());

-- =====================================================
-- AUDITORÍA - Solo admin lee, todos insertan
-- =====================================================
ALTER TABLE auditoria ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_select" ON auditoria FOR SELECT TO authenticated
  USING (is_admin());
CREATE POLICY "audit_insert" ON auditoria FOR INSERT TO authenticated
  WITH CHECK (true);

-- =====================================================
-- NOTIFICACIONES
-- =====================================================
ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notif_select" ON notificaciones FOR SELECT TO authenticated
  USING (usuario_id = auth.uid());
CREATE POLICY "notif_update" ON notificaciones FOR UPDATE TO authenticated
  USING (usuario_id = auth.uid());
CREATE POLICY "notif_insert" ON notificaciones FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "notif_admin" ON notificaciones FOR ALL TO authenticated USING (is_admin());

-- =====================================================
-- STORAGE BUCKET para imágenes de productos
-- =====================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('productos', 'productos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "productos_images_select" ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'productos');
CREATE POLICY "productos_images_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'productos' AND (is_admin() OR is_empleado()));
CREATE POLICY "productos_images_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'productos' AND (is_admin() OR is_empleado()));
CREATE POLICY "productos_images_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'productos' AND is_admin());
