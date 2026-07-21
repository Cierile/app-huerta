// App Huerta - Login Page
import { auth } from '../lib/auth.js';
import { navigate } from '../router.js';
import { showToast } from '../components/toast.js';

export async function renderLogin(container) {
  container.innerHTML = `
    <div class="auth-layout">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">🌿</div>
          <h1>App Huerta</h1>
          <p>Iniciá sesión para continuar</p>
        </div>
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">Usuario o correo electrónico <span class="required">*</span></label>
            <input type="text" class="form-input" id="login-user" placeholder="tu@email.com o usuario" required autocomplete="username" />
          </div>
          <div class="form-group">
            <label class="form-label">Contraseña <span class="required">*</span></label>
            <input type="password" class="form-input" id="login-password" placeholder="Tu contraseña" required autocomplete="current-password" />
          </div>
          <div id="login-error" style="display:none; margin-bottom: var(--space-md);">
            <div class="form-error" style="font-size: var(--font-size-sm);">
              <span id="login-error-text"></span>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-lg btn-block ripple" id="login-submit">
            Iniciar sesión
          </button>
        </form>
        <div style="text-align: center; margin-top: var(--space-lg);">
          <a href="#/reset-password" style="font-size: var(--font-size-sm);">
            ¿Olvidaste tu contraseña? Hacé clic aquí
          </a>
        </div>
        <div class="auth-footer">
          ¿No tenés cuenta? <a href="#/registro">Registrate</a>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#login-form');
  const submitBtn = container.querySelector('#login-submit');
  const errorDiv = container.querySelector('#login-error');
  const errorText = container.querySelector('#login-error-text');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorDiv.style.display = 'none';

    const user = container.querySelector('#login-user').value.trim();
    const password = container.querySelector('#login-password').value;

    if (!user || !password) {
      errorText.textContent = 'Completá todos los campos';
      errorDiv.style.display = 'block';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Iniciando sesión...';

    try {
      await auth.login(user, password);
      showToast('¡Bienvenido!', 'success');
      navigate('/dashboard');
    } catch (err) {
      errorText.textContent = err.message;
      errorDiv.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Iniciar sesión';
    }
  });
}
