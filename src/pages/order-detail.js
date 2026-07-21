// App Huerta - Order Detail Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/helpers.js';
import { ROLES, PEDIDO_ESTADO_LABELS, PEDIDO_ESTADOS } from '../config.js';
import { showConfirm, showModal } from '../components/modal.js';
import { navigate } from '../router.js';

export async function renderOrderDetail(container, params) {
  const profile = store.get('profile');
  if (!profile) return;

  const orderId = parseInt(params.id);
  const content = document.createElement('div');
  content.className = 'order-detail-page';

  renderAppShell(container, {
    title: `Detalle del Pedido`,
    content: content
  });

  content.innerHTML = `<div class="spinner-overlay"><div class="spinner-lg"></div></div>`;

  let order = null;
  let details = [];
  let history = [];

  const isCliente = profile.rol_id === ROLES.CLIENTE;
  const isEmpleado = profile.rol_id === ROLES.EMPLEADO;
  const isAdmin = profile.rol_id === ROLES.ADMIN;

  async function loadOrderDetail() {
    const { data: orderData, error: orderErr } = await supabase
      .from('pedidos')
      .select('*, usuarios!cliente_id(nombre, apellido, email, telefono, direccion)')
      .eq('id', orderId)
      .single();

    if (orderErr) {
      showToast('Error al cargar pedido: ' + orderErr.message, 'error');
      return;
    }

    order = orderData;

    const { data: detailData } = await supabase
      .from('pedido_detalle')
      .select('*, productos(nombre, codigo)')
      .eq('pedido_id', orderId);

    details = detailData || [];

    const { data: historyData } = await supabase
      .from('historial_pedidos')
      .select('*, usuarios(nombre, apellido)')
      .eq('pedido_id', orderId)
      .order('created_at', { ascending: true });

    history = historyData || [];

    render();
  }

  function render() {
    const canEditCliente = isCliente && order.estado === PEDIDO_ESTADOS.NUEVO;
    const canChangeEstado = !isCliente;

    content.innerHTML = `
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-lg);">
        <div>
          <div class="card" style="margin-bottom: var(--space-lg);">
            <div class="card-header">
              <h3>Pedido ${order.numero}</h3>
              <span class="badge badge-${order.estado}">${PEDIDO_ESTADO_LABELS[order.estado]}</span>
            </div>
            <div class="card-body">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>P. Unitario</th>
                    <th>Subtotal</th>
                    ${!isCliente ? '<th>Acciones</th>' : ''}
                  </tr>
                </thead>
                <tbody>
                  ${details.map(d => {
                    const isMod = d.modificado;
                    const rowClass = isMod ? 'class="modified"' : '';
                    return `
                      <tr ${rowClass}>
                        <td>
                          <strong>${d.productos?.nombre || ''}</strong>
                          ${isMod ? `<div style="font-size:var(--font-size-xs); color:var(--color-warning);">Original: ${formatNumber(d.cantidad_original, 1)}</div>` : ''}
                          ${d.comentario ? `<div style="font-size:var(--font-size-xs); color:var(--text-muted);">💬 ${d.comentario}</div>` : ''}
                        </td>
                        <td>
                          ${d.preparado ? '✅ ' : ''}
                          ${formatNumber(d.cantidad, 1)}
                        </td>
                        <td>${formatCurrency(d.precio_unitario)}</td>
                        <td>${formatCurrency(d.subtotal)}</td>
                        ${!isCliente ? `
                          <td>
                            <div class="table-actions">
                              <button class="btn btn-secondary btn-sm edit-qty-btn" data-id="${d.id}">✏️ Cant.</button>
                              <button class="btn btn-secondary btn-sm comment-btn" data-id="${d.id}">💬 Coment.</button>
                              ${!d.preparado ? `<button class="btn btn-secondary btn-sm prep-btn" data-id="${d.id}">✓ Listo</button>` : ''}
                            </div>
                          </td>
                        ` : ''}
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>

              <div style="display: flex; justify-content: flex-end; font-size: var(--font-size-lg); font-weight: bold; margin-top: var(--space-md);">
                Total: ${formatCurrency(order.total)}
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3>Historial del Pedido</h3>
            </div>
            <div class="card-body">
              ${history.length === 0 ? '<p style="color:var(--text-muted)">Sin registros en el historial</p>' : `
                <div style="display: flex; flex-direction: column; gap: var(--space-sm);">
                  ${history.map(h => `
                    <div style="border-bottom: 1px solid var(--border-subtle); padding-bottom: var(--space-xs); font-size: var(--font-size-sm);">
                      <strong>${PEDIDO_ESTADO_LABELS[h.estado_nuevo] || h.estado_nuevo}</strong>
                      <span style="color: var(--text-muted); float: right;">${formatDateTime(h.created_at)}</span>
                      <div style="color: var(--text-secondary); margin-top: 2px;">
                        Modificado por: ${h.usuarios ? `${h.usuarios.nombre} ${h.usuarios.apellido}` : 'Sistema'}
                        ${h.observacion ? `<br><em>${h.observacion}</em>` : ''}
                      </div>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          </div>
        </div>

        <div>
          <div class="card" style="margin-bottom: var(--space-lg);">
            <div class="card-header">
              <h3>Información General</h3>
            </div>
            <div class="card-body" style="font-size: var(--font-size-sm); display: flex; flex-direction: column; gap: var(--space-sm);">
              <div><strong>Cliente:</strong> ${order.usuarios?.nombre || ''} ${order.usuarios?.apellido || ''}</div>
              <div><strong>Dirección:</strong> ${order.usuarios?.direccion || 'No informada'}</div>
              <div><strong>Teléfono:</strong> ${order.usuarios?.telefono || 'No informado'}</div>
              <div><strong>Fecha/Hora:</strong> ${formatDateTime(`${order.fecha}T${order.hora}`)}</div>
              <div><strong>Observaciones:</strong> ${order.observaciones || 'Sin observaciones'}</div>
            </div>
          </div>

          ${canChangeEstado ? `
            <div class="card">
              <div class="card-header">
                <h3>Acciones</h3>
              </div>
              <div class="card-body" style="display: flex; flex-direction: column; gap: var(--space-sm);">
                ${order.estado === PEDIDO_ESTADOS.NUEVO ? `
                  <button class="btn btn-primary ripple btn-block" id="btn-preparar">Comenzar Preparación</button>
                ` : ''}
                ${order.estado === PEDIDO_ESTADOS.EN_PREPARACION ? `
                  <button class="btn btn-primary ripple btn-block" id="btn-listo">Marcar como Listo</button>
                ` : ''}
                ${order.estado === PEDIDO_ESTADOS.LISTO ? `
                  <button class="btn btn-primary ripple btn-block" id="btn-entregar">Registrar Entrega</button>
                ` : ''}
                ${order.estado !== PEDIDO_ESTADOS.ENTREGADO && order.estado !== PEDIDO_ESTADOS.CANCELADO ? `
                  <button class="btn btn-danger ripple btn-block" id="btn-cancelar">Cancelar Pedido</button>
                ` : ''}
              </div>
            </div>
          ` : ''}

          ${canEditCliente ? `
            <div class="card">
              <div class="card-body" style="display: flex; flex-direction: column; gap: var(--space-sm);">
                <button class="btn btn-danger ripple btn-block" id="btn-eliminar-pedido">Eliminar Pedido</button>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    // Client cancel/delete order
    const deleteBtn = content.querySelector('#btn-eliminar-pedido');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        const ok = await showConfirm({
          title: 'Eliminar Pedido',
          message: '¿Estás seguro de que querés eliminar permanentemente este pedido?',
          danger: true
        });
        if (ok) {
          const { error } = await supabase.from('pedidos').delete().eq('id', orderId);
          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast('Pedido eliminado correctamente', 'success');
            navigate('/pedidos');
          }
        }
      });
    }

    // State transitions
    const btnPrep = content.querySelector('#btn-preparar');
    if (btnPrep) {
      btnPrep.addEventListener('click', () => updateState(PEDIDO_ESTADOS.EN_PREPARACION, 'Comenzando preparación.'));
    }

    const btnListo = content.querySelector('#btn-listo');
    if (btnListo) {
      btnListo.addEventListener('click', () => updateState(PEDIDO_ESTADOS.LISTO, 'Pedido listo para retirar.'));
    }

    const btnEntregar = content.querySelector('#btn-entregar');
    if (btnEntregar) {
      btnEntregar.addEventListener('click', () => updateState(PEDIDO_ESTADOS.ENTREGADO, 'Pedido entregado al cliente.'));
    }

    const btnCancel = content.querySelector('#btn-cancelar');
    if (btnCancel) {
      btnCancel.addEventListener('click', async () => {
        const ok = await showConfirm({
          title: 'Cancelar Pedido',
          message: '¿Estás seguro de que querés cancelar este pedido?',
          danger: true
        });
        if (ok) {
          updateState(PEDIDO_ESTADOS.CANCELADO, 'Pedido cancelado.');
        }
      });
    }

    // Detail modifications (quantities, comments, ready)
    content.addEventListener('click', async (e) => {
      const editQtyBtn = e.target.closest('.edit-qty-btn');
      const commentBtn = e.target.closest('.comment-btn');
      const prepBtn = e.target.closest('.prep-btn');

      if (editQtyBtn) {
        const id = parseInt(editQtyBtn.dataset.id);
        const item = details.find(d => d.id === id);
        if (item) openQtyModal(item);
      }

      if (commentBtn) {
        const id = parseInt(commentBtn.dataset.id);
        const item = details.find(d => d.id === id);
        if (item) openCommentModal(item);
      }

      if (prepBtn) {
        const id = parseInt(prepBtn.dataset.id);
        const { error } = await supabase
          .from('pedido_detalle')
          .update({ preparado: true })
          .eq('id', id);

        if (error) {
          showToast('Error: ' + error.message, 'error');
        } else {
          showToast('Producto marcado como preparado', 'success');
          loadOrderDetail();
        }
      }
    });
  }

  async function updateState(newState, observation = '') {
    const updates = { estado: newState };
    if (newState === PEDIDO_ESTADOS.ENTREGADO) {
      updates.cerrado_por = profile.id;
      updates.cerrado_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('pedidos')
      .update(updates)
      .eq('id', orderId);

    if (error) {
      showToast('Error al actualizar estado: ' + error.message, 'error');
    } else {
      // Registrar en el historial de manera manual si es necesario
      await supabase.from('historial_pedidos').insert({
        pedido_id: orderId,
        estado_anterior: order.estado,
        estado_nuevo: newState,
        observacion: observation,
        usuario_id: profile.id
      });

      showToast(`Pedido actualizado a: ${PEDIDO_ESTADO_LABELS[newState]}`, 'success');
      loadOrderDetail();
    }
  }

  function openQtyModal(item) {
    const contentHtml = `
      <div class="form-group">
        <label class="form-label">Nueva Cantidad (Original: ${formatNumber(item.cantidad_original ?? item.cantidad, 1)})</label>
        <input type="number" step="0.1" class="form-input" id="new-item-qty" value="${item.cantidad}" />
      </div>
    `;
    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="btn-save-qty">Guardar</button>
    `;

    const { close, element } = showModal({
      title: 'Modificar Cantidad',
      content: contentHtml,
      footer: footerHtml,
      size: 'sm'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);
    element.querySelector('#btn-save-qty').addEventListener('click', async () => {
      const newQty = parseFloat(element.querySelector('#new-item-qty').value);
      if (isNaN(newQty) || newQty <= 0) return;

      const qtyOriginal = item.cantidad_original || item.cantidad;

      const { error } = await supabase
        .from('pedido_detalle')
        .update({
          cantidad: newQty,
          cantidad_original: qtyOriginal,
          modificado: true,
          modificado_por: profile.id,
          modificado_at: new Date().toISOString()
        })
        .eq('id', item.id);

      if (error) {
        showToast('Error: ' + error.message, 'error');
      } else {
        showToast('Cantidad modificada', 'success');
        close();
        loadOrderDetail();
      }
    });
  }

  function openCommentModal(item) {
    const contentHtml = `
      <div class="form-group">
        <label class="form-label">Comentario sobre el producto</label>
        <textarea class="form-textarea" id="item-comment">${item.comentario || ''}</textarea>
      </div>
    `;
    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="btn-save-comment">Guardar</button>
    `;

    const { close, element } = showModal({
      title: 'Agregar Comentario',
      content: contentHtml,
      footer: footerHtml,
      size: 'sm'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);
    element.querySelector('#btn-save-comment').addEventListener('click', async () => {
      const comment = element.querySelector('#item-comment').value.trim();

      const { error } = await supabase
        .from('pedido_detalle')
        .update({ comentario: comment })
        .eq('id', item.id);

      if (error) {
        showToast('Error: ' + error.message, 'error');
      } else {
        showToast('Comentario guardado', 'success');
        close();
        loadOrderDetail();
      }
    });
  }

  await loadOrderDetail();
}
