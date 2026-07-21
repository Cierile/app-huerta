// App Huerta - Settlements Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { ROLES, LIQUIDACION_ESTADO_LABELS, LIQUIDACION_ESTADOS } from '../config.js';
import { renderDataTable } from '../components/data-table.js';
import { showModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';
import { navigate } from '../router.js';

export async function renderSettlements(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'settlements-page';

  renderAppShell(container, {
    title: profile.rol_id === ROLES.ADMIN ? 'Liquidaciones de Empleados' : 'Mis Liquidaciones',
    content: content
  });

  const isAdmin = profile.rol_id === ROLES.ADMIN;

  content.innerHTML = `
    <div class="page-header">
      <h2>Liquidaciones</h2>
      ${isAdmin ? '<button class="btn btn-primary ripple" id="btn-new-settlement">➕ Emitir Liquidación</button>' : ''}
    </div>
    <div id="settlements-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let settlements = [];
  let employees = [];
  let table = null;

  async function loadInitialData() {
    if (isAdmin) {
      const { data: emps } = await supabase
        .from('usuarios')
        .select('id, nombre, apellido')
        .eq('rol_id', ROLES.EMPLEADO)
        .eq('activo', true);
      employees = emps || [];
    }
    await loadSettlements();
  }

  async function loadSettlements() {
    let query = supabase
      .from('liquidaciones')
      .select('*, usuarios!empleado_id(nombre, apellido)')
      .order('created_at', { ascending: false });

    if (!isAdmin) {
      query = query.eq('empleado_id', profile.id);
    }

    const { data, error } = await query;
    if (error) {
      showToast('Error al cargar liquidaciones: ' + error.message, 'error');
      return;
    }

    settlements = data || [];
    renderTable();
  }

  function renderTable() {
    const tableContainer = content.querySelector('#settlements-table-container');
    table = renderDataTable(tableContainer, {
      columns: [
        { key: 'numero', label: 'Número', sortable: true },
        ...(isAdmin ? [{ key: 'empleado', label: 'Empleado', sortable: true, render: (val, row) => `${row.usuarios?.nombre || ''} ${row.usuarios?.apellido || ''}` }] : []),
        { key: 'fecha_desde', label: 'Desde', sortable: true, render: (val) => formatDate(val) },
        { key: 'fecha_hasta', label: 'Hasta', sortable: true, render: (val) => formatDate(val) },
        { key: 'total', label: 'Total', sortable: true, render: (val) => formatCurrency(val) },
        {
          key: 'estado',
          label: 'Estado',
          sortable: true,
          render: (val) => `<span class="badge badge-${val}">${LIQUIDACION_ESTADO_LABELS[val] || val}</span>`
        },
        {
          key: 'id',
          label: 'Acciones',
          sortable: false,
          render: (val) => `<button class="btn btn-secondary btn-sm view-sett-btn" data-id="${val}">🔍 Detalle</button>`
        }
      ],
      data: settlements,
      searchPlaceholder: 'Buscar liquidación...',
      onRowClick: (id) => navigate(`/liquidaciones/${id}`)
    });

    tableContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.view-sett-btn');
      if (btn) {
        e.stopPropagation();
        navigate(`/liquidaciones/${btn.dataset.id}`);
      }
    });
  }

  function openCreateSettlementModal() {
    const contentHtml = `
      <form id="settlement-create-form">
        <div class="form-group">
          <label class="form-label">Empleado <span class="required">*</span></label>
          <select class="form-select" id="sett-emp-id" required>
            <option value="">Seleccionar empleado...</option>
            ${employees.map(e => `<option value="${e.id}">${e.nombre} ${e.apellido}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Fecha Desde <span class="required">*</span></label>
            <input type="date" class="form-input" id="sett-desde" required />
          </div>
          <div class="form-group">
            <label class="form-label">Fecha Hasta <span class="required">*</span></label>
            <input type="date" class="form-input" id="sett-hasta" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Descuentos Generales ($)</label>
          <input type="number" step="0.01" class="form-input" id="sett-descuentos" value="0" />
        </div>
        <div class="form-group">
          <label class="form-label">Observaciones</label>
          <textarea class="form-textarea" id="sett-obs" placeholder="Ej. Bonus por productividad, etc."></textarea>
        </div>
        <div id="modal-sett-error" class="form-error" style="display:none; margin-top: var(--space-md);"></div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="modal-sett-submit">Generar Preliminar</button>
    `;

    const { close, element } = showModal({
      title: 'Nueva Liquidación',
      content: contentHtml,
      footer: footerHtml,
      size: 'md'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);
    element.querySelector('#modal-sett-submit').addEventListener('click', async () => {
      const errorDiv = element.querySelector('#modal-sett-error');
      errorDiv.style.display = 'none';

      const empId = element.querySelector('#sett-emp-id').value;
      const desde = element.querySelector('#sett-desde').value;
      const hasta = element.querySelector('#sett-hasta').value;
      const descMonto = parseFloat(element.querySelector('#sett-descuentos').value) || 0;
      const obs = element.querySelector('#sett-obs').value.trim();

      if (!empId || !desde || !hasta) {
        errorDiv.textContent = 'Empleado y Fechas son obligatorios';
        errorDiv.style.display = 'block';
        return;
      }

      const submitBtn = element.querySelector('#modal-sett-submit');
      submitBtn.disabled = true;

      try {
        // Query finished orders of the employee in the date range to calculate commission.
        // We'll search details of finished orders where modifying/closing actions may relate.
        // Let's assume order commission is calculated by multiplying detail.precio_unitario * detail.cantidad * (product.comision_porcentaje/100)
        const { data: orderDetails, error: oErr } = await supabase
          .from('pedido_detalle')
          .select('*, pedidos!inner(fecha, estado, cerrado_por), productos(comision_porcentaje, nombre)')
          .eq('pedidos.estado', 'entregado')
          .eq('pedidos.cerrado_por', empId)
          .gte('pedidos.fecha', desde)
          .lte('pedidos.fecha', hasta);

        if (oErr) throw oErr;

        let comisionesMonto = 0;
        const items = [];

        orderDetails?.forEach(od => {
          const comPorc = od.productos?.comision_porcentaje || 0;
          if (comPorc > 0) {
            const comm = od.subtotal * (comPorc / 100);
            comisionesMonto += comm;
            items.push({
              tipo: 'comision',
              descripcion: `Comisión por ${od.productos.nombre} en pedido ${od.pedidos.numero || ''}`,
              pedido_id: od.pedido_id,
              monto: comm
            });
          }
        });

        if (descMonto > 0) {
          items.push({
            tipo: 'descuento',
            descripcion: 'Descuento general/anticipo',
            monto: descMonto
          });
        }

        const total = comisionesMonto - descMonto;

        // Insert settlement as 'borrador' or 'emitida' directly
        const { data: newLiq, error: liqErr } = await supabase
          .from('liquidaciones')
          .insert({
            empleado_id: empId,
            fecha_desde: desde,
            fecha_hasta: hasta,
            estado: LIQUIDACION_ESTADOS.EMITIDA,
            subtotal: comisionesMonto,
            total_descuentos: descMonto,
            total: total,
            observaciones: obs,
            created_by: profile.id
          })
          .select()
          .single();

        if (liqErr) throw liqErr;

        // Insert details
        if (items.length > 0) {
          const detailItems = items.map(it => ({
            ...it,
            liquidacion_id: newLiq.id
          }));
          const { error: detErr } = await supabase.from('liquidacion_items').insert(detailItems);
          if (detErr) throw detErr;
        }

        showToast('Liquidación emitida exitosamente', 'success');
        close();
        loadSettlements();
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
      }
    });
  }

  if (isAdmin) {
    content.querySelector('#btn-new-settlement').addEventListener('click', openCreateSettlementModal);
  }

  await loadInitialData();
}
