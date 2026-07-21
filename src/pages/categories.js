// App Huerta - Categories Management Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { renderDataTable } from '../components/data-table.js';
import { showModal, showConfirm } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function renderCategories(container) {
  const content = document.createElement('div');
  content.className = 'categories-page';

  renderAppShell(container, {
    title: 'Categorías de Productos',
    content: content
  });

  content.innerHTML = `
    <div class="page-header">
      <h2>Categorías</h2>
      <button class="btn btn-primary ripple" id="btn-new-category">➕ Nueva Categoría</button>
    </div>
    <div id="categories-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let categories = [];
  let table = null;

  async function loadCategories() {
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .order('nombre');

    if (error) {
      showToast('Error al cargar categorías: ' + error.message, 'error');
      return;
    }

    categories = data;
    if (table) {
      table.refresh(categories);
    } else {
      renderTable();
    }
  }

  function renderTable() {
    const container = content.querySelector('#categories-table-container');
    table = renderDataTable(container, {
      columns: [
        { key: 'nombre', label: 'Nombre', sortable: true },
        { key: 'descripcion', label: 'Descripción', sortable: false },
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
              <button class="btn btn-secondary btn-sm edit-cat-btn" data-id="${row.id}">✏️</button>
              <button class="btn ${row.activo ? 'btn-danger' : 'btn-primary'} btn-sm toggle-cat-btn" data-id="${row.id}" data-active="${row.activo}">
                ${row.activo ? '🚫' : '✓'}
              </button>
            </div>
          `
        }
      ],
      data: categories,
      searchPlaceholder: 'Buscar categorías...'
    });

    container.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.edit-cat-btn');
      const toggleBtn = e.target.closest('.toggle-cat-btn');

      if (editBtn) {
        const id = parseInt(editBtn.dataset.id);
        const cat = categories.find(c => c.id === id);
        if (cat) openCategoryModal(cat);
      }

      if (toggleBtn) {
        const id = parseInt(toggleBtn.dataset.id);
        const currentActive = toggleBtn.dataset.active === 'true';
        const cat = categories.find(c => c.id === id);
        if (!cat) return;

        const actionText = currentActive ? 'inactivar' : 'activar';
        const ok = await showConfirm({
          title: `Confirmar cambio`,
          message: `¿Estás seguro de que querés ${actionText} la categoría ${cat.nombre}?`,
          danger: currentActive
        });

        if (ok) {
          const { error } = await supabase
            .from('categorias')
            .update({ activo: !currentActive })
            .eq('id', id);

          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast(`Categoría ${actionText}da correctamente`, 'success');
            loadCategories();
          }
        }
      }
    });
  }

  function openCategoryModal(cat = null) {
    const isEdit = !!cat;
    const modalTitle = isEdit ? 'Editar Categoría' : 'Nueva Categoría';

    const formHtml = `
      <form id="category-form">
        <div class="form-group">
          <label class="form-label">Nombre <span class="required">*</span></label>
          <input type="text" class="form-input" id="cat-nombre" value="${cat?.nombre || ''}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Descripción</label>
          <textarea class="form-textarea" id="cat-descripcion">${cat?.descripcion || ''}</textarea>
        </div>
        <div id="modal-cat-error" class="form-error" style="display:none; margin-top: var(--space-md);"></div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="modal-cat-submit">${isEdit ? 'Guardar Cambios' : 'Crear Categoría'}</button>
    `;

    const { close, element } = showModal({
      title: modalTitle,
      content: formHtml,
      footer: footerHtml,
      size: 'sm'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);

    element.querySelector('#modal-cat-submit').addEventListener('click', async () => {
      const errorDiv = element.querySelector('#modal-cat-error');
      errorDiv.style.display = 'none';

      const nombre = element.querySelector('#cat-nombre').value.trim();
      const descripcion = element.querySelector('#cat-descripcion').value.trim();

      if (!nombre) {
        errorDiv.textContent = 'El nombre es obligatorio';
        errorDiv.style.display = 'block';
        return;
      }

      const submitBtn = element.querySelector('#modal-cat-submit');
      submitBtn.disabled = true;

      try {
        if (isEdit) {
          const { error } = await supabase
            .from('categorias')
            .update({ nombre, descripcion })
            .eq('id', cat.id);

          if (error) throw error;
          showToast('Categoría actualizada correctamente', 'success');
        } else {
          const { error } = await supabase
            .from('categorias')
            .insert({ nombre, descripcion, activo: true });

          if (error) throw error;
          showToast('Categoría creada correctamente', 'success');
        }
        close();
        loadCategories();
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
      }
    });
  }

  content.querySelector('#btn-new-category').addEventListener('click', () => openCategoryModal());

  loadCategories();
}
