// App Huerta - Auth Module
import { supabase } from './supabase.js';
import { store } from './store.js';
import { ROLES } from '../config.js';

export const auth = {
  /** Initialize auth - check for existing session */
  async init() {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await this.loadProfile(session.user.id);
    }

    // Listen for auth changes
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        await this.loadProfile(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        store.set('user', null);
        store.set('profile', null);
      }
    });
  },

  /** Load user profile from usuarios table */
  async loadProfile(userId) {
    const { data, error } = await supabase
      .from('usuarios')
      .select('*, roles(nombre)')
      .eq('id', userId)
      .single();

    if (data && !error) {
      store.set('user', (await supabase.auth.getUser()).data.user);
      store.set('profile', data);
    }
    return data;
  },

  /** Login with email/username and password */
  async login(emailOrUser, password) {
    // Try email login directly
    let email = emailOrUser;
    if (!emailOrUser.includes('@')) {
      // Lookup email by username - use a function or direct query
      const { data } = await supabase
        .from('usuarios')
        .select('email')
        .eq('usuario', emailOrUser)
        .single();
      if (data) {
        email = data.email;
      } else {
        throw new Error('Usuario no encontrado');
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(this._translateError(error.message));

    // Check if user is active
    const profile = await this.loadProfile(data.user.id);
    if (profile && !profile.activo) {
      await supabase.auth.signOut();
      throw new Error('Tu cuenta está desactivada. Contactá al administrador.');
    }

    return data;
  },

  /** Register new user */
  async register({ nombre, apellido, direccion, telefono, email, usuario, password }) {
    // Check username availability
    const { data: existing } = await supabase
      .from('usuarios')
      .select('id')
      .eq('usuario', usuario)
      .single();
    if (existing) throw new Error('El nombre de usuario ya está en uso');

    // Register with Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nombre, apellido }
      }
    });
    if (error) throw new Error(this._translateError(error.message));

    // Create profile in usuarios table
    const { error: profileError } = await supabase.from('usuarios').insert({
      id: data.user.id,
      nombre,
      apellido,
      usuario,
      email,
      telefono,
      direccion,
      rol_id: ROLES.CLIENTE, // Default: Cliente
      activo: true
    });
    if (profileError) throw new Error('Error al crear el perfil: ' + profileError.message);

    await this.loadProfile(data.user.id);
    return data;
  },

  /** Logout */
  async logout() {
    await supabase.auth.signOut();
    store.set('user', null);
    store.set('profile', null);
  },

  /** Reset password */
  async resetPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/#/reset-password`
    });
    if (error) throw new Error(this._translateError(error.message));
  },

  /** Update password */
  async updatePassword(newPassword) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(this._translateError(error.message));
  },

  /** Check if user has required role */
  hasRole(...roles) {
    const profile = store.get('profile');
    return profile ? roles.includes(profile.rol_id) : false;
  },

  /** Check if current user is admin */
  isAdmin() {
    return this.hasRole(ROLES.ADMIN);
  },

  /** Check if current user is employee */
  isEmpleado() {
    return this.hasRole(ROLES.EMPLEADO);
  },

  /** Check if current user is client */
  isCliente() {
    return this.hasRole(ROLES.CLIENTE);
  },

  /** Get current user ID */
  getUserId() {
    return store.get('user')?.id;
  },

  /** Translate common Supabase errors to Spanish */
  _translateError(msg) {
    const translations = {
      'Invalid login credentials': 'Credenciales incorrectas',
      'Email not confirmed': 'Debés confirmar tu correo electrónico',
      'User already registered': 'El correo electrónico ya está registrado',
      'Password should be at least 6 characters': 'La contraseña debe tener al menos 6 caracteres',
      'Unable to validate email address: invalid format': 'Formato de correo electrónico inválido',
      'Email rate limit exceeded': 'Demasiados intentos. Esperá un momento.',
      'For security purposes, you can only request this after': 'Por seguridad, esperá antes de intentar nuevamente'
    };
    for (const [en, es] of Object.entries(translations)) {
      if (msg.includes(en)) return es;
    }
    return msg;
  }
};
