// App Huerta - Orders List Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { ROLES, PEDIDO_ESTADO_LABELS } from '../config.js';
import { renderDataTable } from '../components/data-table.js';
import { formatCurrency, formatDateTime } from '../utils/helpers.js';
import { navigate } from '../router.js';

export async function renderOrders(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'orders-page';

  renderAppShell(container, {
    title: profile.rol_id === ROLES.CLIENTE ? 'Mis Pedidos' : 'Gestión de Pedidos',
    content: content
  });

  const isCliente = profile.rol_id === ROLES.CLIENTE;

  content.innerHTML = `
    <div class="page-header">
      <h2>Pedidos</h2>
      ${isCliente ? '<button class="btn btn-primary ripple" id="btn-new-order">➕ Nuevo Pedido</button>' : ''}
    </div>
    <div id="orders-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  if (isCliente) {
    content.querySelector('#btn-new-order').addEventListener('click', () => navigate('/pedidos/nuevo'));
  }

  let orders = [];
  let table = null;

  async function loadOrders() {
    let query = supabase
      .from('pedidos')
      .select('*, usuarios!cliente_id(nombre, apellido)')
      .order('created_at', { ascending: false });

    // Client only sees their own orders
    if (isCliente) {
      query = query.eq('cliente_id', profile.id);
    }

    const { data, error } = await query;

    if (error) {
      console.error(error);
      return;
    }

    orders = data || [];
    renderTable();
  }

  function renderTable() {
    const tableContainer = content.querySelector('#orders-table-container');
    table = renderDataTable(tableContainer, {
      columns: [
        { key: 'numero', label: 'Número', sortable: true },
        ...(!isCliente ? [{ key: 'cliente', label: 'Cliente', sortable: true, render: (val, row) => `${row.usuarios?.nombre || ''} ${row.usuarios?.apellido || ''}` }] : []),
        { key: 'fecha', label: 'Fecha/Hora', sortable: true, render: (val, row) => formatDateTime(`${row.fecha}T${row.hora}`) },
        { key: 'total', label: 'Total', sortable: true, render: (val) => formatCurrency(val) },
        {
          key: 'estado',
          label: 'Estado',
          sortable: true,
          render: (val) => `<span class="badge badge-${val}">${PEDIDO_ESTADO_LABELS[val] || val}</span>`
        },
        {
          key: 'id',
          label: 'Acciones',
          sortable: false,
          render: (val) => `<button class="btn btn-secondary btn-sm view-order-btn" data-id="${val}">🔍 Ver Detalle</button>`
        }
      ],
      data: orders,
      searchPlaceholder: 'Buscar pedido...',
      onRowClick: (id) => navigate(`/pedidos/${id}`)
    });

    tableContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.view-order-btn');
      if (btn) {
        e.stopPropagation();
        navigate(`/pedidos/${btn.dataset.id}`);
      }
    });
  }

  await loadOrders();
}
