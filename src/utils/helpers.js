// App Huerta - Utility Functions

/** Format date to DD/MM/YYYY */
export function formatDate(date) {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Format date and time */
export function formatDateTime(date) {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

/** Format time only */
export function formatTime(time) {
  if (!time) return '-';
  return time.substring(0, 5);
}

/** Format currency (ARS) */
export function formatCurrency(amount) {
  if (amount == null) return '$0,00';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2
  }).format(amount);
}

/** Format number */
export function formatNumber(n, decimals = 0) {
  if (n == null) return '0';
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(n);
}

/** Format percentage */
export function formatPercent(n) {
  if (n == null) return '0%';
  return `${formatNumber(n, 1)}%`;
}

/** Relative time ago */
export function timeAgo(date) {
  if (!date) return '';
  const now = new Date();
  const d = new Date(date);
  const seconds = Math.floor((now - d) / 1000);

  if (seconds < 60) return 'Hace un momento';
  if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `Hace ${Math.floor(seconds / 3600)} h`;
  if (seconds < 604800) return `Hace ${Math.floor(seconds / 86400)} días`;
  return formatDate(date);
}

/** Generate initials from name */
export function getInitials(nombre, apellido) {
  return `${(nombre || '')[0] || ''}${(apellido || '')[0] || ''}`.toUpperCase();
}

/** Debounce function */
export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** Sanitize HTML to prevent XSS */
export function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/** Deep clone object */
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/** Download blob as file */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
