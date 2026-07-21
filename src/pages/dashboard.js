// App Huerta - Dashboard Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { ROLES, PEDIDO_ESTADO_LABELS } from '../config.js';
import { formatCurrency, formatDateTime } from '../utils/helpers.js';

export async function renderDashboard(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'dashboard-container';
  content.innerHTML = `<div class="spinner-overlay"><div class="spinner-lg"></div></div>`;

  renderAppShell(container, {
    title: 'Dashboard',
    content: content
  });

  try {
    let stats = {};
    if (profile.rol_id === ROLES.ADMIN) {
      const { data, error } = await supabase.rpc('get_admin_dashboard_stats');
      if (error) throw error;
      stats = data;
      renderAdminDashboard(content, stats);
    } else if (profile.rol_id === ROLES.EMPLEADO) {
      const { data, error } = await supabase.rpc('get_empleado_dashboard_stats', { p_empleado_id: profile.id });
      if (error) throw error;
      stats = data;
      renderEmpleadoDashboard(content, stats);
    } else if (profile.rol_id === ROLES.CLIENTE) {
      const { data, error } = await supabase.rpc('get_cliente_dashboard_stats', { p_cliente_id: profile.id });
      if (error) throw error;
      stats = data;
      renderClienteDashboard(content, stats);
    }
  } catch (err) {
    content.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <h3>Error al cargar el dashboard</h3>
        <p>${err.message}</p>
      </div>
    `;
  }
}

function renderAdminDashboard(container, stats) {
  container.innerHTML = `
    <div class="grid grid-4 stagger-1" style="margin-bottom: var(--space-xl);">
      <div class="stat-card">
        <div class="stat-card-icon">📦</div>
        <div class="stat-card-content">
          <div class="stat-card-label">Pedidos Pendientes</div>
          <div class="stat-card-value">${stats.pedidos_pendientes || 0}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">👨‍🌾</div>
        <div class="stat-card-content">
          <div class="stat-card-label">En Preparación</div>
          <div class="stat-card-value">${stats.pedidos_en_preparacion || 0}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">💰</div>
        <div class="stat-card-content">
          <div class="stat-card-label">Ventas del Día</div>
          <div class="stat-card-value">${formatCurrency(stats.ventas_dia)}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">📈</div>
        <div class="stat-card-content">
          <div class="stat-card-label">Ventas del Mes</div>
          <div class="stat-card-value">${formatCurrency(stats.ventas_mes)}</div>
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Resumen Financiero del Mes</h3>
        </div>
        <div class="card-body">
          <div style="display: flex; flex-direction: column; gap: var(--space-md);">
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid var(--border-subtle); padding-bottom: var(--space-sm);">
              <span>Ingresos</span>
              <strong style="color: var(--color-primary-lighter);">${formatCurrency(stats.ingresos_mes)}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid var(--border-subtle); padding-bottom: var(--space-sm);">
              <span>Gastos</span>
              <strong style="color: var(--color-danger);">${formatCurrency(stats.gastos_mes)}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; padding-bottom: var(--space-sm);">
              <span>Comisiones Pendientes</span>
              <strong style="color: var(--color-warning);">${formatCurrency(stats.comisiones_pendientes)}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Accesos Rápidos</h3>
        </div>
        <div class="card-body" style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-md);">
          <a href="#/pedidos" class="btn btn-primary ripple" style="padding: var(--space-lg); flex-direction: column; gap: 8px;">
            <span>📦</span> Ver Pedidos
          </a>
          <a href="#/productos" class="btn btn-secondary ripple" style="padding: var(--space-lg); flex-direction: column; gap: 8px;">
            <span>🥬</span> Catálogo
          </a>
          <a href="#/movimientos" class="btn btn-secondary ripple" style="padding: var(--space-lg); flex-direction: column; gap: 8px;">
            <span>💵</span> Movimientos
          </a>
          <a href="#/liquidaciones" class="btn btn-secondary ripple" style="padding: var(--space-lg); flex-direction: column; gap: 8px;">
            <span>💰</span> Liquidaciones
          </a>
        </div>
      </div>
    </div>
  `;
}

function renderEmpleadoDashboard(container, stats) {
  container.innerHTML = `
    <div class="grid grid-3 stagger-1" style="margin-bottom: var(--space-xl);">
      <div class="stat-card">
        <div class="stat-card-icon">📦</div>
        <div class="stat-card-content">
          <div class="stat-card-label">Pedidos en Cola</div>
          <div class="stat-card-value">${stats.pedidos_pendientes || 0}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">👨‍🌾</div>
        <div class="stat-card-content">
          <div class="stat-card-label">Pedidos Asignados</div>
          <div class="stat-card-value">${stats.pedidos_asignados || 0}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">💰</div>
        <div class="stat-card-content">
          <div class="stat-card-label">Comisiones Acumuladas</div>
          <div class="stat-card-value">${formatCurrency(stats.comisiones_acumuladas)}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Acciones Operativas</h3>
      </div>
      <div class="card-body" style="display: flex; gap: var(--space-md); flex-wrap: wrap;">
        <a href="#/pedidos" class="btn btn-primary ripple">
          📦 Ver Pedidos Pendientes
        </a>
        <a href="#/liquidaciones" class="btn btn-secondary ripple">
          💰 Ver Mis Liquidaciones
        </a>
      </div>
    </div>
  `;
}

function renderClienteDashboard(container, stats) {
  const pedidoActual = stats.pedido_actual;
  const ultimosPedidos = stats.ultimos_pedidos || [];

  let pedidoActualHtml = `
    <div class="empty-state" style="padding: var(--space-lg);">
      <div class="empty-state-icon">🛒</div>
      <h3>No tenés ningún pedido en curso</h3>
      <p style="margin-bottom: var(--space-md);">¿Qué te gustaría llevar hoy?</p>
      <a href="#/pedidos" class="btn btn-primary ripple">Hacer un Pedido</a>
    </div>
  `;

  if (pedidoActual && pedidoActual.id) {
    pedidoActualHtml = `
      <div style="display: flex; flex-direction: column; gap: var(--space-md);">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong>Pedido ${pedidoActual.numero}</strong>
          <span class="badge badge-${pedidoActual.estado}">${PEDIDO_ESTADO_LABELS[pedidoActual.estado]}</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: var(--font-size-sm); color: var(--text-secondary);">
          <span>Fecha: ${formatDateTime(pedidoActual.fecha)}</span>
          <span>Total: ${formatCurrency(pedidoActual.total)}</span>
        </div>
        <a href="#/pedidos/${pedidoActual.id}" class="btn btn-secondary ripple btn-block" style="margin-top: var(--space-sm);">
          🔍 Ver Detalle del Pedido
        </a>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="grid grid-2 Stagger-1">
      <div class="card">
        <div class="card-header">
          <h3>Pedido en Curso</h3>
        </div>
        <div class="card-body">
          ${pedidoActualHtml}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Historial de Pedidos Recientes</h3>
        </div>
        <div class="card-body">
          ${ultimosPedidos.length === 0 ? `
            <p style="text-align: center; color: var(--text-muted); padding: var(--space-lg);">No tenés pedidos anteriores.</p>
          ` : `
            <div style="display: flex; flex-direction: column; gap: var(--space-sm);">
              ${ultimosPedidos.map(p => `
                <a href="#/pedidos/${p.id}" class="hover-lift" style="display: flex; justify-content: space-between; align-items: center; padding: var(--space-sm); border-bottom: 1px solid var(--border-subtle); text-decoration: none; color: inherit;">
                  <div>
                    <strong>${p.numero}</strong>
                    <div style="font-size: var(--font-size-xs); color: var(--text-muted);">${formatDateTime(p.fecha)}</div>
                  </div>
                  <div style="display: flex; align-items: center; gap: var(--space-md);">
                    <strong>${formatCurrency(p.total)}</strong>
                    <span class="badge badge-${p.estado}">${PEDIDO_ESTADO_LABELS[p.estado]}</span>
                  </div>
                </a>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}
