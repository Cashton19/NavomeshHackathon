import './index.css';
import { NAV_ITEMS } from './components/navItems.js';
import { mountNavigation } from './components/Navigation.js';
import { renderDashboardView } from './components/views/DashboardView.js';
import { renderRegisterTreeView } from './components/views/RegisterTreeView.js';
import { renderMaintenanceView } from './components/views/MaintenanceView.js';
import { renderLocationView } from './components/views/LocationView.js';
import { renderTreeDetailsView } from './components/views/TreeDetailsView.js';
import { fetchCurrentUser, logoutUser } from './api/authApi.js';
import { isAuthBypassedForTab } from './config/devFlags.js';
import {
  clearSession,
  getSessionUser,
  isAuthenticated,
  redirectToLogin,
  saveSession,
  getSessionToken,
} from './utils/authSession.js';

const VIEW_RENDERERS = {
  dashboard: renderDashboardView,
  'register-tree': renderRegisterTreeView,
  'maintenance-tracking': renderMaintenanceView,
  'location-tracking': renderLocationView,
  'tree-details': renderTreeDetailsView,
};

let activeViewId = resolveInitialTab();
let selectedTreeId = null;
let navControl = null;

function resolveInitialTab() {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('tab');
  const match = NAV_ITEMS.find((item) => item.id === requested);
  return match ? match.id : 'dashboard';
}

function canAccessView(viewId) {
  const item = NAV_ITEMS.find((entry) => entry.id === viewId);
  if (!item) return true;
  if (item.requiresAuth && !isAuthBypassedForTab(item.id) && !isAuthenticated()) {
    redirectToLogin(item.id);
    return false;
  }
  return true;
}

function navigateToTab(nextId, { treeId = null } = {}) {
  if (!canAccessView(nextId)) return false;
  selectedTreeId = treeId;
  if (nextId !== activeViewId || treeId) {
    activeViewId = nextId;
    navControl?.setActive(nextId);
    renderView();
  }
  return true;
}

function initLayout() {
  if (!canAccessView(activeViewId)) return;

  const app = document.querySelector('#app');
  app.innerHTML = `
    <div class="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      <aside
        id="navigation"
        class="w-full md:w-[30%] sticky top-0 z-30 md:h-screen bg-emerald-50/95 backdrop-blur-sm border-b md:border-b-0 md:border-r border-emerald-200 shrink-0"
      ></aside>
      <main id="main-content" class="w-full md:w-[70%] p-4 sm:p-6 md:p-10 overflow-y-auto"></main>
    </div>
  `;

  const navEl = document.querySelector('#navigation');
  navControl = mountNavigation(navEl, activeViewId, {
    onSelect(nextId) {
      return navigateToTab(nextId);
    },
    async onLogout() {
      await logoutUser();
      navControl?.refreshAuth();
      const currentMeta = NAV_ITEMS.find((item) => item.id === activeViewId);
      if (currentMeta?.requiresAuth && !isAuthBypassedForTab(currentMeta.id)) {
        activeViewId = 'dashboard';
        navControl?.setActive('dashboard');
        renderView();
      }
    },
  });

  renderView();
  verifyExistingSession();
}

function renderView() {
  const mainEl = document.querySelector('#main-content');
  const activeMeta = NAV_ITEMS.find((item) => item.id === activeViewId) || NAV_ITEMS[0];
  const renderSection = VIEW_RENDERERS[activeMeta.id];

  renderSection(mainEl, activeMeta, {
    user: getSessionUser(),
    selectedTreeId,
    onNavigate: navigateToTab,
  });

  const section = mainEl.firstElementChild;
  if (section) {
    section.classList.add('view-enter');
  }
}

async function verifyExistingSession() {
  if (!isAuthenticated()) return;

  try {
    const user = await fetchCurrentUser();
    const token = getSessionToken();
    if (token && user) {
      saveSession(token, user);
      navControl?.refreshAuth();
    }
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      navControl?.refreshAuth();
      const currentMeta = NAV_ITEMS.find((item) => item.id === activeViewId);
      if (currentMeta?.requiresAuth) {
        redirectToLogin(activeViewId);
      }
    }
  }
}

initLayout();
