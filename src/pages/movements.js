// App Huerta - Financial Movements Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { renderDataTable } from '../components/data-table.js';
import { showModal, showConfirm } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';

export async function renderMovements(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'movements-page';

  renderAppShell(container, {
    title: 'Registro de Movimientos Financieros',
    content: content
  });

  content.innerHTML = `
    <div class="page-header">
      <h2>Movimientos de Caja</h2>
      <button class="btn btn-primary ripple" id="btn-new-movement">➕ Registrar Movimiento</button>
    </div>
    <div id="movements-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let movements = [];
  let concepts = [];
  let table = null;

  async function loadInitialData() {
    const { data: acts } = await supabase
      .from('ingresos_gastos')
      .select('*')
      .eq('activo', true);

    concepts = acts || [];
    await loadMovements();
  }

  async function loadMovements() {
    const { data, error } = await supabase
      .from('movimientos')
      .select('*, ingresos_gastos(nombre), usuarios(nombre, apellido)')
      .order('fecha', { ascending: false });

    if (error) {
      showToast('Error al cargar movimientos: ' + error.message, 'error');
      return;
    }

    movements = data || [];
    renderTable();
  }

  function renderTable() {
    const tableContainer = content.querySelector('#movements-table-container');
    table = renderDataTable(tableContainer, {
      columns: [
        { key: 'fecha', label: 'Fecha', sortable: true, render: (val) => formatDate(val) },
        {
          key: 'tipo',
          label: 'Tipo',
          sortable: true,
          render: (val) => val === 'ingreso' 
            ? '<span class="badge badge-success">Ingreso</span>' 
            : '<span class="badge badge-danger">Gasto</span>'
        },
        { key: 'concepto_id', label: 'Concepto', sortable: true, render: (val, row) => row.ingresos_gastos?.nombre || '-' },
        { key: 'importe', label: 'Importe', sortable: true, render: (val) => formatCurrency(val) },
        { key: 'observaciones', label: 'Observaciones' },
        { key: 'usuario_id', label: 'Usuario', sortable: true, render: (val, row) => row.usuarios ? `${row.usuarios.nombre} ${row.usuarios.apellido}` : '-' },
        {
          key: 'id',
          label: 'Acciones',
          sortable: false,
          render: (val) => `<button class="btn btn-danger btn-sm delete-mov-btn" data-id="${val}">🗑️</button>`
        }
      ],
      data: movements,
      searchPlaceholder: 'Buscar movimientos...'
    });

    tableContainer.addEventListener('click', async (e) => {
      const deleteBtn = e.target.closest('.delete-mov-btn');
      if (deleteBtn) {
        const id = parseInt(deleteBtn.dataset.id);
        const ok = await showConfirm({
          title: 'Eliminar Movimiento',
          message: '¿Estás seguro de que querés eliminar permanentemente este registro de movimiento?',
          danger: true
        });

        if (ok) {
          const { error } = await supabase.from('movimientos').delete().eq('id', id);
          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast('Movimiento eliminado', 'success');
            loadMovements();
          }
        }
      }
    });
  }

  function openMovementModal() {
    const contentHtml = `
      <form id="movement-form">
        <div class="form-group">
          <label class="form-label">Concepto <span class="required">*</span></label>
          <select class="form-select" id="mov-concepto" required>
            <option value="">Seleccionar concepto...</option>
            ${concepts.map(c => `<option value="${c.id}" data-price="${c.importe_predeterminado}" data-type="${c.tipo}">${c.nombre} (${c.tipo})</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Fecha <span class="required">*</span></label>
            <input type="date" class="form-input" id="mov-fecha" value="${new Date().toISOString().substring(0, 10)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Importe <span class="required">*</span></label>
            <input type="number" step="0.01" class="form-input" id="mov-importe" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Observaciones</label>
          <textarea class="form-textarea" id="mov-obs"></textarea>
        </div>
        <div id="modal-mov-error" class="form-error" style="display:none; margin-top: var(--space-md);"></div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="modal-mov-submit">Registrar Movimiento</button>
    `;

    const { close, element } = showModal({
      title: 'Registrar Movimiento',
      content: formHtml,
      footer: footerHtml,
      size: 'sm'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);

    const conceptSelect = element.querySelector('#mov-concepto');
    const importeInput = element.querySelector('#mov-importe');

    conceptSelect.addEventListener('change', () => {
      const selected = conceptSelect.options[conceptSelect.selectedIndex];
      if (selected && selected.value) {
        importeInput.value = selected.dataset.price || 0;
      }
    });

    element.querySelector('#modal-mov-submit').addEventListener('click', async () => {
      const errorDiv = element.querySelector('#modal-mov-error');
      errorDiv.style.display = 'none';

      const conceptoId = parseInt(conceptSelect.value);
      const fecha = element.querySelector('#mov-fecha').value;
      const importe = parseFloat(importeInput.value);
      const observaciones = element.querySelector('#mov-obs').value.trim();

      if (!conceptoId || !fecha || isNaN(importe) || importe <= 0) {
        errorDiv.textContent = 'Concepto, Fecha e Importe válido son obligatorios';
        errorDiv.style.display = 'block';
        return;
      }

      const selected = conceptSelect.options[conceptSelect.selectedIndex];
      const tipo = selected.dataset.type;

      const submitBtn = element.querySelector('#modal-mov-submit');
      submitBtn.disabled = true;

      try {
        const { error } = await supabase
          .from('movimientos')
          .insert({
            fecha,
            tipo,
            concepto_id: conceptoId,
            importe,
            observaciones,
            usuario_id: profile.id
          });

        if (error) throw error;
        showToast('Movimiento registrado correctamente', 'success');
        close();
        loadMovements();
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
      }
    });
  }

  content.querySelector('#btn-new-movement').addEventListener('click', openMovementModal);

  await loadInitialData();
}
