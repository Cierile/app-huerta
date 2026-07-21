-- =====================================================
-- App Huerta - Triggers de Auditoría
-- Ejecutar después de 03_functions.sql
-- =====================================================

-- Función genérica de auditoría
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
DECLARE
  old_data JSONB;
  new_data JSONB;
  action_type TEXT;
  entity_id TEXT;
  user_name TEXT;
BEGIN
  -- Obtener nombre del usuario
  SELECT (nombre || ' ' || apellido) INTO user_name FROM usuarios WHERE id = auth.uid();

  IF TG_OP = 'DELETE' THEN
    old_data = to_jsonb(OLD);
    new_data = NULL;
    action_type = 'eliminar';
    entity_id = OLD.id::TEXT;
  ELSIF TG_OP = 'UPDATE' THEN
    old_data = to_jsonb(OLD);
    new_data = to_jsonb(NEW);
    action_type = 'modificar';
    entity_id = NEW.id::TEXT;
  ELSIF TG_OP = 'INSERT' THEN
    old_data = NULL;
    new_data = to_jsonb(NEW);
    action_type = 'crear';
    entity_id = NEW.id::TEXT;
  END IF;

  INSERT INTO auditoria (usuario_id, usuario_nombre, accion, entidad, entidad_id, valor_anterior, valor_nuevo)
  VALUES (auth.uid(), user_name, action_type, TG_TABLE_NAME, entity_id, old_data, new_data);

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Triggers de auditoría para cada tabla
CREATE TRIGGER tr_audit_usuarios AFTER INSERT OR UPDATE OR DELETE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_categorias AFTER INSERT OR UPDATE OR DELETE ON categorias
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_productos AFTER INSERT OR UPDATE OR DELETE ON productos
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_pedidos AFTER INSERT OR UPDATE OR DELETE ON pedidos
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_pedido_detalle AFTER INSERT OR UPDATE OR DELETE ON pedido_detalle
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_liquidaciones AFTER INSERT OR UPDATE OR DELETE ON liquidaciones
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_liquidacion_items AFTER INSERT OR UPDATE OR DELETE ON liquidacion_items
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_ingresos_gastos AFTER INSERT OR UPDATE OR DELETE ON ingresos_gastos
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER tr_audit_movimientos AFTER INSERT OR UPDATE OR DELETE ON movimientos
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- Trigger para registrar cambios de estado en pedidos
CREATE OR REPLACE FUNCTION track_pedido_estado()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.estado IS DISTINCT FROM NEW.estado THEN
    INSERT INTO historial_pedidos (pedido_id, estado_anterior, estado_nuevo, usuario_id)
    VALUES (NEW.id, OLD.estado, NEW.estado, auth.uid());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER tr_pedido_estado_change AFTER UPDATE ON pedidos
  FOR EACH ROW WHEN (OLD.estado IS DISTINCT FROM NEW.estado)
  EXECUTE FUNCTION track_pedido_estado();

-- Trigger para notificación cuando pedido está listo
CREATE OR REPLACE FUNCTION notify_pedido_listo()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.estado = 'listo' AND OLD.estado != 'listo' THEN
    INSERT INTO notificaciones (usuario_id, titulo, mensaje, tipo, url)
    VALUES (
      NEW.cliente_id,
      'Tu pedido está listo',
      'Tu pedido ' || NEW.numero || ' ya está preparado y listo para retirar.',
      'pedido',
      '/pedidos/' || NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER tr_pedido_notify_listo AFTER UPDATE ON pedidos
  FOR EACH ROW WHEN (NEW.estado = 'listo' AND OLD.estado != 'listo')
  EXECUTE FUNCTION notify_pedido_listo();
