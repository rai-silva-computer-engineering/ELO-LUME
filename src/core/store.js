const initialState = {
  user: null,
  profile: {
    full_name: 'Visitante',
    role: 'Estudante',
    level: 1,
    xp_total: 0,
    streak_days: 0,
  },
  currentRoute: '/',
  breadcrumb: 'Universo › Início',
  unreadNotifications: 0,
  lumiOpen: false,
};

let state = { ...initialState };
const listeners = new Set();

export const store = {
  getState() {
    return state;
  },

  setState(partial) {
    state = { ...state, ...partial };
    listeners.forEach((fn) => fn(state));
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
