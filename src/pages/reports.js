// App Huerta - Reports Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { showToast } from '../components/toast.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';

export async function renderReports(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'reports-page';

  renderAppShell(container, {
    title: 'Reportes y Estadísticas',
    content: content
  });

  const today = new Date().toISOString().substring(0, 10);
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().substring(0, 10);

  content.innerHTML = `
    <div class="card" style="margin-bottom: var(--space-lg);">
      <div class="card-header">
        <h3>Filtros de Reporte</h3>
      </div>
      <div class="card-body">
        <div class="filter-bar">
          <div class="form-group">
            <label class="form-label">Fecha Desde</label>
            <input type="date" class="form-input" id="report-desde" value="${firstDayOfMonth}" />
          </div>
          <div class="form-group">
            <label class="form-label">Fecha Hasta</label>
            <input type="date" class="form-input" id="report-hasta" value="${today}" />
          </div>
          <div class="form-group">
            <label class="form-label">Tipo de Reporte</label>
            <select class="form-select" id="report-type">
              <option value="ventas_periodo">Ventas por Período</option>
              <option value="ventas_producto">Ventas por Producto</option>
              <option value="ventas_cliente">Ventas por Cliente</option>
              <option value="rentabilidad">Rentabilidad General</option>
            </select>
          </div>
          <div style="display:flex; gap: var(--space-sm);">
            <button class="btn btn-primary ripple" id="btn-run-report">🔍 Generar</button>
            <button class="btn btn-secondary ripple" id="btn-export-excel" disabled>📊 Excel</button>
            <button class="btn btn-secondary ripple" id="btn-export-pdf" disabled>📄 PDF</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 id="report-result-title">Resultados</h3>
      </div>
      <div class="card-body" id="report-result-container">
        <p style="text-align: center; color: var(--text-muted); padding: var(--space-xl);">Establecé los filtros y generá un reporte.</p>
      </div>
    </div>
  `;

  let reportData = [];
  let reportType = '';

  const btnRun = content.querySelector('#btn-run-report');
  const btnExcel = content.querySelector('#btn-export-excel');
  const btnPdf = content.querySelector('#btn-export-pdf');

  btnRun.addEventListener('click', async () => {
    const desde = content.querySelector('#report-desde').value;
    const hasta = content.querySelector('#report-hasta').value;
    reportType = content.querySelector('#report-type').value;

    if (!desde || !hasta) {
      showToast('Por favor seleccioná el rango de fechas', 'warning');
      return;
    }

    btnRun.disabled = true;
    btnRun.innerHTML = '<span class="spinner"></span> Generando...';
    content.querySelector('#report-result-container').innerHTML = `<div class="spinner-overlay" style="position:static; height:150px;"><div class="spinner-lg"></div></div>`;

    try {
      if (reportType === 'ventas_periodo') {
        const { data, error } = await supabase.rpc('get_ventas_por_periodo', { p_desde: desde, p_hasta: hasta });
        if (error) throw error;
        reportData = data || [];
        renderVentasPeriodo(desde, hasta);
      } else if (reportType === 'ventas_producto') {
        const { data, error } = await supabase.rpc('get_ventas_por_producto', { p_desde: desde, p_hasta: hasta });
        if (error) throw error;
        reportData = data || [];
        renderVentasProducto();
      } else if (reportType === 'ventas_cliente') {
        const { data, error } = await supabase.rpc('get_ventas_por_cliente', { p_desde: desde, p_hasta: hasta });
        if (error) throw error;
        reportData = data || [];
        renderVentasCliente();
      } else if (reportType === 'rentabilidad') {
        const { data, error } = await supabase.rpc('get_rentabilidad', { p_desde: desde, p_hasta: hasta });
        if (error) throw error;
        reportData = data || {};
        renderRentabilidad();
      }

      btnExcel.disabled = false;
      btnPdf.disabled = false;
    } catch (err) {
      showToast('Error al generar reporte: ' + err.message, 'error');
      content.querySelector('#report-result-container').innerHTML = `<p style="color:var(--color-danger); text-align:center;">Error: ${err.message}</p>`;
    } finally {
      btnRun.disabled = false;
      btnRun.innerHTML = '🔍 Generar';
    }
  });

  function renderVentasPeriodo(desde, hasta) {
    content.querySelector('#report-result-title').textContent = `Ventas por Período: ${formatDate(desde)} al ${formatDate(hasta)}`;
    const container = content.querySelector('#report-result-container');

    if (reportData.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: var(--space-xl);">No hay ventas en este período</p>';
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Cantidad Pedidos</th>
            <th>Total Facturado</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.map(r => `
            <tr>
              <td>${formatDate(r.fecha)}</td>
              <td>${r.cantidad_pedidos}</td>
              <td style="font-weight: bold; color: var(--color-primary-lighter);">${formatCurrency(r.total)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderVentasProducto() {
    content.querySelector('#report-result-title').textContent = 'Ventas detalladas por Producto';
    const container = content.querySelector('#report-result-container');

    if (reportData.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: var(--space-xl);">Sin ventas de productos registradas</p>';
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Cantidad Vendida</th>
            <th>Total Recaudado</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.map(r => `
            <tr>
              <td><strong>${r.producto_nombre}</strong></td>
              <td>${r.cantidad_total}</td>
              <td style="font-weight: bold; color: var(--color-primary-lighter);">${formatCurrency(r.total)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderVentasCliente() {
    content.querySelector('#report-result-title').textContent = 'Compras acumuladas por Cliente';
    const container = content.querySelector('#report-result-container');

    if (reportData.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: var(--space-xl);">Sin compras registradas</p>';
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Pedidos Realizados</th>
            <th>Monto Total Gastado</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.map(r => `
            <tr>
              <td><strong>${r.cliente_nombre}</strong></td>
              <td>${r.cantidad_pedidos}</td>
              <td style="font-weight: bold; color: var(--color-primary-lighter);">${formatCurrency(r.total)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderRentabilidad() {
    content.querySelector('#report-result-title').textContent = 'Análisis de Rentabilidad General';
    const container = content.querySelector('#report-result-container');

    const totalIngresos = reportData.ventas + reportData.ingresos;
    const totalEgresos = reportData.gastos + reportData.comisiones;
    const balance = totalIngresos - totalEgresos;

    container.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-lg); margin-bottom: var(--space-lg);">
        <div class="card" style="background: rgba(46, 125, 50, 0.05);">
          <h4>Ingresos Acumulados</h4>
          <div style="font-size: var(--font-size-2xl); font-weight: bold; color: var(--color-primary-lighter); margin-top: var(--space-xs);">
            ${formatCurrency(totalIngresos)}
          </div>
          <div style="font-size: var(--font-size-xs); color: var(--text-muted); margin-top: var(--space-xs);">
            Ventas: ${formatCurrency(reportData.ventas)} <br>
            Caja: ${formatCurrency(reportData.ingresos)}
          </div>
        </div>
        <div class="card" style="background: rgba(211, 47, 47, 0.05);">
          <h4>Egresos Acumulados</h4>
          <div style="font-size: var(--font-size-2xl); font-weight: bold; color: var(--color-danger); margin-top: var(--space-xs);">
            ${formatCurrency(totalEgresos)}
          </div>
          <div style="font-size: var(--font-size-xs); color: var(--text-muted); margin-top: var(--space-xs);">
            Gastos: ${formatCurrency(reportData.gastos)} <br>
            Liquidaciones: ${formatCurrency(reportData.comisiones)}
          </div>
        </div>
      </div>

      <div class="card" style="background: ${balance >= 0 ? 'rgba(46,125,50,0.1)' : 'rgba(211,47,47,0.1)'}; text-align:center;">
        <h3>Balance Neto</h3>
        <div style="font-size: var(--font-size-3xl); font-weight: bold; color: ${balance >= 0 ? 'var(--color-primary-lighter)' : 'var(--color-danger)'};">
          ${formatCurrency(balance)}
        </div>
      </div>
    `;
  }

  // Export to Excel using SheetJS
  btnExcel.addEventListener('click', async () => {
    const { utils, writeFile } = window.XLSX || {};
    if (!utils) {
      showToast('Cargando motor Excel...', 'info');
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      document.body.appendChild(script);
      await new Promise(r => script.onload = r);
    }

    const { utils: xlUtils, writeFile: xlWrite } = window.XLSX;
    let wsData = [];

    if (reportType === 'ventas_periodo') {
      wsData = reportData.map(r => ({
        Fecha: formatDate(r.fecha),
        Pedidos: r.cantidad_pedidos,
        Total: r.total
      }));
    } else if (reportType === 'ventas_producto') {
      wsData = reportData.map(r => ({
        Producto: r.producto_nombre,
        Cantidad: r.cantidad_total,
        Total: r.total
      }));
    } else if (reportType === 'ventas_cliente') {
      wsData = reportData.map(r => ({
        Cliente: r.cliente_nombre,
        Pedidos: r.cantidad_pedidos,
        Total: r.total
      }));
    } else if (reportType === 'rentabilidad') {
      wsData = [
        { Concepto: 'Ventas de Pedidos', Monto: reportData.ventas },
        { Concepto: 'Ingresos de Caja', Monto: reportData.ingresos },
        { Concepto: 'Gastos de Caja', Monto: reportData.gastos },
        { Concepto: 'Liquidaciones Empleados', Monto: reportData.comisiones }
      ];
    }

    const ws = xlUtils.json_to_sheet(wsData);
    const wb = xlUtils.book_new();
    xlUtils.book_append_sheet(wb, ws, 'Reporte');
    xlWrite(wb, `Reporte_${reportType}.xlsx`);
    showToast('Archivo Excel generado', 'success');
  });

  // Export to PDF using jsPDF
  btnPdf.addEventListener('click', async () => {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
      showToast('Cargando motor PDF...', 'info');
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      document.body.appendChild(script);
      await new Promise(r => script.onload = r);
    }

    const { jsPDF: jsPDFClass } = window.jspdf;
    const doc = new jsPDFClass();

    doc.setFillColor(46, 125, 50);
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('Reporte Financiero - App Huerta', 14, 20);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text(`Generado: ${formatDate(new Date())}`, 14, 45);

    let finalY = 60;
    if (reportType === 'rentabilidad') {
      doc.text(`Ventas de Pedidos: ${formatCurrency(reportData.ventas)}`, 14, 60);
      doc.text(`Ingresos de Caja: ${formatCurrency(reportData.ingresos)}`, 14, 68);
      doc.text(`Gastos de Caja: ${formatCurrency(reportData.gastos)}`, 14, 76);
      doc.text(`Liquidaciones de Empleados: ${formatCurrency(reportData.comisiones)}`, 14, 84);
      
      const balance = (reportData.ventas + reportData.ingresos) - (reportData.gastos + reportData.comisiones);
      doc.setFontSize(14);
      doc.text(`Balance Neto: ${formatCurrency(balance)}`, 14, 96);
    } else {
      // Usando tabla simple dibujada manualmente o con autotable si lo requiere
      doc.text(`Tipo de Reporte: ${reportType}`, 14, 52);
      reportData.forEach((r, idx) => {
        const text = reportType === 'ventas_periodo'
          ? `${formatDate(r.fecha)}: ${r.cantidad_pedidos} Pedidos - Total: ${formatCurrency(r.total)}`
          : reportType === 'ventas_producto'
            ? `${r.producto_nombre}: ${r.cantidad_total} uds - Total: ${formatCurrency(r.total)}`
            : `${r.cliente_nombre}: ${r.cantidad_pedidos} Pedidos - Total: ${formatCurrency(r.total)}`;
        doc.text(text, 14, finalY + (idx * 8));
      });
    }

    doc.save(`Reporte_${reportType}.pdf`);
    showToast('Archivo PDF generado', 'success');
  });
}
