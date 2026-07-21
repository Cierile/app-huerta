// App Huerta - App Shell Component (sidebar + header layout)
import { store } from '../lib/store.js';
import { auth } from '../lib/auth.js';
import { notifications } from '../lib/notifications.js';
import { navigate } from '../router.js';
import { ROLES, ROLE_NAMES } from '../config.js';
import { getInitials, timeAgo } from '../utils/helpers.js';

export function renderAppShell(container, { title, content }) {
  const profile = store.get('profile');
  if (!profile) return;

  const rolId = profile.rol_id;
  const initials = getInitials(profile.nombre, profile.apellido);
  const rolName = profile.roles?.nombre || ROLE_NAMES[rolId] || 'Usuario';

  const navItems = getNavItems(rolId);

  container.innerHTML = `
    <div class="app-layout">
      <div class="sidebar-overlay" id="sidebar-overlay"></div>
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-logo">🌿</div>
          <div class="sidebar-brand">
            <span class="sidebar-brand-name">App Huerta</span>
            <span class="sidebar-brand-sub">Gestión integral</span>
          </div>
        </div>
        <nav class="sidebar-nav">
          ${navItems.map(section => `
            <div class="sidebar-section">
              <div class="sidebar-section-title">${section.title}</div>
              ${section.items.map(item => `
                <a href="#${item.path}" class="sidebar-link ${isActive(item.path) ? 'active' : ''}" data-path="${item.path}">
                  <span class="sidebar-link-icon">${item.icon}</span>
                  ${item.label}
                </a>
              `).join('')}
            </div>
          `).join('')}
        </nav>
        <div class="sidebar-footer">
          <div class="sidebar-user" id="sidebar-user">
            <div class="sidebar-user-avatar">${initials}</div>
            <div class="sidebar-user-info">
              <div class="sidebar-user-name">${profile.nombre} ${profile.apellido}</div>
              <div class="sidebar-user-role">${rolName}</div>
            </div>
          </div>
        </div>
      </aside>
      <div class="main-content">
        <header class="header">
          <div class="header-left">
            <button class="menu-toggle" id="menu-toggle" aria-label="Abrir menú">☰</button>
            <h1 class="header-title">${title}</h1>
          </div>
          <div class="header-right">
            <div class="notification-bell dropdown" id="notif-dropdown">
              <button class="btn btn-ghost btn-icon" id="notif-btn" aria-label="Notificaciones">
                🔔
                <span class="notification-count" id="notif-count" style="display:none">0</span>
              </button>
              <div class="dropdown-menu" id="notif-menu" style="width: 320px; max-height: 400px; overflow-y: auto;">
                <div id="notif-list">
                  <div class="empty-state" style="padding: 1rem;">
                    <p style="font-size: var(--font-size-sm);">Sin notificaciones</p>
                  </div>
                </div>
              </div>
            </div>
            <div class="dropdown" id="user-dropdown">
              <button class="btn btn-ghost btn-icon" id="user-menu-btn" style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--green-700),var(--green-500));color:white;font-size:var(--font-size-sm);font-weight:700;">${initials}</button>
              <div class="dropdown-menu" id="user-menu">
                <button class="dropdown-item" data-action="profile">👤 Mi perfil</button>
                <div class="dropdown-divider"></div>
                <button class="dropdown-item danger" data-action="logout">🚪 Cerrar sesión</button>
              </div>
            </div>
          </div>
        </header>
        <main class="page-content" id="page-content">
          ${typeof content === 'string' ? content : ''}
        </main>
      </div>
    </div>
  `;

  // If content is element, append it
  if (content instanceof HTMLElement) {
    const pageContent = container.querySelector('#page-content');
    pageContent.innerHTML = '';
    pageContent.appendChild(content);
  }

  // Bind sidebar toggle
  const sidebar = container.querySelector('#sidebar');
  const overlay = container.querySelector('#sidebar-overlay');
  const menuToggle = container.querySelector('#menu-toggle');

  menuToggle?.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });

  overlay?.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  });

  // Bind dropdowns
  setupDropdown(container.querySelector('#notif-btn'), container.querySelector('#notif-menu'));
  setupDropdown(container.querySelector('#user-menu-btn'), container.querySelector('#user-menu'));

  // Bind user menu actions
  container.querySelector('[data-action="profile"]')?.addEventListener('click', () => navigate('/perfil'));
  container.querySelector('[data-action="logout"]')?.addEventListener('click', async () => {
    await auth.logout();
    navigate('/');
  });
  container.querySelector('#sidebar-user')?.addEventListener('click', () => navigate('/perfil'));

  // Load notifications
  updateNotifications(container);

  // Subscribe to real-time notifications
  const notifChannel = notifications.subscribe();
  store.subscribe('unreadCount', () => updateNotifications(container));

  // Close sidebar on nav link click (mobile)
  container.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  });

  return () => {
    // Cleanup
    if (notifChannel) {
      notifChannel.unsubscribe();
    }
  };
}

