// App Huerta - User Profile Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { showToast } from '../components/toast.js';
import { auth } from '../lib/auth.js';

export async function renderProfile(container) {
  const profile = store.get('profile');
  if (!profile) return;

  const content = document.createElement('div');
  content.className = 'profile-page';

  renderAppShell(container, {
    title: 'Mi Perfil',
    content: content
  });

  content.innerHTML = `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-lg);">
      <div class="card">
        <div class="card-header">
          <h3>Datos Personales</h3>
        </div>
        <div class="card-body">
          <form id="profile-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Nombre <span class="required">*</span></label>
                <input type="text" class="form-input" id="prof-nombre" value="${profile.nombre}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Apellido <span class="required">*</span></label>
                <input type="text" class="form-input" id="prof-apellido" value="${profile.apellido}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Dirección</label>
              <input type="text" class="form-input" id="prof-direccion" value="${profile.direccion || ''}" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Teléfono</label>
                <input type="tel" class="form-input" id="prof-telefono" value="${profile.telefono || ''}" />
              </div>
              <div class="form-group">
                <label class="form-label">Correo electrónico</label>
                <input type="email" class="form-input" id="prof-email" value="${profile.email}" disabled />
                <span class="form-hint">El correo no se puede cambiar directamente</span>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Nombre de Usuario</label>
              <input type="text" class="form-input" id="prof-usuario" value="${profile.usuario}" disabled />
            </div>
            <button type="submit" class="btn btn-primary ripple" id="btn-save-profile">Guardar Cambios</button>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Cambiar Contraseña</h3>
        </div>
        <div class="card-body">
          <form id="password-form">
            <div class="form-group">
              <label class="form-label">Nueva Contraseña <span class="required">*</span></label>
              <input type="password" class="form-input" id="prof-pass" required minlength="6" />
            </div>
            <div class="form-group">
              <label class="form-label">Confirmar Nueva Contraseña <span class="required">*</span></label>
              <input type="password" class="form-input" id="prof-pass-confirm" required minlength="6" />
            </div>
            <div id="password-error" class="form-error" style="display:none; margin-bottom: var(--space-md);"></div>
            <button type="submit" class="btn btn-primary ripple" id="btn-save-password">Cambiar Contraseña</button>
          </form>
        </div>
      </div>
    </div>
  `;

  content.querySelector('#profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = content.querySelector('#prof-nombre').value.trim();
    const apellido = content.querySelector('#prof-apellido').value.trim();
    const direccion = content.querySelector('#prof-direccion').value.trim();
    const telefono = content.querySelector('#prof-telefono').value.trim();

    if (!nombre || !apellido) {
      showToast('Nombre y Apellido son obligatorios', 'warning');
      return;
    }

    const saveBtn = content.querySelector('#btn-save-profile');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Guardando...';

    try {
      const { error } = await supabase
        .from('usuarios')
        .update({ nombre, apellido, direccion, telefono })
        .eq('id', profile.id);

      if (error) throw error;

      // Update state
      await auth.loadProfile(profile.id);
      showToast('Perfil actualizado correctamente', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Guardar Cambios';
    }
  });

  content.querySelector('#password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errDiv = content.querySelector('#password-error');
    errDiv.style.display = 'none';

    const pass = content.querySelector('#prof-pass').value;
    const confirm = content.querySelector('#prof-pass-confirm').value;

    if (pass !== confirm) {
      errDiv.textContent = 'Las contraseñas no coinciden';
      errDiv.style.display = 'block';
      return;
    }

    const saveBtn = content.querySelector('#btn-save-password');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Cambiando...';

    try {
      const { error } = await supabase.auth.updateUser({ password: pass });
      if (error) throw error;
      showToast('Contraseña cambiada exitosamente', 'success');
      content.querySelector('#password-form').reset();
    } catch (err) {
      errDiv.textContent = err.message;
      errDiv.style.display = 'block';
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Cambiar Contraseña';
    }
  });
}
