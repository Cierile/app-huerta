// App Huerta - Income & Expenses Concepts Maestro
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { renderDataTable } from '../components/data-table.js';
import { showModal, showConfirm } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatCurrency } from '../utils/helpers.js';

export async function renderIncomeExpenses(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'income-expenses-page';

  renderAppShell(container, {
    title: 'Conceptos de Ingresos y Gastos',
    content: content
  });

  content.innerHTML = `
    <div class="page-header">
      <h2>Conceptos Financieros</h2>
      <button class="btn btn-primary ripple" id="btn-new-concept">➕ Nuevo Concepto</button>
    </div>
    <div id="concepts-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let concepts = [];
  let table = null;

  async function loadConcepts() {
    const { data, error } = await supabase
      .from('ingresos_gastos')
      .select('*')
      .order('nombre');

    if (error) {
      showToast('Error al cargar conceptos: ' + error.message, 'error');
      return;
    }

    concepts = data || [];
    renderTable();
  }

  function renderTable() {
    const tableContainer = content.querySelector('#concepts-table-container');
    table = renderDataTable(tableContainer, {
      columns: [
        { key: 'nombre', label: 'Nombre', sortable: true },
        {
          key: 'tipo',
          label: 'Tipo',
          sortable: true,
          render: (val) => val === 'ingreso' 
            ? '<span class="badge badge-success">Ingreso</span>' 
            : '<span class="badge badge-danger">Gasto</span>'
        },
        { key: 'importe_predeterminado', label: 'Importe Predet.', sortable: true, render: (val) => formatCurrency(val) },
        { key: 'descripcion', label: 'Descripción' },
        {
          key: 'activo',
          label: 'Estado',
          sortable: true,
          render: (val) => val 
            ? '<span class="badge badge-activo">Activo</span>' 
            : '<span class="badge badge-inactivo">Inactivo</span>'
        },
        {
          key: 'id',
          label: 'Acciones',
          sortable: false,
          render: (val, row) => `
            <div class="table-actions">
              <button class="btn btn-secondary btn-sm edit-concept-btn" data-id="${row.id}">✏️</button>
              <button class="btn ${row.activo ? 'btn-danger' : 'btn-primary'} btn-sm toggle-concept-btn" data-id="${row.id}" data-active="${row.activo}">
                ${row.activo ? '🚫' : '✓'}
              </button>
            </div>
          `
        }
      ],
      data: concepts,
      searchPlaceholder: 'Buscar conceptos...'
    });

    tableContainer.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.edit-concept-btn');
      const toggleBtn = e.target.closest('.toggle-concept-btn');

      if (editBtn) {
        const id = parseInt(editBtn.dataset.id);
        const concept = concepts.find(c => c.id === id);
        if (concept) openConceptModal(concept);
      }

      if (toggleBtn) {
        const id = parseInt(toggleBtn.dataset.id);
        const currentActive = toggleBtn.dataset.active === 'true';
        const concept = concepts.find(c => c.id === id);
        if (!concept) return;

        const actionText = currentActive ? 'inactivar' : 'activar';
        const ok = await showConfirm({
          title: 'Confirmar cambio',
          message: `¿Estás seguro de que querés ${actionText} el concepto ${concept.nombre}?`,
          danger: currentActive
        });

        if (ok) {
          const { error } = await supabase
            .from('ingresos_gastos')
            .update({ activo: !currentActive })
            .eq('id', id);

          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast(`Concepto ${actionText}do correctamente`, 'success');
            loadConcepts();
          }
        }
      }
    });
  }

  function openConceptModal(concept = null) {
    const isEdit = !!concept;
    const modalTitle = isEdit ? 'Editar Concepto' : 'Nuevo Concepto';

    const formHtml = `
      <form id="concept-form">
        <div class="form-group">
          <label class="form-label">Nombre <span class="required">*</span></label>
          <input type="text" class="form-input" id="concept-nombre" value="${concept?.nombre || ''}" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Tipo <span class="required">*</span></label>
            <select class="form-select" id="concept-tipo" required>
              <option value="ingreso" ${concept?.tipo === 'ingreso' ? 'selected' : ''}>Ingreso</option>
              <option value="gasto" ${concept?.tipo === 'gasto' ? 'selected' : ''}>Gasto</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Importe Predeterminado</label>
            <input type="number" step="0.01" class="form-input" id="concept-importe" value="${concept?.importe_predeterminado || 0}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Descripción</label>
          <textarea class="form-textarea" id="concept-descripcion">${concept?.descripcion || ''}</textarea>
        </div>
        <div id="modal-concept-error" class="form-error" style="display:none; margin-top: var(--space-md);"></div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="modal-concept-submit">${isEdit ? 'Guardar Cambios' : 'Crear Concepto'}</button>
    `;

    const { close, element } = showModal({
      title: modalTitle,
      content: formHtml,
      footer: footerHtml,
      size: 'sm'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);
    element.querySelector('#modal-concept-submit').addEventListener('click', async () => {
      const errorDiv = element.querySelector('#modal-concept-error');
      errorDiv.style.display = 'none';

      const nombre = element.querySelector('#concept-nombre').value.trim();
      const tipo = element.querySelector('#concept-tipo').value;
      const importe_predeterminado = parseFloat(element.querySelector('#concept-importe').value) || 0;
      const descripcion = element.querySelector('#concept-descripcion').value.trim();

      if (!nombre) {
        errorDiv.textContent = 'El nombre es obligatorio';
        errorDiv.style.display = 'block';
        return;
      }

      const submitBtn = element.querySelector('#modal-concept-submit');
      submitBtn.disabled = true;

      try {
        if (isEdit) {
          const { error } = await supabase
            .from('ingresos_gastos')
            .update({ nombre, tipo, importe_predeterminado, descripcion })
            .eq('id', concept.id);
          if (error) throw error;
          showToast('Concepto actualizado correctamente', 'success');
        } else {
          const { error } = await supabase
            .from('ingresos_gastos')
            .insert({ nombre, tipo, importe_predeterminado, descripcion, activo: true });
          if (error) throw error;
          showToast('Concepto creado correctamente', 'success');
        }
        close();
        loadConcepts();
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
      }
    });
  }

  content.querySelector('#btn-new-concept').addEventListener('click', () => openConceptModal());

  await loadConcepts();
}
