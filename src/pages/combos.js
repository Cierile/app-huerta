// App Huerta - Combos Management Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { renderDataTable } from '../components/data-table.js';
import { showModal, showConfirm } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatNumber } from '../utils/helpers.js';

export async function renderCombos(container) {
  const content = document.createElement('div');
  content.className = 'combos-page';

  renderAppShell(container, {
    title: 'Combos de Productos',
    content: content
  });

  content.innerHTML = `
    <div class="page-header">
      <h2>Combos</h2>
      <button class="btn btn-primary ripple" id="btn-new-combo">➕ Nuevo Combo</button>
    </div>
    <div id="combos-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let combos = [];
  let products = [];
  let table = null;

  async function loadInitialData() {
    const { data: prods } = await supabase.from('productos').select('*').eq('activo', true).eq('es_combo', false);
    products = prods || [];
    await loadCombos();
  }

  async function loadCombos() {
    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .eq('es_combo', true)
      .order('nombre');

    if (error) {
      showToast('Error al cargar combos: ' + error.message, 'error');
      return;
    }

    combos = data;
    if (table) {
      table.refresh(combos);
    } else {
      renderTable();
    }
  }

  function renderTable() {
    const container = content.querySelector('#combos-table-container');
    table = renderDataTable(container, {
      columns: [
        { key: 'codigo', label: 'Código', sortable: true },
        { key: 'nombre', label: 'Nombre', sortable: true },
        { key: 'precio', label: 'Precio', sortable: true, render: (val) => formatCurrency(val) },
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
              <button class="btn btn-secondary btn-sm edit-combo-btn" data-id="${row.id}">✏️</button>
              <button class="btn btn-danger btn-sm delete-combo-btn" data-id="${row.id}">🗑️</button>
            </div>
          `
        }
      ],
      data: combos,
      searchPlaceholder: 'Buscar combos...'
    });

    container.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.edit-combo-btn');
      const deleteBtn = e.target.closest('.delete-combo-btn');

      if (editBtn) {
        const id = parseInt(editBtn.dataset.id);
        const combo = combos.find(c => c.id === id);
        if (combo) openComboModal(combo);
      }

      if (deleteBtn) {
        const id = parseInt(deleteBtn.dataset.id);
        const combo = combos.find(c => c.id === id);
        if (!combo) return;

        const ok = await showConfirm({
          title: `Eliminar Combo`,
          message: `¿Estás seguro de que querés eliminar el combo ${combo.nombre}?`,
          danger: true
        });

        if (ok) {
          const { error } = await supabase.from('productos').delete().eq('id', id);
          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast(`Combo eliminado correctamente`, 'success');
            loadCombos();
          }
        }
      }
    });
  }

  async function openComboModal(combo = null) {
    const isEdit = !!combo;
    const modalTitle = isEdit ? 'Editar Combo' : 'Nuevo Combo';
    
    let selectedProducts = [];
    if (isEdit) {
      const { data } = await supabase.from('combo_detalle').select('*, productos(nombre, precio)').eq('combo_id', combo.id);
      selectedProducts = data?.map(d => ({
        id: d.producto_id,
        nombre: d.productos?.nombre || '',
        precio: d.productos?.precio || 0,
        cantidad: d.cantidad
      })) || [];
    }

    const formHtml = `
      <form id="combo-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Código <span class="required">*</span></label>
            <input type="text" class="form-input" id="combo-codigo" value="${combo?.codigo || ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Nombre del Combo <span class="required">*</span></label>
            <input type="text" class="form-input" id="combo-nombre" value="${combo?.nombre || ''}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Descripción</label>
          <textarea class="form-textarea" id="combo-descripcion">${combo?.descripcion || ''}</textarea>
        </div>

        <div style="border: 1px solid var(--border-subtle); padding: var(--space-md); border-radius: var(--border-radius-md); margin-bottom: var(--space-lg);">
          <h4>Agregar Productos al Combo</h4>
          <div class="form-row" style="margin-top: var(--space-sm);">
            <div class="form-group">
              <select class="form-select" id="combo-prod-select">
                <option value="">Seleccionar producto...</option>
                ${products.map(p => `<option value="${p.id}">${p.nombre} (${formatCurrency(p.precio)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="display:flex; gap: var(--space-sm); align-items: flex-end;">
              <input type="number" class="form-input" id="combo-prod-cant" placeholder="Cant." value="1" min="0.1" step="0.1" style="width: 80px;" />
              <button type="button" class="btn btn-secondary" id="btn-add-prod-combo">Agregar</button>
            </div>
          </div>

          <table class="data-table" style="margin-top: var(--space-md);">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Precio Unitario</th>
                <th>Subtotal</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody id="combo-products-list"></tbody>
          </table>
        </div>

        <div class="form-row">
          <div class="form-group" style="display:flex; align-items:center; padding-top:20px;">
            <label class="form-checkbox-group">
              <input type="checkbox" id="combo-auto-price" ${combo ? (combo.precio === 0 ? 'checked' : '') : 'checked'} />
              <div class="checkbox-visual"></div>
              <span>Precio calculado automáticamente</span>
            </label>
          </div>
          <div class="form-group" id="combo-manual-price-container" style="display: none;">
            <label class="form-label">Precio Manual <span class="required">*</span></label>
            <input type="number" step="0.01" class="form-input" id="combo-precio" value="${combo?.precio || 0}" />
          </div>
        </div>
        <div id="modal-combo-error" class="form-error" style="display:none; margin-top: var(--space-md);"></div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="modal-combo-submit">${isEdit ? 'Guardar Cambios' : 'Crear Combo'}</button>
    `;

    const { close, element } = showModal({
      title: modalTitle,
      content: formHtml,
      footer: footerHtml,
      size: 'lg'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);

    const autoPriceChk = element.querySelector('#combo-auto-price');
    const manualPriceContainer = element.querySelector('#combo-manual-price-container');

    autoPriceChk.addEventListener('change', () => {
      manualPriceContainer.style.display = autoPriceChk.checked ? 'none' : 'block';
    });

    // Trigger initial state
    if (combo && combo.precio > 0) {
      autoPriceChk.checked = false;
      manualPriceContainer.style.display = 'block';
    }

    const listContainer = element.querySelector('#combo-products-list');
    const addBtn = element.querySelector('#btn-add-prod-combo');

    function renderComboProducts() {
      if (selectedProducts.length === 0) {
        listContainer.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">Sin productos cargados</td></tr>';
        return;
      }
      
      listContainer.innerHTML = selectedProducts.map((p, idx) => `
        <tr>
          <td>${p.nombre}</td>
          <td>${formatNumber(p.cantidad, 1)}</td>
          <td>${formatCurrency(p.precio)}</td>
          <td>${formatCurrency(p.precio * p.cantidad)}</td>
          <td><button type="button" class="btn btn-danger btn-sm remove-item-btn" data-idx="${idx}">❌</button></td>
        </tr>
      `).join('');

      listContainer.querySelectorAll('.remove-item-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedProducts.splice(parseInt(btn.dataset.idx), 1);
          renderComboProducts();
        });
      });
    }

    addBtn.addEventListener('click', () => {
      const select = element.querySelector('#combo-prod-select');
      const cantInput = element.querySelector('#combo-prod-cant');
      const prodId = parseInt(select.value);
      const cant = parseFloat(cantInput.value) || 1;

      if (!prodId) return;
      const prod = products.find(p => p.id === prodId);
      if (!prod) return;

      const existing = selectedProducts.find(p => p.id === prodId);
      if (existing) {
        existing.cantidad += cant;
      } else {
        selectedProducts.push({
          id: prod.id,
          nombre: prod.nombre,
          precio: prod.precio,
          cantidad: cant
        });
      }

      renderComboProducts();
      select.value = '';
      cantInput.value = '1';
    });

    renderComboProducts();

    element.querySelector('#modal-combo-submit').addEventListener('click', async () => {
      const errorDiv = element.querySelector('#modal-combo-error');
      errorDiv.style.display = 'none';

      const codigo = element.querySelector('#combo-codigo').value.trim();
      const nombre = element.querySelector('#combo-nombre').value.trim();
      const descripcion = element.querySelector('#combo-descripcion').value.trim();
      const isAuto = autoPriceChk.checked;
      let precio = 0;

      if (isAuto) {
        precio = selectedProducts.reduce((sum, p) => sum + (p.precio * p.cantidad), 0);
      } else {
        precio = parseFloat(element.querySelector('#combo-precio').value) || 0;
      }

      if (!codigo || !nombre || selectedProducts.length === 0) {
        errorDiv.textContent = 'Código, Nombre y al menos un Producto son obligatorios';
        errorDiv.style.display = 'block';
        return;
      }

      const submitBtn = element.querySelector('#modal-combo-submit');
      submitBtn.disabled = true;

      try {
        let comboId = combo?.id;

        if (isEdit) {
          const { error } = await supabase
            .from('productos')
            .update({ codigo, nombre, descripcion, precio })
            .eq('id', combo.id);
          if (error) throw error;
        } else {
          const { data: newCombo, error } = await supabase
            .from('productos')
            .insert({ codigo, nombre, descripcion, precio, es_combo: true, activo: true })
            .select()
            .single();
          if (error) throw error;
          comboId = newCombo.id;
        }

        // Save detailed products - Clear first
        await supabase.from('combo_detalle').delete().eq('combo_id', comboId);

        const details = selectedProducts.map(p => ({
          combo_id: comboId,
          producto_id: p.id,
          cantidad: p.cantidad
        }));

        const { error: detailsErr } = await supabase.from('combo_detalle').insert(details);
        if (detailsErr) throw detailsErr;

        showToast('Combo guardado correctamente', 'success');
        close();
        loadCombos();
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
      }
    });
  }

  content.querySelector('#btn-new-combo').addEventListener('click', () => openComboModal());

  loadInitialData();
}
