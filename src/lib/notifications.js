// App Huerta - Notifications Module
import { supabase } from './supabase.js';
import { store } from './store.js';

export const notifications = {
  /** Load unread notifications */
  async loadUnread() {
    const profile = store.get('profile');
    if (!profile) return;

    const { data } = await supabase
      .from('notificaciones')
      .select('*')
      .eq('usuario_id', profile.id)
      .eq('leida', false)
      .order('created_at', { ascending: false })
      .limit(20);

    store.set('notifications', data || []);
    store.set('unreadCount', data?.length || 0);
  },

  /** Load all notifications */
  async loadAll() {
    const profile = store.get('profile');
    if (!profile) return [];

    const { data } = await supabase
      .from('notificaciones')
      .select('*')
      .eq('usuario_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(50);

    return data || [];
  },

  /** Mark notification as read */
  async markAsRead(id) {
    await supabase
      .from('notificaciones')
      .update({ leida: true })
      .eq('id', id);

    store.update('notifications', n => n.filter(x => x.id !== id));
    store.update('unreadCount', c => Math.max(0, c - 1));
  },

  /** Mark all as read */
  async markAllAsRead() {
    const profile = store.get('profile');
    if (!profile) return;

    await supabase
      .from('notificaciones')
      .update({ leida: true })
      .eq('usuario_id', profile.id)
      .eq('leida', false);

    store.set('notifications', []);
    store.set('unreadCount', 0);
  },

  /** Subscribe to real-time notifications */
  subscribe() {
    const profile = store.get('profile');
    if (!profile) return;

    return supabase
      .channel('notifications')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notificaciones',
        filter: `usuario_id=eq.${profile.id}`
      }, (payload) => {
        store.update('notifications', n => [payload.new, ...n]);
        store.update('unreadCount', c => c + 1);

        // Show browser notification if permitted
        if (Notification.permission === 'granted') {
          new Notification(payload.new.titulo, {
            body: payload.new.mensaje,
            icon: '/icons/icon-192.png'
          });
        }
      })
      .subscribe();
  },

  /** Request browser notification permission */
  async requestPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  }
};
