import { store } from './store.js';

let activeUnmount = null;
let routeTable = {};
let stageElement = null;
let serviceContainer = null;

function resolveRoute(pathname) {
  return routeTable[pathname] || routeTable['/'];
}

export function navigate(pathname, { push = true } = {}) {
  const target = resolveRoute(pathname);
  if (!target || !stageElement) return;

  if (typeof activeUnmount === 'function') {
    activeUnmount();
    activeUnmount = null;
  }

  if (push && window.location.pathname !== target.path) {
    window.history.pushState({}, '', target.path);
  }

  stageElement.innerHTML = '';
  store.setState({
    currentRoute: target.path,
    breadcrumb: target.breadcrumb,
  });

  activeUnmount = target.mount(stageElement, {
    store,
    services: serviceContainer,
    params: {},
  });
}

export function startRouter({ routes, stage, services }) {
  routeTable = routes;
  stageElement = stage;
  serviceContainer = services;

  window.addEventListener('popstate', () => {
    navigate(window.location.pathname, { push: false });
  });

  navigate(window.location.pathname, { push: false });
}
