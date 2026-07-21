// App Huerta - Landing Page
import { navigate } from '../router.js';

export async function renderLanding(container) {
  container.innerHTML = `
    <div class="auth-layout">
      <div class="auth-card" style="max-width: 480px;">
        <div class="auth-logo">
          <div class="auth-logo-icon">🌿</div>
          <h1>App Huerta</h1>
          <p>Gestión integral de tu huerta</p>
        </div>
        <p style="text-align: center; color: var(--text-secondary); margin-bottom: var(--space-xl); line-height: 1.6; font-size: var(--font-size-md);">
          Administrá tus productos, pedidos, liquidaciones y mucho más desde cualquier dispositivo.
        </p>
        <div class="landing-buttons">
          <button class="btn btn-primary btn-xl btn-block ripple" id="btn-login">
            Iniciar sesión
          </button>
          <button class="btn btn-secondary btn-xl btn-block ripple" id="btn-register">
            Registrarme
          </button>
        </div>
        <div class="auth-footer" style="margin-top: var(--space-2xl);">
          <p style="font-size: var(--font-size-xs); color: var(--text-muted);">
            🌱 Fresco. Natural. Digital.
          </p>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-login').addEventListener('click', () => navigate('/login'));
  container.querySelector('#btn-register').addEventListener('click', () => navigate('/registro'));
}
