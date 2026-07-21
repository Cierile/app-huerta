// App Huerta - Reset Password Page
import { auth } from '../lib/auth.js';
import { showToast } from '../components/toast.js';

export async function renderResetPassword(container) {
  container.innerHTML = `
    <div class="auth-layout">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">🔑</div>
          <h1>Recuperar contraseña</h1>
          <p>Te enviaremos un enlace para restablecer tu contraseña</p>
        </div>
        <form id="reset-form">
          <div class="form-group">
            <label class="form-label">Correo electrónico <span class="required">*</span></label>
            <input type="email" class="form-input" id="reset-email" placeholder="tu@email.com" required />
          </div>
          <div id="reset-error" style="display:none; margin-bottom: var(--space-md);">
            <div class="form-error"><span id="reset-error-text"></span></div>
          </div>
          <div id="reset-success" style="display:none; margin-bottom: var(--space-md); padding: var(--space-md); background: var(--color-success-bg); border-radius: var(--border-radius-md); color: var(--color-success); font-size: var(--font-size-sm); text-align: center;">
            ✓ Te enviamos un correo con instrucciones para restablecer tu contraseña.
          </div>
          <button type="submit" class="btn btn-primary btn-lg btn-block ripple" id="reset-submit">
            Enviar enlace
          </button>
        </form>
        <div class="auth-footer">
          <a href="#/login">← Volver al login</a>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#reset-form');
  const submitBtn = container.querySelector('#reset-submit');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    container.querySelector('#reset-error').style.display = 'none';
    container.querySelector('#reset-success').style.display = 'none';

    const email = container.querySelector('#reset-email').value.trim();
    if (!email) return;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Enviando...';

    try {
      await auth.resetPassword(email);
      container.querySelector('#reset-success').style.display = 'block';
      showToast('Correo enviado exitosamente', 'success');
    } catch (err) {
      container.querySelector('#reset-error-text').textContent = err.message;
      container.querySelector('#reset-error').style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Enviar enlace';
    }
  });
}
