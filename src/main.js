
import './styles/main.css';
import './styles/lumi-animations.css';

import { store } from './core/store.js';
import { startRouter } from './core/router.js';
import { initSidebar } from './components/sidebar.js';
import { initHeader } from './components/header.js';
import { initLumiWidget } from './components/lumiWidget.js';
import { initAuthModal } from './components/authModal.js';
import * as auth from './services/auth.js';
import * as db from './services/db.js';

import { mount as mountUniverso } from './worlds/universo.js';
import { mount as mountEditorial } from './worlds/mundo1.js';
import { mount as mountTecnologia } from './worlds/mundo2.js';
import { mount as mountEducacao } from './worlds/mundo3.js';
import { mount as mountSocial } from './worlds/mundo4.js';
import { mount as mountVideos } from './worlds/mundo5.js';

const routes = {
  '/': { path: '/', breadcrumb: 'Universo › Início', mount: mountUniverso },
  '/editorial': { path: '/editorial', breadcrumb: 'Universo › Editorial', mount: mountEditorial },
  '/tecnologia': { path: '/tecnologia', breadcrumb: 'Universo › Tecnologia', mount: mountTecnologia },
  '/educacao': { path: '/educacao', breadcrumb: 'Universo › Educação', mount: mountEducacao },
  '/social': { path: '/social', breadcrumb: 'Universo › Social', mount: mountSocial },
  '/videos': { path: '/videos', breadcrumb: 'Universo › Vídeos', mount: mountVideos },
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

initAuthModal();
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
