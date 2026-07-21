// App Huerta - Reactive Store (simple state management)

const state = {
  user: null,
  profile: null,
  notifications: [],
  unreadCount: 0,
  sidebarOpen: false,
  loading: false
};

const listeners = new Map();

export const store = {
  get(key) {
    return state[key];
  },

  set(key, value) {
    state[key] = value;
    this._notify(key, value);
  },

  update(key, updater) {
    state[key] = updater(state[key]);
    this._notify(key, state[key]);
  },

  subscribe(key, callback) {
    if (!listeners.has(key)) {
      listeners.set(key, new Set());
    }
    listeners.get(key).add(callback);
    // Return unsubscribe function
    return () => listeners.get(key)?.delete(callback);
  },

  _notify(key, value) {
    const subs = listeners.get(key);
    if (subs) {
      subs.forEach(cb => cb(value));
    }
  },

  getState() {
    return { ...state };
  }
};
