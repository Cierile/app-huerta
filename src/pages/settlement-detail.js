// App Huerta - Settlement Detail Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';
import { ROLES, LIQUIDACION_ESTADO_LABELS, LIQUIDACION_ESTADOS } from '../config.js';
import { showConfirm } from '../components/modal.js';
import { navigate } from '../router.js';

export async function renderSettlementDetail(container, params) {
  const profile = store.get('profile');
  if (!profile) return;

  const liqId = parseInt(params.id);
  const content = document.createElement('div');
  content.className = 'settlement-detail-page';

  renderAppShell(container, {
    title: `Detalle de Liquidación`,
    content: content
  });

  content.innerHTML = `<div class="spinner-overlay"><div class="spinner-lg"></div></div>`;

  let liq = null;
  let items = [];

  const isAdmin = profile.rol_id === ROLES.ADMIN;
  const isEmpleado = profile.rol_id === ROLES.EMPLEADO;

  async function loadDetail() {
    const { data: liqData, error: liqErr } = await supabase
      .from('liquidaciones')
      .select('*, usuarios!empleado_id(nombre, apellido, email, telefono, direccion)')
      .eq('id', liqId)
      .single();

    if (liqErr) {
      showToast('Error al cargar liquidación: ' + liqErr.message, 'error');
      return;
    }

    liq = liqData;

    const { data: itemsData } = await supabase
      .from('liquidacion_items')
      .select('*')
      .eq('liquidacion_id', liqId);

    items = itemsData || [];
    render();
  }

  function render() {
    const isBorrador = liq.estado === LIQUIDACION_ESTADOS.BORRADOR;
    const isEmitida = liq.estado === LIQUIDACION_ESTADOS.EMITIDA;
    const isPendienteAceptacion = liq.estado === LIQUIDACION_ESTADOS.PENDIENTE_ACEPTACION;
    const isPendientePago = liq.estado === LIQUIDACION_ESTADOS.PENDIENTE_PAGO;

    const canAceptar = isEmpleado && (isEmitida || isPendienteAceptacion);
    const canPagar = isAdmin && isPendientePago;
    const canDelete = isAdmin && isEmitida;

    content.innerHTML = `
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-lg);">
        <div>
          <div class="card" style="margin-bottom: var(--space-lg);">
            <div class="card-header">
              <h3>Liquidación ${liq.numero}</h3>
              <span class="badge badge-${liq.estado}">${LIQUIDACION_ESTADO_LABELS[liq.estado] || liq.estado}</span>
            </div>
            <div class="card-body">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Concepto</th>
                    <th>Tipo</th>
                    <th>Monto</th>
                  </tr>
                </thead>
                <tbody>
                  ${items.map(it => `
                    <tr>
                      <td>${it.descripcion}</td>
                      <td>
                        <span class="badge ${it.tipo === 'comision' ? 'badge-success' : 'badge-danger'}">
                          ${it.tipo === 'comision' ? 'Comisión' : 'Descuento'}
                        </span>
                      </td>
                      <td style="font-weight: bold; color: ${it.tipo === 'comision' ? 'var(--color-primary-lighter)' : 'var(--color-danger)'};">
                        ${it.tipo === 'comision' ? '+' : '-'}${formatCurrency(it.monto)}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>

              <div style="display: flex; flex-direction: column; align-items: flex-end; gap: var(--space-xs); margin-top: var(--space-lg); border-top: 1px solid var(--border-subtle); padding-top: var(--space-md);">
                <div>Subtotal: <strong>${formatCurrency(liq.subtotal)}</strong></div>
                <div>Descuentos: <strong style="color: var(--color-danger);">${formatCurrency(liq.total_descuentos)}</strong></div>
                <div style="font-size: var(--font-size-lg); font-weight: bold;">Total Neto: ${formatCurrency(liq.total)}</div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div class="card" style="margin-bottom: var(--space-lg);">
            <div class="card-header">
              <h3>Empleado</h3>
            </div>
            <div class="card-body" style="font-size: var(--font-size-sm); display: flex; flex-direction: column; gap: var(--space-sm);">
              <div><strong>Nombre:</strong> ${liq.usuarios?.nombre || ''} ${liq.usuarios?.apellido || ''}</div>
              <div><strong>Período:</strong> ${formatDate(liq.fecha_desde)} al ${formatDate(liq.fecha_hasta)}</div>
              <div><strong>Email:</strong> ${liq.usuarios?.email || '-'}</div>
              <div><strong>Teléfono:</strong> ${liq.usuarios?.telefono || '-'}</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3>Acciones</h3>
            </div>
            <div class="card-body" style="display: flex; flex-direction: column; gap: var(--space-sm);">
              ${canAceptar ? `
                <button class="btn btn-primary ripple btn-block" id="btn-aceptar-liq">Aceptar Liquidación</button>
              ` : ''}

              ${canPagar ? `
                <button class="btn btn-primary ripple btn-block" id="btn-pagar-liq">Registrar Pago y Descargar PDF</button>
              ` : ''}

              ${canDelete ? `
                <button class="btn btn-danger ripple btn-block" id="btn-delete-liq">Eliminar Liquidación</button>
              ` : ''}

              ${liq.estado === LIQUIDACION_ESTADOS.FINALIZADA ? `
                <button class="btn btn-secondary ripple btn-block" id="btn-download-pdf">Descargar PDF</button>
              ` : ''}

              <button class="btn btn-secondary ripple btn-block" onclick="window.history.back()">Volver</button>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    const btnAceptar = content.querySelector('#btn-aceptar-liq');
    if (btnAceptar) {
      btnAceptar.addEventListener('click', async () => {
        const ok = await showConfirm({
          title: 'Aceptar Liquidación',
          message: '¿Estás de acuerdo con los montos presentados? Al aceptar, la liquidación pasará a estado pendiente de pago.',
          confirmText: 'Aceptar'
        });

        if (ok) {
          const { error } = await supabase
            .from('liquidaciones')
            .update({
              estado: LIQUIDACION_ESTADOS.PENDIENTE_PAGO,
              aceptada_at: new Date().toISOString()
            })
            .eq('id', liqId);

          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast('Liquidación aceptada', 'success');
            loadDetail();
          }
        }
      });
    }

    const btnPagar = content.querySelector('#btn-pagar-liq');
    if (btnPagar) {
      btnPagar.addEventListener('click', async () => {
        const ok = await showConfirm({
          title: 'Registrar Pago',
          message: '¿Confirmás que has realizado el pago total de esta liquidación?'
        });

        if (ok) {
          const { error } = await supabase
            .from('liquidaciones')
            .update({
              estado: LIQUIDACION_ESTADOS.FINALIZADA,
              pagada_at: new Date().toISOString()
            })
            .eq('id', liqId);

          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast('Pago registrado. Generando PDF...', 'success');
            await generatePDF();
            loadDetail();
          }
        }
      });
    }

    const btnDownload = content.querySelector('#btn-download-pdf');
    if (btnDownload) {
      btnDownload.addEventListener('click', () => generatePDF());
    }

    const btnDelete = content.querySelector('#btn-delete-liq');
    if (btnDelete) {
      btnDelete.addEventListener('click', async () => {
        const ok = await showConfirm({
          title: 'Eliminar Liquidación',
          message: '¿Estás seguro de que querés eliminar esta liquidación?',
          danger: true
        });

        if (ok) {
          const { error } = await supabase.from('liquidaciones').delete().eq('id', liqId);
          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast('Liquidación eliminada', 'success');
            navigate('/liquidaciones');
          }
        }
      });
    }
  }

  async function generatePDF() {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
      // Cargamos jsPDF dinámicamente si no está en el window
      showToast('Generador de PDF cargando...', 'info');
      // Intentamos usar la CDN para jsPDF si no cargó del bundle
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      document.body.appendChild(script);
      await new Promise(r => script.onload = r);
      // Cargar también autoTable
      const script2 = document.createElement('script');
      script2.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js';
      document.body.appendChild(script2);
      await new Promise(r => script2.onload = r);
    }

    const { jsPDF: jsPDFClass } = window.jspdf;
    const doc = new jsPDFClass();

    // Diseño del PDF
    doc.setFont('helvetica');
    doc.setFillColor(46, 125, 50); // Verde de la marca
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('App Huerta - Recibo de Liquidación', 14, 25);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text(`Liquidación N°: ${liq.numero}`, 14, 50);
    doc.text(`Fecha Emisión: ${formatDate(new Date())}`, 14, 57);
    doc.text(`Período: ${formatDate(liq.fecha_desde)} al ${formatDate(liq.fecha_hasta)}`, 14, 64);

    doc.setFontSize(14);
    doc.text('Datos del Empleado:', 14, 78);
    doc.setFontSize(12);
    doc.text(`Nombre: ${liq.usuarios?.nombre || ''} ${liq.usuarios?.apellido || ''}`, 14, 85);
    doc.text(`Dirección: ${liq.usuarios?.direccion || 'No informada'}`, 14, 92);

    // Tabla de ítems usando jspdf-autotable
    const headers = [['Concepto', 'Tipo', 'Monto']];
    const data = items.map(it => [
      it.descripcion,
      it.tipo === 'comision' ? 'Comisión' : 'Descuento',
      formatCurrency(it.monto)
    ]);

    doc.autoTable({
      head: headers,
      body: data,
      startY: 102,
      theme: 'grid',
      headStyles: { fillColor: [46, 125, 50] },
      styles: { fontSize: 10 }
    });

    const finalY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(12);
    doc.text(`Subtotal: ${formatCurrency(liq.subtotal)}`, 130, finalY);
    doc.text(`Descuentos: ${formatCurrency(liq.total_descuentos)}`, 130, finalY + 7);
    doc.setFontSize(14);
    doc.text(`Total Neto: ${formatCurrency(liq.total)}`, 130, finalY + 16);

    // Firmas
    const firmaY = finalY + 45;
    doc.setFontSize(10);
    doc.line(14, firmaY, 80, firmaY);
    doc.text('Firma Empleado', 14, firmaY + 5);

    doc.line(120, firmaY, 190, firmaY);
    doc.text('Firma Administrador', 120, firmaY + 5);

    // Agregar un código QR simple con el identificador único (usamos api para generar una URL de imagen QR o libreria si está disponible)
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(liq.numero)}`;
    
    // Agregamos imagen al pdf
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = qrUrl;
    img.onload = function () {
      doc.addImage(img, 'PNG', 14, firmaY + 15, 30, 30);
      doc.save(`Liquidacion_${liq.numero}.pdf`);
    };
  }

  await loadDetail();
}
