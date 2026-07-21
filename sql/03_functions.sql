-- =====================================================
-- App Huerta - Funciones PL/pgSQL
-- Ejecutar después de 02_rls_policies.sql
-- =====================================================

-- Función para obtener stats del dashboard del admin
CREATE OR REPLACE FUNCTION get_admin_dashboard_stats()
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'pedidos_pendientes', (SELECT COUNT(*) FROM pedidos WHERE estado = 'nuevo'),
    'pedidos_en_preparacion', (SELECT COUNT(*) FROM pedidos WHERE estado = 'en_preparacion'),
    'pedidos_listos', (SELECT COUNT(*) FROM pedidos WHERE estado = 'listo'),
    'ventas_dia', (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE fecha = CURRENT_DATE AND estado IN ('listo', 'entregado')),
    'ventas_mes', (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE DATE_TRUNC('month', fecha) = DATE_TRUNC('month', CURRENT_DATE) AND estado IN ('listo', 'entregado')),
    'comisiones_pendientes', (SELECT COALESCE(SUM(total), 0) FROM liquidaciones WHERE estado IN ('pendiente_pago', 'pendiente_aceptacion')),
    'ingresos_mes', (SELECT COALESCE(SUM(importe), 0) FROM movimientos WHERE tipo = 'ingreso' AND DATE_TRUNC('month', fecha) = DATE_TRUNC('month', CURRENT_DATE)),
    'gastos_mes', (SELECT COALESCE(SUM(importe), 0) FROM movimientos WHERE tipo = 'gasto' AND DATE_TRUNC('month', fecha) = DATE_TRUNC('month', CURRENT_DATE))
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para obtener stats del dashboard del empleado
CREATE OR REPLACE FUNCTION get_empleado_dashboard_stats(p_empleado_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'pedidos_pendientes', (SELECT COUNT(*) FROM pedidos WHERE estado IN ('nuevo', 'en_preparacion')),
    'pedidos_asignados', (SELECT COUNT(*) FROM pedidos WHERE estado = 'en_preparacion'),
    'comisiones_acumuladas', (SELECT COALESCE(SUM(total), 0) FROM liquidaciones WHERE empleado_id = p_empleado_id AND estado = 'finalizada')
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para obtener stats del dashboard del cliente
CREATE OR REPLACE FUNCTION get_cliente_dashboard_stats(p_cliente_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'mis_pedidos_total', (SELECT COUNT(*) FROM pedidos WHERE cliente_id = p_cliente_id),
    'pedido_actual', (SELECT json_build_object('id', id, 'numero', numero, 'estado', estado, 'total', total, 'fecha', fecha)
      FROM pedidos WHERE cliente_id = p_cliente_id AND estado NOT IN ('entregado', 'cancelado') ORDER BY created_at DESC LIMIT 1),
    'ultimos_pedidos', (SELECT json_agg(row_to_json(p)) FROM (
      SELECT id, numero, estado, total, fecha FROM pedidos WHERE cliente_id = p_cliente_id ORDER BY created_at DESC LIMIT 5
    ) p)
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para calcular precio del combo
CREATE OR REPLACE FUNCTION calculate_combo_price(p_combo_id INTEGER)
RETURNS DECIMAL AS $$
DECLARE
  total DECIMAL;
BEGIN
  SELECT COALESCE(SUM(cd.cantidad * p.precio), 0)
    INTO total
    FROM combo_detalle cd
    JOIN productos p ON p.id = cd.producto_id
    WHERE cd.combo_id = p_combo_id;
  RETURN total;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para reportes de ventas por período
CREATE OR REPLACE FUNCTION get_ventas_por_periodo(p_desde DATE, p_hasta DATE)
RETURNS TABLE (fecha DATE, total DECIMAL, cantidad_pedidos BIGINT) AS $$
BEGIN
  RETURN QUERY
  SELECT p.fecha, COALESCE(SUM(p.total), 0) AS total, COUNT(*) AS cantidad_pedidos
    FROM pedidos p
    WHERE p.fecha BETWEEN p_desde AND p_hasta
      AND p.estado IN ('listo', 'entregado')
    GROUP BY p.fecha
    ORDER BY p.fecha;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para reportes de ventas por producto
CREATE OR REPLACE FUNCTION get_ventas_por_producto(p_desde DATE, p_hasta DATE)
RETURNS TABLE (producto_id INTEGER, producto_nombre VARCHAR, cantidad_total DECIMAL, total DECIMAL) AS $$
BEGIN
  RETURN QUERY
  SELECT pd.producto_id, pr.nombre AS producto_nombre,
    COALESCE(SUM(pd.cantidad), 0) AS cantidad_total,
    COALESCE(SUM(pd.subtotal), 0) AS total
    FROM pedido_detalle pd
    JOIN pedidos p ON p.id = pd.pedido_id
    JOIN productos pr ON pr.id = pd.producto_id
    WHERE p.fecha BETWEEN p_desde AND p_hasta
      AND p.estado IN ('listo', 'entregado')
    GROUP BY pd.producto_id, pr.nombre
    ORDER BY total DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para reportes de ventas por cliente
CREATE OR REPLACE FUNCTION get_ventas_por_cliente(p_desde DATE, p_hasta DATE)
RETURNS TABLE (cliente_id UUID, cliente_nombre TEXT, cantidad_pedidos BIGINT, total DECIMAL) AS $$
BEGIN
  RETURN QUERY
  SELECT p.cliente_id, (u.nombre || ' ' || u.apellido)::TEXT AS cliente_nombre,
    COUNT(*) AS cantidad_pedidos,
    COALESCE(SUM(p.total), 0) AS total
    FROM pedidos p
    JOIN usuarios u ON u.id = p.cliente_id
    WHERE p.fecha BETWEEN p_desde AND p_hasta
      AND p.estado IN ('listo', 'entregado')
    GROUP BY p.cliente_id, u.nombre, u.apellido
    ORDER BY total DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función de rentabilidad
CREATE OR REPLACE FUNCTION get_rentabilidad(p_desde DATE, p_hasta DATE)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'ventas', (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE fecha BETWEEN p_desde AND p_hasta AND estado IN ('listo', 'entregado')),
    'ingresos', (SELECT COALESCE(SUM(importe), 0) FROM movimientos WHERE tipo = 'ingreso' AND fecha BETWEEN p_desde AND p_hasta),
    'gastos', (SELECT COALESCE(SUM(importe), 0) FROM movimientos WHERE tipo = 'gasto' AND fecha BETWEEN p_desde AND p_hasta),
    'comisiones', (SELECT COALESCE(SUM(total), 0) FROM liquidaciones WHERE estado = 'finalizada' AND fecha_desde >= p_desde AND fecha_hasta <= p_hasta)
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
