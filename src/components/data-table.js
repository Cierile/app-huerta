// App Huerta - Data Table Component (reusable sortable/filterable table)
import { escapeHtml } from '../utils/helpers.js';

/**
 * Render a data table with sorting, pagination, and search
 * @param {HTMLElement} container
 * @param {Object} options
 */
export function renderDataTable(container, {
  columns,       // [{ key, label, sortable?, render?, width? }]
  data,          // Array of objects
  pageSize = 15,
  searchable = true,
  searchPlaceholder = 'Buscar...',
  emptyMessage = 'No hay datos para mostrar',
  emptyIcon = '📋',
  onRowClick,
  rowClass
}) {
  let currentPage = 1;
  let sortKey = null;
  let sortDir = 'asc';
  let searchTerm = '';

  function getFilteredData() {
    let filtered = [...data];

    // Search
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(row =>
        columns.some(col => {
          const val = row[col.key];
          return val != null && String(val).toLowerCase().includes(term);
        })
      );
    }

    // Sort
    if (sortKey) {
      filtered.sort((a, b) => {
        const aVal = a[sortKey] ?? '';
        const bVal = b[sortKey] ?? '';
        const cmp = typeof aVal === 'number' ? aVal - bVal : String(aVal).localeCompare(String(bVal));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return filtered;
  }

  function render() {
    const filtered = getFilteredData();
    const totalPages = Math.ceil(filtered.length / pageSize);
    if (currentPage > totalPages) currentPage = Math.max(1, totalPages);
    const start = (currentPage - 1) * pageSize;
    const pageData = filtered.slice(start, start + pageSize);

    let html = '';

    // Search bar
    if (searchable) {
      html += `
        <div class="search-input-wrapper" style="margin-bottom: var(--space-md); max-width: 320px;">
          <span class="search-icon">🔍</span>
          <input type="text" class="form-input" placeholder="${searchPlaceholder}"
            value="${escapeHtml(searchTerm)}" data-action="search" />
        </div>
      `;
    }

    if (filtered.length === 0) {
      html += `
        <div class="empty-state">
          <div class="empty-state-icon">${emptyIcon}</div>
          <h3>${emptyMessage}</h3>
        </div>
      `;
    } else {
      html += '<div class="table-container"><table class="data-table"><thead><tr>';

      // Headers
      for (const col of columns) {
        const isSorted = sortKey === col.key;
        const sortIcon = isSorted ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';
        const classes = [col.sortable !== false ? 'sortable' : '', isSorted ? 'sorted' : ''].filter(Boolean).join(' ');
        const style = col.width ? `style="width:${col.width}"` : '';
        html += `<th class="${classes}" data-sort="${col.key}" ${style}>${col.label}<span class="sort-icon">${sortIcon}</span></th>`;
      }
      html += '</tr></thead><tbody>';

      // Rows
      for (const row of pageData) {
        const cls = rowClass ? rowClass(row) : '';
        const clickAttr = onRowClick ? 'style="cursor:pointer"' : '';
        html += `<tr class="${cls}" data-id="${row.id}" ${clickAttr}>`;
        for (const col of columns) {
          const val = col.render ? col.render(row[col.key], row) : escapeHtml(String(row[col.key] ?? ''));
          html += `<td>${val}</td>`;
        }
        html += '</tr>';
      }
      html += '</tbody></table></div>';

      // Pagination
      if (totalPages > 1) {
        html += '<div class="pagination">';
        html += `<button class="pagination-btn" data-page="prev" ${currentPage <= 1 ? 'disabled' : ''}>‹</button>`;
        for (let i = 1; i <= totalPages; i++) {
          if (totalPages > 7 && i > 2 && i < totalPages - 1 && Math.abs(i - currentPage) > 1) {
            if (i === 3 || i === totalPages - 2) html += '<span class="pagination-info">…</span>';
            continue;
          }
          html += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
        }
        html += `<button class="pagination-btn" data-page="next" ${currentPage >= totalPages ? 'disabled' : ''}>›</button>`;
        html += `<span class="pagination-info">${filtered.length} resultado${filtered.length !== 1 ? 's' : ''}</span>`;
        html += '</div>';
      }
    }

    container.innerHTML = html;

    // Bind events
    container.querySelectorAll('[data-sort]').forEach(th => {
      if (th.classList.contains('sortable')) {
        th.addEventListener('click', () => {
          const key = th.dataset.sort;
          if (sortKey === key) {
            sortDir = sortDir === 'asc' ? 'desc' : 'asc';
          } else {
            sortKey = key;
            sortDir = 'asc';
          }
          render();
        });
      }
    });

    container.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.page;
        if (p === 'prev') currentPage--;
        else if (p === 'next') currentPage++;
        else currentPage = parseInt(p);
        render();
      });
    });

    const searchInput = container.querySelector('[data-action="search"]');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchTerm = e.target.value;
        currentPage = 1;
        render();
      });
      // Restore focus
      if (document.activeElement?.dataset?.action === 'search') {
        searchInput.focus();
        searchInput.setSelectionRange(searchInput.value.length, searchInput.value.length);
      }
    }

    if (onRowClick) {
      container.querySelectorAll('tbody tr[data-id]').forEach(tr => {
        tr.addEventListener('click', () => onRowClick(tr.dataset.id));
      });
    }
  }

  render();

  return {
    refresh(newData) {
      data = newData;
      render();
    }
  };
}
