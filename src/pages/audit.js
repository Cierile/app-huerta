// App Huerta - Audit Logs Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { renderDataTable } from '../components/data-table.js';
import { formatDateTime } from '../utils/helpers.js';

export async function renderAudit(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'audit-page';

  renderAppShell(container, {
    title: 'Registro de Auditoría',
    content: content
  });

  content.innerHTML = `
    <div class="page-header">
      <h2>Log de Acciones Inmutables</h2>
    </div>
    <div id="audit-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let logs = [];
  let table = null;

  async function loadAuditLogs() {
    const { data, error } = await supabase
      .from('auditoria')
      .select('*')
      .order('fecha', { ascending: false })
      .limit(200);

    if (error) {
      console.error(error);
      return;
    }

    logs = data || [];
    renderTable();
  }

  function renderTable() {
    const tableContainer = content.querySelector('#audit-table-container');
    table = renderDataTable(tableContainer, {
      columns: [
        { key: 'fecha', label: 'Fecha/Hora', sortable: true, render: (val) => formatDateTime(val) },
        { key: 'usuario_nombre', label: 'Usuario', sortable: true, render: (val, row) => val || 'Sistema' },
        { key: 'accion', label: 'Acción', sortable: true, render: (val) => `<span class="badge badge-info">${val}</span>` },
        { key: 'entidad', label: 'Entidad', sortable: true },
        { key: 'entidad_id', label: 'ID Ref' },
        {
          key: 'valor_nuevo',
          label: 'Detalle',
          sortable: false,
          render: (val, row) => {
            const ant = row.valor_anterior ? JSON.stringify(row.valor_anterior) : '';
            const nvo = row.valor_nuevo ? JSON.stringify(row.valor_nuevo) : '';
            return `<span style="font-size: var(--font-size-xs); font-family: monospace; color: var(--text-secondary); word-break: break-all;" title="${ant} -> ${nvo}">
              ${nvo.substring(0, 100)}${nvo.length > 100 ? '...' : ''}
            </span>`;
          }
        }
      ],
      data: logs,
      searchPlaceholder: 'Filtrar log de auditoría...'
    });
  }

  await loadAuditLogs();
}
