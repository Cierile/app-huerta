// App Huerta - Register Page
import { auth } from '../lib/auth.js';
import { navigate } from '../router.js';
import { showToast } from '../components/toast.js';
import { validators } from '../utils/validators.js';

export async function renderRegister(container) {
  container.innerHTML = `
    <div class="auth-layout">
      <div class="auth-card" style="max-width: 520px;">
        <div class="auth-logo">
          <div class="auth-logo-icon">🌿</div>
          <h1>Crear cuenta</h1>
          <p>Registrate para empezar</p>
        </div>
        <form id="register-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Nombre <span class="required">*</span></label>
              <input type="text" class="form-input" id="reg-nombre" placeholder="Tu nombre" required />
              <div class="form-error" id="err-nombre" style="display:none"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Apellido <span class="required">*</span></label>
              <input type="text" class="form-input" id="reg-apellido" placeholder="Tu apellido" required />
              <div class="form-error" id="err-apellido" style="display:none"></div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Dirección</label>
            <input type="text" class="form-input" id="reg-direccion" placeholder="Tu dirección" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Teléfono</label>
              <input type="tel" class="form-input" id="reg-telefono" placeholder="+54 11 1234-5678" />
              <div class="form-error" id="err-telefono" style="display:none"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Correo electrónico <span class="required">*</span></label>
              <input type="email" class="form-input" id="reg-email" placeholder="tu@email.com" required />
              <div class="form-error" id="err-email" style="display:none"></div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Nombre de usuario <span class="required">*</span></label>
            <input type="text" class="form-input" id="reg-usuario" placeholder="Elegí un nombre de usuario" required />
            <div class="form-error" id="err-usuario" style="display:none"></div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Contraseña <span class="required">*</span></label>
              <input type="password" class="form-input" id="reg-password" placeholder="Mín. 6 caracteres" required autocomplete="new-password" />
              <div class="form-error" id="err-password" style="display:none"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Confirmar contraseña <span class="required">*</span></label>
              <input type="password" class="form-input" id="reg-password2" placeholder="Repetí tu contraseña" required autocomplete="new-password" />
              <div class="form-error" id="err-password2" style="display:none"></div>
            </div>
          </div>
          <div id="register-error" style="display:none; margin-bottom: var(--space-md);">
            <div class="form-error" style="font-size: var(--font-size-sm);">
              <span id="register-error-text"></span>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-lg btn-block ripple" id="register-submit">
            Crear mi cuenta
          </button>
        </form>
        <div class="auth-footer">
          ¿Ya tenés cuenta? <a href="#/login">Iniciá sesión</a>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#register-form');
  const submitBtn = container.querySelector('#register-submit');
  const errorDiv = container.querySelector('#register-error');
  const errorText = container.querySelector('#register-error-text');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    errorDiv.style.display = 'none';

    const data = {
      nombre: container.querySelector('#reg-nombre').value.trim(),
      apellido: container.querySelector('#reg-apellido').value.trim(),
      direccion: container.querySelector('#reg-direccion').value.trim(),
      telefono: container.querySelector('#reg-telefono').value.trim(),
      email: container.querySelector('#reg-email').value.trim(),
      usuario: container.querySelector('#reg-usuario').value.trim(),
      password: container.querySelector('#reg-password').value,
      password2: container.querySelector('#reg-password2').value
    };

    // Validate
    const { errors, isValid } = validators.validate(data, {
      nombre: [v => validators.required(v, 'Nombre')],
      apellido: [v => validators.required(v, 'Apellido')],
      email: [v => validators.required(v, 'Email'), v => validators.email(v)],
      usuario: [v => validators.required(v, 'Usuario'), v => validators.minLength(v, 3, 'Usuario')],
      telefono: [v => validators.phone(v)],
      password: [v => validators.required(v, 'Contraseña'), v => validators.minLength(v, 6, 'Contraseña')],
      password2: [v => validators.required(v, 'Confirmar contraseña'), v => validators.match(v, data.password, 'Las contraseñas no coinciden')]
    });

    if (!isValid) {
      showErrors(errors);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Creando cuenta...';

    try {
      await auth.register(data);
      showToast('¡Cuenta creada exitosamente!', 'success');
      navigate('/dashboard');
    } catch (err) {
      errorText.textContent = err.message;
      errorDiv.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Crear mi cuenta';
    }
  });

  function showErrors(errors) {
    for (const [field, msg] of Object.entries(errors)) {
      const el = container.querySelector(`#err-${field}`);
      const input = container.querySelector(`#reg-${field}`);
      if (el) {
        el.textContent = msg;
        el.style.display = 'block';
      }
      if (input) input.classList.add('error');
    }
  }

  function clearErrors() {
    container.querySelectorAll('.form-error').forEach(el => {
      el.style.display = 'none';
      el.textContent = '';
    });
    container.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));
  }
}
