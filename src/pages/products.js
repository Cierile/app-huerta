// App Huerta - Product Management Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { renderDataTable } from '../components/data-table.js';
import { showModal, showConfirm } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatNumber } from '../utils/helpers.js';

export async function renderProducts(container) {
  const content = document.createElement('div');
  content.className = 'products-page';

  renderAppShell(container, {
    title: 'Maestro de Productos',
    content: content
  });

  content.innerHTML = `
    <div class="page-header">
      <h2>Productos</h2>
      <button class="btn btn-primary ripple" id="btn-new-product">➕ Crear Producto</button>
    </div>
    <div id="products-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let products = [];
  let categories = [];
  let table = null;

  async function loadInitialData() {
    const { data: cats } = await supabase.from('categorias').select('*').eq('activo', true);
    categories = cats || [];
    
    await loadProducts();
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from('productos')
      .select('*, categorias(nombre)')
      .order('nombre');

    if (error) {
      showToast('Error al cargar productos: ' + error.message, 'error');
      return;
    }

    products = data;
    if (table) {
      table.refresh(products);
    } else {
      renderTable();
    }
  }

  function renderTable() {
    const container = content.querySelector('#products-table-container');
    table = renderDataTable(container, {
      columns: [
        { key: 'codigo', label: 'Código', sortable: true },
        { key: 'nombre', label: 'Nombre', sortable: true },
        { key: 'categoria_id', label: 'Categoría', sortable: true, render: (val, row) => row.categorias?.nombre || '-' },
        { key: 'precio', label: 'Precio', sortable: true, render: (val) => formatCurrency(val) },
        { key: 'comision_porcentaje', label: 'Comisión', sortable: true, render: (val) => `${val}%` },
        { 
          key: 'stock_actual', 
          label: 'Stock', 
          sortable: true, 
          render: (val, row) => row.controla_stock ? formatNumber(val, 1) : '<span style="color:var(--text-muted)">∞</span>' 
        },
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
              <button class="btn btn-secondary btn-sm edit-product-btn" data-id="${row.id}">✏️</button>
              <button class="btn btn-secondary btn-sm duplicate-product-btn" data-id="${row.id}">📋</button>
              <button class="btn ${row.activo ? 'btn-danger' : 'btn-primary'} btn-sm toggle-product-btn" data-id="${row.id}" data-active="${row.activo}">
                ${row.activo ? '🚫' : '✓'}
              </button>
            </div>
          `
        }
      ],
      data: products,
      searchPlaceholder: 'Buscar productos...'
    });

    container.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.edit-product-btn');
      const duplicateBtn = e.target.closest('.duplicate-product-btn');
      const toggleBtn = e.target.closest('.toggle-product-btn');

      if (editBtn) {
        const id = parseInt(editBtn.dataset.id);
        const prod = products.find(p => p.id === id);
        if (prod) openProductModal(prod);
      }

      if (duplicateBtn) {
        const id = parseInt(duplicateBtn.dataset.id);
        const prod = products.find(p => p.id === id);
        if (prod) {
          const clone = { ...prod, id: undefined, codigo: prod.codigo + '-COPIA', nombre: prod.nombre + ' (Copia)' };
          openProductModal(clone);
        }
      }

      if (toggleBtn) {
        const id = parseInt(toggleBtn.dataset.id);
        const currentActive = toggleBtn.dataset.active === 'true';
        const prod = products.find(p => p.id === id);
        if (!prod) return;

        const actionText = currentActive ? 'inactivar' : 'activar';
        const ok = await showConfirm({
          title: `Confirmar cambio`,
          message: `¿Estás seguro de que querés ${actionText} el producto ${prod.nombre}?`,
          danger: currentActive
        });

        if (ok) {
          const { error } = await supabase
            .from('productos')
            .update({ activo: !currentActive })
            .eq('id', id);

          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast(`Producto ${actionText}do correctamente`, 'success');
            loadProducts();
          }
        }
      }
    });
  }

  function openProductModal(prod = null) {
    const isEdit = !!prod && prod.id !== undefined;
    const modalTitle = isEdit ? 'Editar Producto' : 'Crear Producto';

    const formHtml = `
      <form id="product-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Código <span class="required">*</span></label>
            <input type="text" class="form-input" id="prod-codigo" value="${prod?.codigo || ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Nombre <span class="required">*</span></label>
            <input type="text" class="form-input" id="prod-nombre" value="${prod?.nombre || ''}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Descripción</label>
          <textarea class="form-textarea" id="prod-descripcion">${prod?.descripcion || ''}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Categoría <span class="required">*</span></label>
            <select class="form-select" id="prod-categoria" required>
              ${categories.map(c => `<option value="${c.id}" ${prod?.categoria_id === c.id ? 'selected' : ''}>${c.nombre}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Precio <span class="required">*</span></label>
            <input type="number" step="0.01" class="form-input" id="prod-precio" value="${prod?.precio || 0}" required />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Comisión %</label>
            <input type="number" step="0.1" class="form-input" id="prod-comision" value="${prod?.comision_porcentaje || 0}" />
          </div>
          <div class="form-group" style="display:flex; align-items:flex-end; padding-bottom:12px;">
            <label class="form-checkbox-group">
              <input type="checkbox" id="prod-controla-stock" ${prod?.controla_stock ? 'checked' : ''} />
              <div class="checkbox-visual"></div>
              <span>Controla Stock</span>
            </label>
          </div>
        </div>
        <div class="form-row" id="stock-fields" style="display: ${prod?.controla_stock ? 'grid' : 'none'};">
          <div class="form-group">
            <label class="form-label">Stock Actual</label>
            <input type="number" step="0.1" class="form-input" id="prod-stock-actual" value="${prod?.stock_actual || 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Stock Mínimo</label>
            <input type="number" step="0.1" class="form-input" id="prod-stock-minimo" value="${prod?.stock_minimo || 0}" />
          </div>
        </div>
        <div id="modal-prod-error" class="form-error" style="display:none; margin-top: var(--space-md);"></div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="modal-prod-submit">${isEdit ? 'Guardar Cambios' : 'Crear Producto'}</button>
    `;

    const { close, element } = showModal({
      title: modalTitle,
      content: formHtml,
      footer: footerHtml,
      size: 'md'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);

    const controlsStock = element.querySelector('#prod-controla-stock');
    controlsStock.addEventListener('change', () => {
      element.querySelector('#stock-fields').style.display = controlsStock.checked ? 'grid' : 'none';
    });

    element.querySelector('#modal-prod-submit').addEventListener('click', async () => {
      const errorDiv = element.querySelector('#modal-prod-error');
      errorDiv.style.display = 'none';

      const codigo = element.querySelector('#prod-codigo').value.trim();
      const nombre = element.querySelector('#prod-nombre').value.trim();
      const descripcion = element.querySelector('#prod-descripcion').value.trim();
      const categoria_id = parseInt(element.querySelector('#prod-categoria').value);
      const precio = parseFloat(element.querySelector('#prod-precio').value);
      const comision_porcentaje = parseFloat(element.querySelector('#prod-comision').value) || 0;
      const controla_stock = controlsStock.checked;
      const stock_actual = parseFloat(element.querySelector('#prod-stock-actual').value) || 0;
      const stock_minimo = parseFloat(element.querySelector('#prod-stock-minimo').value) || 0;

      if (!codigo || !nombre || isNaN(precio)) {
        errorDiv.textContent = 'Código, Nombre y Precio son obligatorios';
        errorDiv.style.display = 'block';
        return;
      }

      const submitBtn = element.querySelector('#modal-prod-submit');
      submitBtn.disabled = true;

      try {
        if (isEdit) {
          const { error } = await supabase
            .from('productos')
            .update({ codigo, nombre, descripcion, categoria_id, precio, comision_porcentaje, controla_stock, stock_actual, stock_minimo })
            .eq('id', prod.id);

          if (error) throw error;
          showToast('Producto actualizado correctamente', 'success');
        } else {
          const { error } = await supabase
            .from('productos')
            .insert({ codigo, nombre, descripcion, categoria_id, precio, comision_porcentaje, controla_stock, stock_actual, stock_minimo, es_combo: false, activo: true });

          if (error) throw error;
          showToast('Producto creado correctamente', 'success');
        }
        close();
        loadProducts();
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
      }
    });
  }

  content.querySelector('#btn-new-product').addEventListener('click', () => openProductModal());

  loadInitialData();
}
