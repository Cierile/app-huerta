-- =====================================================
-- App Huerta - Datos Iniciales (Seed)
-- Ejecutar después de 04_triggers.sql
-- =====================================================

-- Roles base
INSERT INTO roles (id, nombre, descripcion) VALUES
  (1, 'Administrador', 'Acceso total al sistema'),
  (2, 'Empleado', 'Gestión de pedidos y operaciones'),
  (3, 'Cliente', 'Puede realizar y seguir pedidos')
ON CONFLICT (id) DO NOTHING;

-- Reset sequence
SELECT setval('roles_id_seq', (SELECT MAX(id) FROM roles));

-- Categorías de ejemplo
INSERT INTO categorias (nombre, descripcion) VALUES
  ('Verduras', 'Verduras frescas de huerta'),
  ('Frutas', 'Frutas de temporada'),
  ('Aromáticas', 'Plantas aromáticas y especias frescas'),
  ('Plantines', 'Plantines para siembra'),
  ('Conservas', 'Productos conservados y envasados'),
  ('Otros', 'Otros productos')
ON CONFLICT (nombre) DO NOTHING;
