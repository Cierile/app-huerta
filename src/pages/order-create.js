// App Huerta - Create Order Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatNumber } from '../utils/helpers.js';
import { navigate } from '../router.js';

export async function renderOrderCreate(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'order-create-page';

  renderAppShell(container, {
    title: 'Nuevo Pedido',
    content: content
  });

  content.innerHTML = `
    <div style="display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-lg);">
      <div class="card">
        <div class="card-header">
          <h3>Seleccionar Productos y Combos</h3>
        </div>
        <div class="card-body">
          <div class="search-input-wrapper" style="margin-bottom: var(--space-md);">
            <span class="search-icon">🔍</span>
            <input type="text" class="form-input" id="search-products" placeholder="Buscar productos por nombre o código..." />
          </div>
          <div style="max-height: 500px; overflow-y: auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Precio</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody id="catalog-list">
                <tr><td colspan="4" style="text-align:center;">Cargando catálogo...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Mi Carrito</h3>
        </div>
        <div class="card-body" style="display: flex; flex-direction: column; height: 100%;">
          <div id="cart-list" style="flex: 1; min-height: 250px; max-height: 400px; overflow-y: auto; margin-bottom: var(--space-md);">
            <p style="text-align: center; color: var(--text-muted); margin-top: var(--space-xl);">El carrito está vacío</p>
          </div>
          <div style="border-top: 1px solid var(--border-subtle); padding-top: var(--space-md);">
            <div class="form-group">
              <label class="form-label">Observaciones del Pedido</label>
              <textarea class="form-textarea" id="order-observations" placeholder="Indicaciones para el retiro, etc."></textarea>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: var(--font-size-lg); font-weight: bold; margin-bottom: var(--space-md);">
              <span>Total:</span>
              <span id="cart-total">$0,00</span>
            </div>
            <button class="btn btn-primary btn-block ripple" id="btn-submit-order" disabled>Confirmar Pedido</button>
          </div>
        </div>
      </div>
    </div>
  `;

  let catalog = [];
  let cart = [];

  async function loadCatalog() {
    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .eq('activo', true)
      .order('nombre');

    if (error) {
      showToast('Error al cargar catálogo: ' + error.message, 'error');
      return;
    }

    catalog = data || [];
    renderCatalog();
  }

  function renderCatalog(filter = '') {
    const tbody = content.querySelector('#catalog-list');
    const term = filter.toLowerCase().trim();
    const filtered = catalog.filter(p => 
      p.nombre.toLowerCase().includes(term) || 
      p.codigo.toLowerCase().includes(term)
    );

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No se encontraron productos</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(p => `
      <tr>
        <td>${p.codigo}</td>
        <td>
          <strong>${p.nombre}</strong>
          ${p.es_combo ? '<span class="badge badge-info" style="margin-left: 5px;">Combo</span>' : ''}
        </td>
        <td>${formatCurrency(p.precio)}</td>
        <td>
          <button class="btn btn-secondary btn-sm add-to-cart-btn" data-id="${p.id}">🛒 Agregar</button>
        </td>
      </tr>
    `).join('');
  }

  function renderCart() {
    const container = content.querySelector('#cart-list');
    const totalEl = content.querySelector('#cart-total');
    const submitBtn = content.querySelector('#btn-submit-order');

    if (cart.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: var(--text-muted); margin-top: var(--space-xl);">El carrito está vacío</p>';
      totalEl.textContent = '$0,00';
      submitBtn.disabled = true;
      return;
    }

    container.innerHTML = cart.map((item, idx) => `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-sm); border-bottom: 1px solid var(--border-subtle); padding-bottom: var(--space-xs);">
        <div style="flex: 1; overflow: hidden; margin-right: 8px;">
          <div style="font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.nombre}</div>
          <div style="font-size: var(--font-size-xs); color: var(--text-muted);">${formatCurrency(item.precio)} c/u</div>
        </div>
        <div style="display: flex; align-items: center; gap: 4px;">
          <button class="btn btn-secondary btn-icon btn-sm cart-minus-btn" data-idx="${idx}" style="width:24px;height:24px;padding:0;">-</button>
          <span style="min-width: 24px; text-align: center; font-weight: bold;">${formatNumber(item.cantidad, 1)}</span>
          <button class="btn btn-secondary btn-icon btn-sm cart-plus-btn" data-idx="${idx}" style="width:24px;height:24px;padding:0;">+</button>
        </div>
        <div style="font-weight: bold; margin-left: var(--space-sm); min-width: 70px; text-align: right;">
          ${formatCurrency(item.precio * item.cantidad)}
        </div>
      </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
    totalEl.textContent = formatCurrency(total);
    submitBtn.disabled = false;
  }

  content.querySelector('#search-products').addEventListener('input', (e) => {
    renderCatalog(e.target.value);
  });

  content.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.add-to-cart-btn');
    if (addBtn) {
      const id = parseInt(addBtn.dataset.id);
      const prod = catalog.find(p => p.id === id);
      if (!prod) return;

      const existing = cart.find(item => item.id === id);
      if (existing) {
        existing.cantidad += 1;
      } else {
        cart.push({
          id: prod.id,
          nombre: prod.nombre,
          precio: prod.precio,
          cantidad: 1
        });
      }
      renderCart();
      showToast(`${prod.nombre} agregado al carrito`, 'info', 1500);
    }

    const plusBtn = e.target.closest('.cart-plus-btn');
    if (plusBtn) {
      const idx = parseInt(plusBtn.dataset.idx);
      cart[idx].cantidad += 1;
      renderCart();
    }

    const minusBtn = e.target.closest('.cart-minus-btn');
    if (minusBtn) {
      const idx = parseInt(minusBtn.dataset.idx);
      if (cart[idx].cantidad > 1) {
        cart[idx].cantidad -= 1;
      } else {
        cart.splice(idx, 1);
      }
      renderCart();
    }
  });

  content.querySelector('#btn-submit-order').addEventListener('click', async () => {
    const submitBtn = content.querySelector('#btn-submit-order');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Registrando...';

    const observations = content.querySelector('#order-observations').value.trim();
    const total = cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);

    try {
      // 1. Create order
      const { data: order, error: orderErr } = await supabase
        .from('pedidos')
        .insert({
          cliente_id: profile.id,
          estado: 'nuevo',
          observaciones,
          total
        })
        .select()
        .single();

      if (orderErr) throw orderErr;

      // 2. Create order details
      const details = cart.map(item => ({
        pedido_id: order.id,
        producto_id: item.id,
        cantidad: item.cantidad,
        precio_unitario: item.precio,
        subtotal: item.precio * item.cantidad
      }));

      const { error: detailsErr } = await supabase.from('pedido_detalle').insert(details);
      if (detailsErr) throw detailsErr;

      showToast('Pedido realizado con éxito', 'success');
      navigate('/pedidos');
    } catch (err) {
      showToast('Error al registrar pedido: ' + err.message, 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Confirmar Pedido';
    }
  });

  await loadCatalog();
}
