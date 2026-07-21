// App Huerta - Users Management Page
import { renderAppShell } from '../components/app-shell.js';
import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { ROLES, ROLE_NAMES } from '../config.js';
import { renderDataTable } from '../components/data-table.js';
import { showModal, showConfirm } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { validators } from '../utils/validators.js';

export async function renderUsers(container) {
  const content = document.createElement('div');
  content.className = 'users-page';

  renderAppShell(container, {
    title: 'Gestión de Usuarios',
    content: content
  });

  content.innerHTML = `
    <div class="page-header">
      <h2>Usuarios Registrados</h2>
      <button class="btn btn-primary ripple" id="btn-new-user">➕ Crear Usuario</button>
    </div>
    <div id="users-table-container">
      <div class="spinner-overlay"><div class="spinner-lg"></div></div>
    </div>
  `;

  let users = [];
  let table = null;

  async function loadUsers() {
    const { data, error } = await supabase
      .from('usuarios')
      .select('*, roles(nombre)')
      .order('nombre');

    if (error) {
      showToast('Error al cargar usuarios: ' + error.message, 'error');
      return;
    }

    users = data;
    if (table) {
      table.refresh(users);
    } else {
      renderTable();
    }
  }

  function renderTable() {
    const container = content.querySelector('#users-table-container');
    table = renderDataTable(container, {
      columns: [
        { key: 'nombre', label: 'Nombre', sortable: true, render: (val, row) => `${row.nombre} ${row.apellido}` },
        { key: 'usuario', label: 'Usuario', sortable: true },
        { key: 'email', label: 'Email', sortable: true },
        { key: 'telefono', label: 'Teléfono' },
        {
          key: 'rol_id',
          label: 'Rol',
          sortable: true,
          render: (val, row) => `<span class="badge badge-info">${row.roles?.nombre || ROLE_NAMES[val]}</span>`
        },
        {
          key: 'activo',
          label: 'Estado',
          sortable: true,
          render: (val) => val 
            ? '<span class="badge badge-activo">Activo</span>' 
            : '<span class="badge badge-inactivo">Inactivo</span>'
        },
        {
          key: 'id',
          label: 'Acciones',
          sortable: false,
          render: (val, row) => `
            <div class="table-actions">
              <button class="btn btn-secondary btn-sm edit-user-btn" data-id="${row.id}">✏️</button>
              <button class="btn ${row.activo ? 'btn-danger' : 'btn-primary'} btn-sm toggle-active-btn" data-id="${row.id}" data-active="${row.activo}">
                ${row.activo ? '🚫' : '✓'}
              </button>
            </div>
          `
        }
      ],
      data: users,
      searchPlaceholder: 'Buscar usuarios...'
    });

    // Event delegation for actions
    container.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.edit-user-btn');
      const toggleBtn = e.target.closest('.toggle-active-btn');

      if (editBtn) {
        const id = editBtn.dataset.id;
        const user = users.find(u => u.id === id);
        if (user) openUserModal(user);
      }

      if (toggleBtn) {
        const id = toggleBtn.dataset.id;
        const currentActive = toggleBtn.dataset.active === 'true';
        const user = users.find(u => u.id === id);
        if (!user) return;

        const confirmText = currentActive ? 'Inactivar' : 'Activar';
        const ok = await showConfirm({
          title: `${confirmText} usuario`,
          message: `¿Estás seguro de que querés ${confirmText.toLowerCase()} a ${user.nombre} ${user.apellido}?`,
          danger: currentActive
        });

        if (ok) {
          const { error } = await supabase
            .from('usuarios')
            .update({ activo: !currentActive })
            .eq('id', id);

          if (error) {
            showToast('Error: ' + error.message, 'error');
          } else {
            showToast(`Usuario ${confirmText.toLowerCase()}do correctamente`, 'success');
            loadUsers();
          }
        }
      }
    });
  }

  function openUserModal(user = null) {
    const isEdit = !!user;
    const modalTitle = isEdit ? 'Editar Usuario' : 'Crear Nuevo Usuario';
    
    const formHtml = `
      <form id="user-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nombre <span class="required">*</span></label>
            <input type="text" class="form-input" id="modal-user-nombre" value="${user?.nombre || ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Apellido <span class="required">*</span></label>
            <input type="text" class="form-input" id="modal-user-apellido" value="${user?.apellido || ''}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Dirección</label>
          <input type="text" class="form-input" id="modal-user-direccion" value="${user?.direccion || ''}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Teléfono</label>
            <input type="tel" class="form-input" id="modal-user-telefono" value="${user?.telefono || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Correo electrónico <span class="required">*</span></label>
            <input type="email" class="form-input" id="modal-user-email" value="${user?.email || ''}" required ${isEdit ? 'disabled' : ''} />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nombre de usuario <span class="required">*</span></label>
            <input type="text" class="form-input" id="modal-user-usuario" value="${user?.usuario || ''}" required ${isEdit ? 'disabled' : ''} />
          </div>
          <div class="form-group">
            <label class="form-label">Rol <span class="required">*</span></label>
            <select class="form-select" id="modal-user-rol" required>
              <option value="${ROLES.CLIENTE}" ${user?.rol_id === ROLES.CLIENTE ? 'selected' : ''}>Cliente</option>
              <option value="${ROLES.EMPLEADO}" ${user?.rol_id === ROLES.EMPLEADO ? 'selected' : ''}>Empleado</option>
              <option value="${ROLES.ADMIN}" ${user?.rol_id === ROLES.ADMIN ? 'selected' : ''}>Administrador</option>
            </select>
          </div>
        </div>
        ${!isEdit ? `
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Contraseña <span class="required">*</span></label>
              <input type="password" class="form-input" id="modal-user-password" required autocomplete="new-password" />
            </div>
            <div class="form-group">
              <label class="form-label">Confirmar Contraseña <span class="required">*</span></label>
              <input type="password" class="form-input" id="modal-user-password-confirm" required autocomplete="new-password" />
            </div>
          </div>
        ` : `
          <div style="margin-top: var(--space-md); border-top: 1px solid var(--border-subtle); padding-top: var(--space-md);">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-reset-pass">Restablecer contraseña por email</button>
          </div>
        `}
        <div id="modal-user-error" class="form-error" style="display:none; margin-top: var(--space-md);"></div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" data-action="close">Cancelar</button>
      <button class="btn btn-primary" id="modal-user-submit">${isEdit ? 'Guardar Cambios' : 'Crear Usuario'}</button>
    `;

    const { close, element } = showModal({
      title: modalTitle,
      content: formHtml,
      footer: footerHtml,
      size: 'md'
    });

    element.querySelector('[data-action="close"]').addEventListener('click', close);
    
    if (isEdit) {
      element.querySelector('#btn-reset-pass').addEventListener('click', async () => {
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
            redirectTo: `${window.location.origin}/#/reset-password`
          });
          if (error) throw error;
          showToast('Enlace para restablecer contraseña enviado al email del usuario', 'success');
        } catch (err) {
          showToast('Error: ' + err.message, 'error');
        }
      });
    }

    element.querySelector('#modal-user-submit').addEventListener('click', async () => {
      const errorDiv = element.querySelector('#modal-user-error');
      errorDiv.style.display = 'none';

      const nombre = element.querySelector('#modal-user-nombre').value.trim();
      const apellido = element.querySelector('#modal-user-apellido').value.trim();
      const direccion = element.querySelector('#modal-user-direccion').value.trim();
      const telefono = element.querySelector('#modal-user-telefono').value.trim();
      const rol_id = parseInt(element.querySelector('#modal-user-rol').value);

      if (!nombre || !apellido) {
        errorDiv.textContent = 'Nombre y Apellido son obligatorios';
        errorDiv.style.display = 'block';
        return;
      }

      const submitBtn = element.querySelector('#modal-user-submit');
      submitBtn.disabled = true;

      try {
        if (isEdit) {
          // Update profile details
          const { error } = await supabase
            .from('usuarios')
            .update({ nombre, apellido, direccion, telefono, rol_id })
            .eq('id', user.id);

          if (error) throw error;
          showToast('Usuario actualizado correctamente', 'success');
          close();
          loadUsers();
        } else {
          // Create new user (using signUp)
          const email = element.querySelector('#modal-user-email').value.trim();
          const usuario = element.querySelector('#modal-user-usuario').value.trim();
          const password = element.querySelector('#modal-user-password').value;
          const confirmPassword = element.querySelector('#modal-user-password-confirm').value;

          if (password !== confirmPassword) {
            throw new Error('Las contraseñas no coinciden');
          }

          // Check username uniqueness first
          const { data: uExists } = await supabase.from('usuarios').select('id').eq('usuario', usuario).single();
          if (uExists) throw new Error('El nombre de usuario ya está registrado');

          const { data: signUpData, error: authErr } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { nombre, apellido } }
          });
          if (authErr) throw authErr;

          // Inserts in public.usuarios are usually handled by triggers or manual inserts
          const { error: profileErr } = await supabase.from('usuarios').insert({
            id: signUpData.user.id,
            nombre,
            apellido,
            usuario,
            email,
            telefono,
            direccion,
            rol_id,
            activo: true
          });
          if (profileErr) throw profileErr;

          showToast('Usuario creado correctamente', 'success');
          close();
          loadUsers();
        }
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
      }
    });
  }

  content.querySelector('#btn-new-user').addEventListener('click', () => openUserModal());

  loadUsers();
}