function setupDropdown(trigger, menu) {
  if (!trigger || !menu) return;
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    // Close other dropdowns
    document.querySelectorAll('.dropdown-menu.active').forEach(m => {
      if (m !== menu) m.classList.remove('active');
    });
    menu.classList.toggle('active');
  });

  document.addEventListener('click', () => menu.classList.remove('active'));
  menu.addEventListener('click', (e) => e.stopPropagation());
}

async function updateNotifications(container) {
  await notifications.loadUnread();
  const notifs = store.get('notifications') || [];
  const count = store.get('unreadCount') || 0;

  const countEl = container.querySelector('#notif-count');
  if (countEl) {
    countEl.textContent = count;
    countEl.style.display = count > 0 ? 'flex' : 'none';
  }

  const listEl = container.querySelector('#notif-list');
  if (listEl) {
    if (notifs.length === 0) {
      listEl.innerHTML = `
        <div style="padding: 1.5rem; text-align: center;">
          <p style="font-size: var(--font-size-sm); color: var(--text-muted);">Sin notificaciones nuevas</p>
        </div>
      `;
    } else {
      listEl.innerHTML = notifs.map(n => `
        <div class="dropdown-item" style="flex-direction:column;align-items:flex-start;gap:2px;padding:0.75rem;" data-notif-id="${n.id}">
          <strong style="font-size:var(--font-size-sm);">${n.titulo}</strong>
          <span style="font-size:var(--font-size-xs);color:var(--text-muted);">${n.mensaje}</span>
          <span style="font-size:var(--font-size-xs);color:var(--text-muted);">${timeAgo(n.created_at)}</span>
        </div>
      `).join('') + `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item" id="mark-all-read" style="justify-content:center;color:var(--color-primary-lighter);font-size:var(--font-size-sm);">
          Marcar todas como leídas
        </button>
      `;

      listEl.querySelectorAll('[data-notif-id]').forEach(el => {
        el.addEventListener('click', async () => {
          await notifications.markAsRead(parseInt(el.dataset.notifId));
          updateNotifications(container);
        });
      });

      listEl.querySelector('#mark-all-read')?.addEventListener('click', async () => {
        await notifications.markAllAsRead();
        updateNotifications(container);
      });
    }
  }
}

function isActive(path) {
  const hash = window.location.hash.slice(1) || '/dashboard';
  return hash === path || hash.startsWith(path + '/');
}

function getNavItems(rolId) {
  const sections = [];

  // Main section
  const main = { title: 'Principal', items: [
    { path: '/dashboard', icon: '📊', label: 'Dashboard' }
  ]};

  if (rolId === ROLES.CLIENTE) {
    main.items.push({ path: '/pedidos', icon: '📦', label: 'Mis Pedidos' });
  }

  sections.push(main);

  // Operations (Empleado & Admin)
  if (rolId === ROLES.ADMIN || rolId === ROLES.EMPLEADO) {
    sections.push({
      title: 'Operaciones',
      items: [
        { path: '/pedidos', icon: '📦', label: 'Pedidos' },
        ...(rolId === ROLES.ADMIN ? [{ path: '/liquidaciones', icon: '💰', label: 'Liquidaciones' }] : []),
        ...(rolId === ROLES.EMPLEADO ? [{ path: '/liquidaciones', icon: '💰', label: 'Mis Liquidaciones' }] : [])
      ]
    });
  }

  // Catalog (Admin)
  if (rolId === ROLES.ADMIN) {
    sections.push({
      title: 'Catálogo',
      items: [
        { path: '/productos', icon: '🥬', label: 'Productos' },
        { path: '/categorias', icon: '📂', label: 'Categorías' },
        { path: '/combos', icon: '📦', label: 'Combos' }
      ]
    });
  }

  // Finance (Admin)
  if (rolId === ROLES.ADMIN) {
    sections.push({
      title: 'Finanzas',
      items: [
        { path: '/ingresos-gastos', icon: '💵', label: 'Ingresos y Gastos' },
        { path: '/movimientos', icon: '📋', label: 'Movimientos' }
      ]
    });
  }

  // Admin section
  if (rolId === ROLES.ADMIN) {
    sections.push({
      title: 'Administración',
      items: [
        { path: '/usuarios', icon: '👥', label: 'Usuarios' },
        { path: '/reportes', icon: '📈', label: 'Reportes' },
        { path: '/auditoria', icon: '🔍', label: 'Auditoría' }
      ]
    });
  }

  return sections;
}

/** Get the page content container (for pages that need to render into the shell) */
export function getPageContent() {
  return document.getElementById('page-content');
}
