import './index.css';
import { NAV_ITEMS } from './components/navItems.js';
import { mountNavigation } from './components/Navigation.js';
import { renderDashboardView } from './components/views/DashboardView.js';
import { renderRegisterTreeView } from './components/views/RegisterTreeView.js';
import { renderMaintenanceView } from './components/views/MaintenanceView.js';
import { renderLocationView } from './components/views/LocationView.js';
import { renderTreeDetailsView } from './components/views/TreeDetailsView.js';

const VIEW_RENDERERS = {
  dashboard: renderDashboardView,
  'register-tree': renderRegisterTreeView,
  'maintenance-tracking': renderMaintenanceView,
  'location-tracking': renderLocationView,
  'tree-details': renderTreeDetailsView,
};

let activeViewId = 'dashboard';

function initLayout() {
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
  mountNavigation(navEl, activeViewId, (nextId) => {
    activeViewId = nextId;
    renderView();
  });

  renderView();
}

function renderView() {
  const mainEl = document.querySelector('#main-content');
  const activeMeta = NAV_ITEMS.find((item) => item.id === activeViewId) || NAV_ITEMS[0];
  const renderSection = VIEW_RENDERERS[activeMeta.id];

  renderSection(mainEl, activeMeta);

  const section = mainEl.firstElementChild;
  if (section) {
    section.classList.add('view-enter');
  }
}

initLayout();
