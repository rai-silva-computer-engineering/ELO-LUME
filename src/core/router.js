import { store } from './store.js';

let activeUnmount = null;
let activePath = null;
let mountToken = 0;
let routeTable = {};
let stageElement = null;
let serviceContainer = null;

function parseTarget(rawPath) {
  const safeRaw = String(rawPath || '/');
  try {
    const url = new URL(safeRaw, window.location.origin);
    const pathOnly = url.pathname || '/';
    const search = url.search || '';
    const params = Object.fromEntries(url.searchParams.entries());
    return { pathOnly, search, fullUrl: `${pathOnly}${search}`, params };
  } catch {
    const [pathOnly, queryPart] = safeRaw.split('?');
    const search = queryPart ? `?${queryPart}` : '';
    const params = Object.fromEntries(new URLSearchParams(search).entries());
    return { pathOnly: pathOnly || '/', search, fullUrl: `${pathOnly || '/'}${search}`, params };
  }
}

function resolveRoute(pathname) {
  const { pathOnly } = parseTarget(pathname);
  return routeTable[pathOnly] || routeTable['/'];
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
  const parsed = parseTarget(pathname);
  const target = resolveRoute(parsed.pathOnly);
  if (!target || !stageElement) return;

  const isExactRoute = Boolean(routeTable[parsed.pathOnly]);
  const targetFullUrl = isExactRoute ? `${target.path}${parsed.search}` : target.path;

  // Se já estamos no mesmo mundo sem nova query e não foi forçado, deixa o próprio mundo lidar com sub-etapas internas
  if (!force && !push && activePath === target.path && !parsed.search) {
    return;
  }

  runUnmount();
  activePath = target.path;

  const currentFullUrl = `${window.location.pathname}${window.location.search}`;
  if (push && currentFullUrl !== targetFullUrl) {
    window.history.pushState({}, '', targetFullUrl);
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
    params: parsed.params,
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
      navigate(`${window.location.pathname}${window.location.search}`, { push: false, force: true });
    }
  });

  navigate(`${window.location.pathname}${window.location.search}`, { push: false, force: true });
}
