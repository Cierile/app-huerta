// App Huerta - SPA Router (hash-based)
import { store } from './lib/store.js';
import { auth } from './lib/auth.js';
import { ROLES } from './config.js';

const routes = new Map();
let currentCleanup = null;
let currentRoute = null;

/** Register a route */
export function route(path, handler, options = {}) {
  routes.set(path, { handler, ...options });
}

/** Navigate to a route */
export function navigate(path) {
  window.location.hash = path;
}

/** Get current route params */
export function getParams() {
  return currentRoute?.params || {};
}

/** Get query params */
export function getQuery() {
  const hash = window.location.hash.slice(1);
  const queryIndex = hash.indexOf('?');
  if (queryIndex === -1) return {};
  const params = new URLSearchParams(hash.slice(queryIndex));
  return Object.fromEntries(params);
}

/** Initialize router */
export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('load', handleRoute);
  handleRoute();
}

async function handleRoute() {
  const hash = window.location.hash.slice(1) || '/';
  const path = hash.split('?')[0];

  // Try to match route
  let matchedRoute = null;
  let params = {};

  for (const [pattern, config] of routes) {
    const match = matchPath(pattern, path);
    if (match) {
      matchedRoute = { pattern, ...config };
      params = match.params;
      break;
    }
  }

  if (!matchedRoute) {
    navigate('/');
    return;
  }

  // Auth guard
  const profile = store.get('profile');
  const isPublic = matchedRoute.public === true;

  if (!isPublic && !profile) {
    navigate('/');
    return;
  }

  // Role guard
  if (matchedRoute.roles && profile) {
    if (!matchedRoute.roles.includes(profile.rol_id)) {
      navigate('/dashboard');
      return;
    }
  }

  // Redirect authenticated users from public pages
  if (isPublic && profile && ['/', '/login', '/registro'].includes(path)) {
    navigate('/dashboard');
    return;
  }

  // Cleanup previous page
  if (currentCleanup) {
    currentCleanup();
    currentCleanup = null;
  }

  currentRoute = { path, params };

  // Render page with transition
  const container = document.getElementById('app');
  container.classList.add('page-exit');

  await new Promise(r => setTimeout(r, 100));
  container.classList.remove('page-exit');

  const cleanup = await matchedRoute.handler(container, params);
  if (typeof cleanup === 'function') {
    currentCleanup = cleanup;
  }

  container.classList.add('page-enter');
  setTimeout(() => container.classList.remove('page-enter'), 300);
}

function matchPath(pattern, path) {
  const patternParts = pattern.split('/');
  const pathParts = path.split('/');

  if (patternParts.length !== pathParts.length) return null;

  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = pathParts[i];
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }

  return { params };
}

export { ROLES };
