import { NAV_ITEMS } from './navItems.js';

const ACTIVE_BTN_CLASSES = ['bg-emerald-600', 'text-white', 'shadow-sm'];
const INACTIVE_BTN_CLASSES = ['text-emerald-900', 'hover:bg-emerald-100/80'];

/**
 * Mount responsive navigation:
 * - Mobile (< md): sticky top navbar with smooth slide/fade drawer transition.
 * - Desktop (md+): 30% sticky sidebar.
 */
export function mountNavigation(container, initialActiveId, onSelect) {
  let activeId = initialActiveId;
  let isMenuOpen = false;

  const navButtons = NAV_ITEMS.map(
    (item) => `
      <button
        type="button"
        data-nav-id="${item.id}"
        aria-current="false"
        class="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left font-medium transition-all duration-200 ease-out cursor-pointer"
      >
        ${item.icon}
        <span class="truncate">${item.label}</span>
      </button>
    `
  ).join('');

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
          </div>
        </div>
      </div>

      <div class="hidden md:block mt-8 pt-4 border-t border-emerald-200 px-2 text-xs text-emerald-700">
        Select a section to switch views
      </div>
    </div>
  `;

  const toggleBtn = container.querySelector('#mobile-menu-toggle');
  const menuIcon = container.querySelector('#mobile-menu-icon');
  const drawer = container.querySelector('#nav-drawer');
  const mobileActiveLabel = container.querySelector('#mobile-active-label');
  const buttons = Array.from(container.querySelectorAll('[data-nav-id]'));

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
      if (nextId && nextId !== activeId) {
        activeId = nextId;
        syncActiveButton();
        onSelect(nextId);
      }
    });
  });

  syncMenuState();
  syncActiveButton();
}
