// App Huerta - Supabase Configuration
// Replace with your Supabase project credentials or use .env file

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

export const ROLES = {
  ADMIN: 1,
  EMPLEADO: 2,
  CLIENTE: 3
};

export const ROLE_NAMES = {
  1: 'Administrador',
  2: 'Empleado',
  3: 'Cliente'
};

export const PEDIDO_ESTADOS = {
  NUEVO: 'nuevo',
  EN_PREPARACION: 'en_preparacion',
  LISTO: 'listo',
  ENTREGADO: 'entregado',
  CANCELADO: 'cancelado'
};

export const PEDIDO_ESTADO_LABELS = {
  nuevo: 'Nuevo',
  en_preparacion: 'En preparación',
  listo: 'Listo para retirar',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

export const LIQUIDACION_ESTADOS = {
  BORRADOR: 'borrador',
  EMITIDA: 'emitida',
  PENDIENTE_ACEPTACION: 'pendiente_aceptacion',
  PENDIENTE_PAGO: 'pendiente_pago',
  FINALIZADA: 'finalizada',
  ANULADA: 'anulada'
};

export const LIQUIDACION_ESTADO_LABELS = {
  borrador: 'Borrador',
  emitida: 'Emitida',
  pendiente_aceptacion: 'Pendiente de aceptación',
  pendiente_pago: 'Pendiente de pago',
  finalizada: 'Finalizada',
  anulada: 'Anulada'
};
