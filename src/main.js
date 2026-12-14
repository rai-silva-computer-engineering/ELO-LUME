import './styles/main.css';
import './styles/lumi-animations.css';

import { store } from './core/store.js';
import { startRouter } from './core/router.js';
import { initSidebar } from './components/sidebar.js';
import { initHeader } from './components/header.js';
import { initLumiWidget } from './components/lumiWidget.js';
import * as auth from './services/auth.js';
import * as db from './services/db.js';

import { mount as mountUniverso } from './worlds/universo.js';
import { mount as mountMundo1 } from './worlds/mundo1.js';
import { mount as mountMundo2 } from './worlds/mundo2.js';
import { mount as mountMundo3 } from './worlds/mundo3.js';
import { mount as mountMundo4 } from './worlds/mundo4.js';
import { mount as mountMundo5 } from './worlds/mundo5.js';

const routes = {
  '/': { path: '/', breadcrumb: 'Universo › Início', mount: mountUniverso },
  '/mundo-1': { path: '/mundo-1', breadcrumb: 'Universo › Mundo 1', mount: mountMundo1 },
  '/mundo-2': { path: '/mundo-2', breadcrumb: 'Universo › Mundo 2', mount: mountMundo2 },
  '/mundo-3': { path: '/mundo-3', breadcrumb: 'Universo › Mundo 3', mount: mountMundo3 },
  '/mundo-4': { path: '/mundo-4', breadcrumb: 'Universo › Mundo 4', mount: mountMundo4 },
  '/mundo-5': { path: '/mundo-5', breadcrumb: 'Universo › Mundo 5', mount: mountMundo5 },
};

async function syncUserSession(session) {
  if (!session?.user) {
    store.setState({ user: null });
    return;
  }

  store.setState({ user: session.user });
  try {
    const [profile, unreadNotifications] = await Promise.all([
      db.fetchMyProfile(session.user.id),
      db.fetchUnreadNotificationsCount(session.user.id),
    ]);
    if (profile) {
      store.setState({ profile, unreadNotifications });
    }
  } catch (err) {
    console.error('Falha ao carregar perfil:', err);
  }
}

initSidebar(document.getElementById('app-sidebar'), store);
initHeader(document.getElementById('app-header'), store);
initLumiWidget(document.getElementById('lumi-widget-root'), store);

startRouter({
  routes,
  stage: document.getElementById('world-stage'),
  services: { auth, db },
});

auth.getSession().then(syncUserSession).catch(console.error);
auth.onAuthStateChange(syncUserSession);
