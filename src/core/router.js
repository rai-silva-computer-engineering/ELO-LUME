import { store } from './store.js';

let activeUnmount = null;
let activePath = null;
let mountToken = 0;
let routeTable = {};
let stageElement = null;
let serviceContainer = null;

function resolveRoute(pathname) {
  return routeTable[pathname] || routeTable['/'];
}

function resetScroll() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  if (stageElement) {
    stageElement.scrollTop = 0;
    if (stageElement.parentElement) {
      stageElement.parentElement.scrollTop = 0;
    }
  }
}

function runUnmount() {
  if (typeof activeUnmount === 'function') {
    try {
      activeUnmount();
    } catch (err) {
      console.error('Erro ao desmontar mundo:', err);
    }
  }
  activeUnmount = null;
}

export function navigate(pathname, { push = true, force = false } = {}) {
  const target = resolveRoute(pathname);
  if (!target || !stageElement) return;

  // Se já estamos no mesmo mundo e não foi forçado, deixa o próprio mundo lidar com sub-etapas internas
  if (!force && !push && activePath === target.path) {
    return;
  }

  runUnmount();
  activePath = target.path;

  if (push && window.location.pathname !== target.path) {
    window.history.pushState({}, '', target.path);
  }

  resetScroll();
  stageElement.innerHTML = '';
  store.setState({
    currentRoute: target.path,
    breadcrumb: target.breadcrumb,
  });

  const currentToken = ++mountToken;
  const result = target.mount(stageElement, {
    store,
    services: serviceContainer,
    params: {},
  });

  if (typeof result === 'function') {
    activeUnmount = result;
  } else if (result && typeof result.then === 'function') {
    result
      .then((unmountFn) => {
        if (currentToken !== mountToken) {
          if (typeof unmountFn === 'function') unmountFn();
          return;
        }
        if (typeof unmountFn === 'function') {
          activeUnmount = unmountFn;
        }
      })
      .catch((err) => {
        console.error('Erro ao montar mundo:', err);
      });
  }
}

export function startRouter({ routes, stage, services }) {
  routeTable = routes;
  stageElement = stage;
  serviceContainer = services;

  window.addEventListener('popstate', () => {
    const target = resolveRoute(window.location.pathname);
    if (target && target.path !== activePath) {
      navigate(window.location.pathname, { push: false, force: true });
    }
  });

  navigate(window.location.pathname, { push: false, force: true });
}
