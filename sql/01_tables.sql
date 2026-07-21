-- =====================================================
-- App Huerta - Schema de Base de Datos
-- Ejecutar en Supabase SQL Editor
-- =====================================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. ROLES
-- =====================================================
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(50) NOT NULL UNIQUE,
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 2. USUARIOS (extiende auth.users de Supabase)
-- =====================================================
CREATE TABLE usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  usuario VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  telefono VARCHAR(50),
  direccion TEXT,
  rol_id INTEGER NOT NULL REFERENCES roles(id) DEFAULT 3,
  activo BOOLEAN DEFAULT TRUE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_usuarios_rol ON usuarios(rol_id);
CREATE INDEX idx_usuarios_activo ON usuarios(activo);
CREATE INDEX idx_usuarios_email ON usuarios(email);

-- =====================================================
-- 3. CATEGORÍAS
-- =====================================================
CREATE TABLE categorias (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  descripcion TEXT,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. PRODUCTOS
-- =====================================================
CREATE TABLE productos (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(50) NOT NULL UNIQUE,
  nombre VARCHAR(200) NOT NULL,
  descripcion TEXT,
  categoria_id INTEGER REFERENCES categorias(id),
  precio DECIMAL(12,2) NOT NULL DEFAULT 0,
  comision_porcentaje DECIMAL(5,2) DEFAULT 0,
  imagen_url TEXT,
  activo BOOLEAN DEFAULT TRUE,
  controla_stock BOOLEAN DEFAULT FALSE,
  stock_actual DECIMAL(12,2) DEFAULT 0,
  stock_minimo DECIMAL(12,2) DEFAULT 0,
  es_combo BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_productos_categoria ON productos(categoria_id);
CREATE INDEX idx_productos_activo ON productos(activo);
CREATE INDEX idx_productos_codigo ON productos(codigo);
CREATE INDEX idx_productos_es_combo ON productos(es_combo);

-- =====================================================
-- 5. HISTORIAL DE PRODUCTOS
-- =====================================================
CREATE TABLE producto_historial (
  id SERIAL PRIMARY KEY,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  campo_modificado VARCHAR(100) NOT NULL,
  valor_anterior TEXT,
  valor_nuevo TEXT,
  usuario_id UUID REFERENCES usuarios(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_prod_hist_producto ON producto_historial(producto_id);

-- =====================================================
-- 6. COMBO DETALLE
-- =====================================================
CREATE TABLE combo_detalle (
  id SERIAL PRIMARY KEY,
  combo_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  cantidad DECIMAL(12,2) NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT chk_combo_no_self CHECK (combo_id != producto_id)
);

CREATE INDEX idx_combo_det_combo ON combo_detalle(combo_id);
CREATE INDEX idx_combo_det_producto ON combo_detalle(producto_id);

-- =====================================================
-- 7. PEDIDOS
-- =====================================================
CREATE TABLE pedidos (
  id SERIAL PRIMARY KEY,
  numero VARCHAR(20) NOT NULL UNIQUE,
  cliente_id UUID NOT NULL REFERENCES usuarios(id),
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  hora TIME NOT NULL DEFAULT CURRENT_TIME,
  estado VARCHAR(30) NOT NULL DEFAULT 'nuevo'
    CHECK (estado IN ('nuevo', 'en_preparacion', 'listo', 'entregado', 'cancelado')),
  observaciones TEXT,
  total DECIMAL(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  cerrado_por UUID REFERENCES usuarios(id),
  cerrado_at TIMESTAMPTZ
);

CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id);
CREATE INDEX idx_pedidos_estado ON pedidos(estado);
CREATE INDEX idx_pedidos_fecha ON pedidos(fecha);
CREATE INDEX idx_pedidos_numero ON pedidos(numero);

-- =====================================================
-- 8. PEDIDO DETALLE
-- =====================================================
CREATE TABLE pedido_detalle (
  id SERIAL PRIMARY KEY,
  pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  producto_id INTEGER NOT NULL REFERENCES productos(id),
  cantidad DECIMAL(12,2) NOT NULL DEFAULT 1,
  cantidad_original DECIMAL(12,2),
  precio_unitario DECIMAL(12,2) NOT NULL DEFAULT 0,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  comentario TEXT,
  modificado BOOLEAN DEFAULT FALSE,
  modificado_por UUID REFERENCES usuarios(id),
  modificado_at TIMESTAMPTZ,
  preparado BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ped_det_pedido ON pedido_detalle(pedido_id);
CREATE INDEX idx_ped_det_producto ON pedido_detalle(producto_id);

-- =====================================================
-- 9. HISTORIAL DE PEDIDOS
-- =====================================================
CREATE TABLE historial_pedidos (
  id SERIAL PRIMARY KEY,
  pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  estado_anterior VARCHAR(30),
  estado_nuevo VARCHAR(30) NOT NULL,
  observacion TEXT,
  usuario_id UUID REFERENCES usuarios(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_hist_ped_pedido ON historial_pedidos(pedido_id);

-- =====================================================
-- 10. LIQUIDACIONES
-- =====================================================
CREATE TABLE liquidaciones (
  id SERIAL PRIMARY KEY,
  numero VARCHAR(20) NOT NULL UNIQUE,
  empleado_id UUID NOT NULL REFERENCES usuarios(id),
  fecha_desde DATE NOT NULL,
  fecha_hasta DATE NOT NULL,
  estado VARCHAR(30) NOT NULL DEFAULT 'borrador'
    CHECK (estado IN ('borrador', 'emitida', 'pendiente_aceptacion', 'pendiente_pago', 'finalizada', 'anulada')),
  subtotal DECIMAL(12,2) DEFAULT 0,
  total_descuentos DECIMAL(12,2) DEFAULT 0,
  total DECIMAL(12,2) DEFAULT 0,
  pdf_url TEXT,
  observaciones TEXT,
  aceptada_at TIMESTAMPTZ,
  pagada_at TIMESTAMPTZ,
  created_by UUID REFERENCES usuarios(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_liq_empleado ON liquidaciones(empleado_id);
CREATE INDEX idx_liq_estado ON liquidaciones(estado);
CREATE INDEX idx_liq_fechas ON liquidaciones(fecha_desde, fecha_hasta);

-- =====================================================
-- 11. LIQUIDACIÓN ITEMS
-- =====================================================
CREATE TABLE liquidacion_items (
  id SERIAL PRIMARY KEY,
  liquidacion_id INTEGER NOT NULL REFERENCES liquidaciones(id) ON DELETE CASCADE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('comision', 'descuento', 'bonus')),
  descripcion TEXT NOT NULL,
  pedido_id INTEGER REFERENCES pedidos(id),
  monto DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_liq_items_liq ON liquidacion_items(liquidacion_id);

-- =====================================================
-- 12. MAESTRO DE INGRESOS Y GASTOS (CONCEPTOS)
-- =====================================================
CREATE TABLE ingresos_gastos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(200) NOT NULL,
  tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('ingreso', 'gasto')),
  importe_predeterminado DECIMAL(12,2) DEFAULT 0,
  activo BOOLEAN DEFAULT TRUE,
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ing_gas_tipo ON ingresos_gastos(tipo);
CREATE INDEX idx_ing_gas_activo ON ingresos_gastos(activo);

-- =====================================================
-- 13. MOVIMIENTOS
-- =====================================================
CREATE TABLE movimientos (
  id SERIAL PRIMARY KEY,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('ingreso', 'gasto')),
  concepto_id INTEGER NOT NULL REFERENCES ingresos_gastos(id),
  importe DECIMAL(12,2) NOT NULL,
  observaciones TEXT,
  usuario_id UUID NOT NULL REFERENCES usuarios(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_mov_fecha ON movimientos(fecha);
CREATE INDEX idx_mov_tipo ON movimientos(tipo);
CREATE INDEX idx_mov_concepto ON movimientos(concepto_id);
CREATE INDEX idx_mov_usuario ON movimientos(usuario_id);

-- =====================================================
-- 14. AUDITORÍA
-- =====================================================
CREATE TABLE auditoria (
  id BIGSERIAL PRIMARY KEY,
  usuario_id UUID REFERENCES usuarios(id),
  usuario_nombre VARCHAR(200),
  fecha TIMESTAMPTZ DEFAULT NOW(),
  accion VARCHAR(50) NOT NULL,
  entidad VARCHAR(100) NOT NULL,
  entidad_id TEXT,
  valor_anterior JSONB,
  valor_nuevo JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT
);

CREATE INDEX idx_audit_usuario ON auditoria(usuario_id);
CREATE INDEX idx_audit_fecha ON auditoria(fecha);
CREATE INDEX idx_audit_entidad ON auditoria(entidad);
CREATE INDEX idx_audit_accion ON auditoria(accion);

-- =====================================================
-- 15. NOTIFICACIONES
-- =====================================================
CREATE TABLE notificaciones (
  id SERIAL PRIMARY KEY,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  titulo VARCHAR(200) NOT NULL,
  mensaje TEXT NOT NULL,
  tipo VARCHAR(30) DEFAULT 'info'
    CHECK (tipo IN ('info', 'success', 'warning', 'error', 'pedido')),
  leida BOOLEAN DEFAULT FALSE,
  url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notif_usuario ON notificaciones(usuario_id);
CREATE INDEX idx_notif_leida ON notificaciones(leida);
CREATE INDEX idx_notif_fecha ON notificaciones(created_at);

-- =====================================================
-- FUNCIONES DE ACTUALIZACIÓN AUTOMÁTICA
-- =====================================================

-- Función para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para updated_at
CREATE TRIGGER tr_usuarios_updated BEFORE UPDATE ON usuarios FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_categorias_updated BEFORE UPDATE ON categorias FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_productos_updated BEFORE UPDATE ON productos FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_pedidos_updated BEFORE UPDATE ON pedidos FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_pedido_detalle_updated BEFORE UPDATE ON pedido_detalle FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_liquidaciones_updated BEFORE UPDATE ON liquidaciones FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_ingresos_gastos_updated BEFORE UPDATE ON ingresos_gastos FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_movimientos_updated BEFORE UPDATE ON movimientos FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Función para generar número de pedido
CREATE OR REPLACE FUNCTION generate_pedido_numero()
RETURNS TRIGGER AS $$
DECLARE
  next_num INTEGER;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(numero FROM 5) AS INTEGER)), 0) + 1
    INTO next_num FROM pedidos;
  NEW.numero = 'PED-' || LPAD(next_num::TEXT, 6, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_pedido_numero BEFORE INSERT ON pedidos FOR EACH ROW
WHEN (NEW.numero IS NULL OR NEW.numero = '')
EXECUTE FUNCTION generate_pedido_numero();

-- Función para generar número de liquidación
CREATE OR REPLACE FUNCTION generate_liquidacion_numero()
RETURNS TRIGGER AS $$
DECLARE
  next_num INTEGER;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(numero FROM 5) AS INTEGER)), 0) + 1
    INTO next_num FROM liquidaciones;
  NEW.numero = 'LIQ-' || LPAD(next_num::TEXT, 6, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_liquidacion_numero BEFORE INSERT ON liquidaciones FOR EACH ROW
WHEN (NEW.numero IS NULL OR NEW.numero = '')
EXECUTE FUNCTION generate_liquidacion_numero();

-- Función para calcular subtotal de pedido_detalle
CREATE OR REPLACE FUNCTION calculate_detalle_subtotal()
RETURNS TRIGGER AS $$
BEGIN
  NEW.subtotal = NEW.cantidad * NEW.precio_unitario;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_pedido_detalle_subtotal BEFORE INSERT OR UPDATE ON pedido_detalle
FOR EACH ROW EXECUTE FUNCTION calculate_detalle_subtotal();

-- Función para actualizar total del pedido
CREATE OR REPLACE FUNCTION update_pedido_total()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE pedidos SET total = (
    SELECT COALESCE(SUM(subtotal), 0) FROM pedido_detalle WHERE pedido_id = COALESCE(NEW.pedido_id, OLD.pedido_id)
  ) WHERE id = COALESCE(NEW.pedido_id, OLD.pedido_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_update_pedido_total AFTER INSERT OR UPDATE OR DELETE ON pedido_detalle
FOR EACH ROW EXECUTE FUNCTION update_pedido_total();
