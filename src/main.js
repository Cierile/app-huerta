// App Huerta - Main Entry Point
import './styles/index.css';
import { initRouter, route, navigate } from './router.js';
import { auth } from './lib/auth.js';
import { store } from './lib/store.js';

// Import Pages
import { renderLanding } from './pages/landing.js';
import { renderLogin } from './pages/login.js';
import { renderRegister } from './pages/register.js';
import { renderResetPassword } from './pages/reset-password.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderUsers } from './pages/users.js';
import { renderProducts } from './pages/products.js';
import { renderCategories } from './pages/categories.js';
import { renderCombos } from './pages/combos.js';
import { renderOrders } from './pages/orders.js';
import { renderOrderCreate } from './pages/order-create.js';
import { renderOrderDetail } from './pages/order-detail.js';
import { renderSettlements } from './pages/settlements.js';
import { renderSettlementDetail } from './pages/settlement-detail.js';
import { renderIncomeExpenses } from './pages/income-expenses.js';
import { renderMovements } from './pages/movements.js';
import { renderReports } from './pages/reports.js';
import { renderAudit } from './pages/audit.js';
import { renderProfile } from './pages/profile.js';

import { ROLES } from './config.js';

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('Service Worker registrado correctamente', reg.scope))
      .catch(err => console.error('Error al registrar Service Worker', err));
  });
}

async function startApp() {
  const appContainer = document.getElementById('app');
  appContainer.innerHTML = '<div class="spinner-overlay"><div class="spinner-lg"></div></div>';

  try {
    // Check initial auth session
    await auth.init();

    // Define SPA Routes
    route('/', renderLanding, { public: true });
    route('/login', renderLogin, { public: true });
    route('/registro', renderRegister, { public: true });
    route('/reset-password', renderResetPassword, { public: true });
    
    // Protected Routes
    route('/dashboard', renderDashboard);
    route('/perfil', renderProfile);
    route('/pedidos', renderOrders);
    
    // Client Role Routes
    route('/pedidos/nuevo', renderOrderCreate, { roles: [ROLES.CLIENTE] });
    route('/pedidos/:id', renderOrderDetail);

    // Operator (Empleado / Admin) Routes
    route('/liquidaciones', renderSettlements, { roles: [ROLES.ADMIN, ROLES.EMPLEADO] });
    route('/liquidaciones/:id', renderSettlementDetail, { roles: [ROLES.ADMIN, ROLES.EMPLEADO] });

    // Admin-Only Catalog
    route('/productos', renderProducts, { roles: [ROLES.ADMIN] });
    route('/categorias', renderCategories, { roles: [ROLES.ADMIN] });
    route('/combos', renderCombos, { roles: [ROLES.ADMIN] });

    // Admin-Only Finance
    route('/ingresos-gastos', renderIncomeExpenses, { roles: [ROLES.ADMIN] });
    route('/movimientos', renderMovements, { roles: [ROLES.ADMIN, ROLES.EMPLEADO] });

    // Admin-Only Core Settings & Logs
    route('/usuarios', renderUsers, { roles: [ROLES.ADMIN] });
    route('/reportes', renderReports, { roles: [ROLES.ADMIN] });
    route('/auditoria', renderAudit, { roles: [ROLES.ADMIN] });

    // Initialize SPA Router
    initRouter();
  } catch (err) {
    console.error('Error starting App Huerta:', err);
    appContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <h3>Error al iniciar la aplicación</h3>
        <p>Por favor, revisá tu conexión de internet o la configuración del servidor.</p>
        <button class="btn btn-primary ripple" onclick="window.location.reload()">Reintentar</button>
      </div>
    `;
  }
}

startApp();
