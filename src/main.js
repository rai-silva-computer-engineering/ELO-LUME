import './styles/main.css';
import './styles/lumi-animations.css';

import { store } from './core/store.js';
import { startRouter } from './core/router.js';
import { initSidebar } from './components/sidebar.js';
import { initHeader } from './components/header.js';
import { initAuthModal } from './components/authModal.js';
import * as auth from './services/auth.js';
import * as db from './services/db.js';

import { mount as mountUniverso } from './worlds/universo.js';
import { mount as mountLumeAI } from './worlds/lumeai.js';
import { mount as mountEditorial } from './worlds/mundo1.js';
import { mount as mountTecnologia } from './worlds/mundo2.js';
import { mount as mountEducacao } from './worlds/mundo3.js';
import { mount as mountSocial } from './worlds/mundo4.js';
import { mount as mountVideos } from './worlds/mundo5.js';
import { mount as mountJogos } from './worlds/jogos.js';
import { mount as mountSobre } from './worlds/sobre.js';
import { mount as mountPerfil } from './worlds/perfil.js';
import { mount as mountAdmin } from './worlds/admin.js';

const routes = {
  '/': { path: '/', breadcrumb: 'Universo › Dashboard', mount: mountUniverso },
  '/lumeai': { path: '/lumeai', breadcrumb: 'LumeAI', mount: mountLumeAI },
  '/editorial': { path: '/editorial', breadcrumb: 'Universo › Editorial › Biblioteca Viva', mount: mountEditorial },
  '/tecnologia': { path: '/tecnologia', breadcrumb: 'Mundo Tecnologia', mount: mountTecnologia },
  '/educacao': { path: '/educacao', breadcrumb: 'Mundo Educação', mount: mountEducacao },
  '/social': { path: '/social', breadcrumb: 'Mundo Social', mount: mountSocial },
  '/videos': { path: '/videos', breadcrumb: 'Mundo Vídeos', mount: mountVideos },
  '/jogos': { path: '/jogos', breadcrumb: 'Mundo Jogos', mount: mountJogos },
  '/sobre': { path: '/sobre', breadcrumb: 'Universo › Sobre a EloLume', mount: mountSobre },
  '/perfil': { path: '/perfil', breadcrumb: 'Meu Perfil', mount: mountPerfil },
  '/admin': { path: '/admin', breadcrumb: 'Administração › Painel de Revisão', mount: mountAdmin },
};

async function syncUserSession(session) {
  if (!session?.user) {
    store.setState({ user: null, profile: null });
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

startRouter({
  routes,
  stage: document.getElementById('world-stage'),
  services: { auth, db },
});

auth.getSession().then(syncUserSession).catch(console.error);
auth.onAuthStateChange(syncUserSession);
