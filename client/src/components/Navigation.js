import { NAV_ITEMS } from './navItems.js';
import { isAuthBypassedForTab } from '../config/devFlags.js';
import { getSessionUser, isAuthenticated, redirectToLogin } from '../utils/authSession.js';

const ACTIVE_BTN_CLASSES = ['bg-emerald-600', 'text-white', 'shadow-sm'];
const INACTIVE_BTN_CLASSES = ['text-emerald-900', 'hover:bg-emerald-100/80'];

const LOCK_ICON_SVG = `<svg class="w-3.5 h-3.5 shrink-0 opacity-70" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path stroke-linecap="round" stroke-linejoin="round" d="M8 11V7a4 4 0 118 0v4"/></svg>`;

/**
 * Mount responsive navigation:
 * - Mobile (< md): sticky top navbar with smooth slide/fade drawer transition.
 * - Desktop (md+): 30% sticky sidebar.
 */
export function mountNavigation(container, initialActiveId, { onSelect, onLogout }) {
  let activeId = initialActiveId;
  let isMenuOpen = false;

  const navButtons = NAV_ITEMS.map((item) => {
    const devBypassed = isAuthBypassedForTab(item.id);
    const badgeMarkup = devBypassed
      ? `<span class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">DEV</span>`
      : item.requiresAuth
        ? `<span data-lock-for="${item.id}" title="Login required">${LOCK_ICON_SVG}</span>`
        : '';

    return `
      <button
        type="button"
        data-nav-id="${item.id}"
        aria-current="false"
        class="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-left font-medium transition-all duration-200 ease-out cursor-pointer"
      >
        <span class="flex items-center gap-3 min-w-0">
          ${item.icon}
          <span class="truncate">${item.label}</span>
        </span>
        ${badgeMarkup}
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <div class="md:h-full flex flex-col justify-between p-4 md:p-6">
      <div class="md:space-y-8">
        <!-- Mobile top navbar bar -->
        <div class="flex md:hidden items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
              TP
            </div>
            <div class="min-w-0">
              <h1 class="text-base font-bold text-emerald-950 leading-tight truncate">Tree Tracker</h1>
              <p id="mobile-active-label" class="text-xs text-emerald-700 truncate"></p>
            </div>
          </div>

          <button
            type="button"
            id="mobile-menu-toggle"
            aria-expanded="false"
            aria-controls="nav-drawer"
            aria-label="Toggle navigation menu"
            class="p-2 rounded-xl border border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100/70 transition-colors duration-200 cursor-pointer shrink-0"
          >
            <svg id="mobile-menu-icon" class="w-5 h-5 transition-transform duration-300 ease-out" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        </div>

        <!-- Desktop sidebar header -->
        <div class="hidden md:flex items-center gap-3 px-2">
          <div class="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
            TP
          </div>
          <div>
            <h1 class="text-lg font-bold text-emerald-950 leading-tight">Tree Tracker</h1>
            <p class="text-xs text-emerald-700">Plantation &amp; Care Log</p>
          </div>
        </div>

        <!-- Smoothly collapsible nav drawer on mobile; always visible on desktop -->
        <div
          id="nav-drawer"
          class="grid grid-rows-[0fr] opacity-0 md:grid-rows-[1fr] md:opacity-100 transition-[grid-template-rows,opacity,margin] duration-300 ease-in-out md:mt-0"
        >
          <div class="overflow-hidden">
            <nav aria-label="Main sections" class="space-y-1.5 pt-2 md:pt-0">
              ${navButtons}
            </nav>

            <!-- Mobile session status inside drawer -->
            <div id="mobile-auth-footer" class="md:hidden mt-3 pt-3 border-t border-emerald-200/80 flex items-center justify-between gap-2 px-1"></div>
          </div>
        </div>
      </div>

      <!-- Desktop session footer -->
      <div id="desktop-auth-footer" class="hidden md:block mt-8 pt-4 border-t border-emerald-200 px-2"></div>
    </div>
  `;

  const toggleBtn = container.querySelector('#mobile-menu-toggle');
  const menuIcon = container.querySelector('#mobile-menu-icon');
  const drawer = container.querySelector('#nav-drawer');
  const mobileActiveLabel = container.querySelector('#mobile-active-label');
  const buttons = Array.from(container.querySelectorAll('[data-nav-id]'));
  const lockBadges = Array.from(container.querySelectorAll('[data-lock-for]'));
  const mobileAuthFooter = container.querySelector('#mobile-auth-footer');
  const desktopAuthFooter = container.querySelector('#desktop-auth-footer');

  function syncMenuState() {
    toggleBtn.setAttribute('aria-expanded', String(isMenuOpen));
    drawer.classList.toggle('grid-rows-[1fr]', isMenuOpen);
    drawer.classList.toggle('opacity-100', isMenuOpen);
    drawer.classList.toggle('mt-3', isMenuOpen);
    drawer.classList.toggle('grid-rows-[0fr]', !isMenuOpen);
    drawer.classList.toggle('opacity-0', !isMenuOpen);
    menuIcon.classList.toggle('rotate-90', isMenuOpen);
  }

  function syncActiveButton() {
    const activeItem = NAV_ITEMS.find((item) => item.id === activeId) || NAV_ITEMS[0];
    mobileActiveLabel.textContent = activeItem.label;

    buttons.forEach((btn) => {
      const isCurrent = btn.dataset.navId === activeId;
      btn.setAttribute('aria-current', isCurrent ? 'page' : 'false');
      ACTIVE_BTN_CLASSES.forEach((cls) => btn.classList.toggle(cls, isCurrent));
      INACTIVE_BTN_CLASSES.forEach((cls) => btn.classList.toggle(cls, !isCurrent));
    });
  }

  function syncAuthUI() {
    const signedIn = isAuthenticated();
    const user = getSessionUser();

    lockBadges.forEach((badge) => {
      badge.classList.toggle('hidden', signedIn);
    });

    const footerMarkup = signedIn
      ? `
        <div class="flex items-center justify-between gap-2 w-full">
          <div class="min-w-0">
            <p class="text-xs font-semibold text-emerald-950 truncate">${user?.name || 'Signed In'}</p>
            <p class="text-[11px] text-emerald-700 truncate">${user?.email || 'Active session'}</p>
          </div>
          <button
            type="button"
            data-auth-action="logout"
            class="shrink-0 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      `
      : `
        <div class="flex items-center justify-between gap-2 w-full">
          <span class="text-xs text-emerald-800">Guest mode (Dashboard)</span>
          <button
            type="button"
            data-auth-action="login"
            class="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            Sign In
          </button>
        </div>
      `;

    mobileAuthFooter.innerHTML = footerMarkup;
    desktopAuthFooter.innerHTML = footerMarkup;

    container.querySelectorAll('[data-auth-action]').forEach((actionBtn) => {
      actionBtn.addEventListener('click', () => {
        if (actionBtn.dataset.authAction === 'login') {
          redirectToLogin('register-tree');
        } else {
          onLogout();
        }
      });
    });
  }

  toggleBtn.addEventListener('click', () => {
    isMenuOpen = !isMenuOpen;
    syncMenuState();
  });

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextId = btn.dataset.navId;
      if (isMenuOpen) {
        isMenuOpen = false;
        syncMenuState();
      }
      if (!nextId) return;

      const selected = onSelect(nextId);
      if (selected) {
        activeId = nextId;
        syncActiveButton();
      }
    });
  });

  syncMenuState();
  syncActiveButton();
  syncAuthUI();

  return {
    refreshAuth: syncAuthUI,
    setActive(nextId) {
      activeId = nextId;
      syncActiveButton();
    },
  };
}
