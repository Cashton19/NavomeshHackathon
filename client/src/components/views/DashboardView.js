import { fetchDashboardMetrics } from '../../api/dashboardApi.js';
import { renderSectionShell } from '../SectionShell.js';

const HERO_IMG_SRC = `${import.meta.env.BASE_URL}images/plantation-hero.svg`;

/**
 * Render the interactive Dashboard view and fetch live metrics from backend GET routes.
 */
export function renderDashboardView(container, meta) {
  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Live Plantation Overview',
    body: `
      <div class="space-y-6">
        <!-- Sync Status Bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-xs">
          <div class="flex items-center gap-2.5 text-sm">
            <span id="sync-dot" class="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse"></span>
            <span id="sync-status-text" class="font-medium text-slate-700">Fetching data from backend...</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="hidden sm:inline text-xs text-slate-400 font-mono">GET /api/trees &bull; GET /api/maintenance</span>
            <button
              type="button"
              id="refresh-dashboard-btn"
              class="group inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 border border-emerald-200 hover:bg-emerald-600 hover:text-white transition-all duration-200 cursor-pointer"
            >
              <svg id="refresh-icon" class="w-3.5 h-3.5 transition-transform duration-500 group-hover:rotate-180" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
              </svg>
              <span>Sync Now</span>
            </button>
          </div>
        </div>

        <!-- 4 Core KPI Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- 1. Total Trees Planted -->
          <article class="tree-card group relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/70 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-400">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-emerald-700">Total Trees Planted</p>
                <p id="stat-total-trees" class="mt-2 text-3xl font-extrabold text-slate-900 tabular-nums">--</p>
                <p class="mt-1 text-xs text-slate-500">All registered saplings &amp; trees</p>
              </div>
              <div class="h-14 w-14 rounded-2xl bg-emerald-100/90 flex items-center justify-center p-2 shrink-0 transition-transform duration-300 group-hover:scale-105">
                <svg class="tree-sway-svg w-10 h-10" viewBox="0 0 48 48" fill="none">
                  <rect x="21" y="31" width="6" height="12" rx="2" fill="#78350F"/>
                  <path d="M24 6L12 22H18L10 33H38L30 22H36L24 6Z" fill="#059669"/>
                  <path d="M24 6L16 18H32L24 6Z" fill="#34D399"/>
                </svg>
              </div>
            </div>
          </article>

          <!-- 2. Alive Trees -->
          <article class="alive-card group relative overflow-hidden rounded-2xl border border-teal-200/80 bg-gradient-to-br from-white to-teal-50/70 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-teal-400">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-teal-700">Alive Trees</p>
                <div class="mt-2 flex items-baseline gap-2">
                  <p id="stat-alive-trees" class="text-3xl font-extrabold text-teal-900 tabular-nums">--</p>
                  <span id="stat-survival-badge" class="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-800">--% survival</span>
                </div>
                <p class="mt-1 text-xs text-slate-500">Healthy &amp; actively growing</p>
              </div>
              <div class="h-14 w-14 rounded-2xl bg-teal-100/90 flex items-center justify-center p-2 shrink-0 transition-transform duration-300 group-hover:scale-105">
                <svg class="leaf-flutter-svg w-10 h-10" viewBox="0 0 48 48" fill="none">
                  <circle cx="35" cy="12" r="5" fill="#FBBF24" class="transition-transform duration-300 group-hover:scale-125"/>
                  <path d="M24 41V22" stroke="#0F766E" stroke-width="3.5" stroke-linecap="round"/>
                  <path d="M24 27C15 27 10 20 10 13C18 13 24 18 24 27Z" fill="#14B8A6"/>
                  <path d="M24 23C33 23 38 16 38 9C30 9 24 14 24 23Z" fill="#2DD4BF"/>
                </svg>
              </div>
            </div>
          </article>

          <!-- 3. Dead Trees -->
          <article class="dead-card group relative overflow-hidden rounded-2xl border border-rose-200/80 bg-gradient-to-br from-white to-rose-50/60 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-rose-400">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-rose-700">Dead Trees</p>
                <p id="stat-dead-trees" class="mt-2 text-3xl font-extrabold text-rose-900 tabular-nums">--</p>
                <p class="mt-1 text-xs text-slate-500">Flagged for replacement</p>
              </div>
              <div class="h-14 w-14 rounded-2xl bg-rose-100/90 flex items-center justify-center p-2 shrink-0 transition-transform duration-300 group-hover:scale-105">
                <svg class="wilt-nudge-svg w-10 h-10" viewBox="0 0 48 48" fill="none">
                  <path d="M24 41V18" stroke="#881337" stroke-width="3.5" stroke-linecap="round"/>
                  <path d="M24 25L15 17" stroke="#9F1239" stroke-width="3" stroke-linecap="round"/>
                  <path d="M24 21L33 14" stroke="#9F1239" stroke-width="3" stroke-linecap="round"/>
                  <path d="M13 33C15 30 18 30 19 33" stroke="#FB7185" stroke-width="2.5" stroke-linecap="round"/>
                  <circle cx="34" cy="34" r="3" fill="#FDA4AF"/>
                </svg>
              </div>
            </div>
          </article>

          <!-- 4. Maintenance Activities Completed (Interactive Watering Kettle) -->
          <article
            id="kettle-card"
            title="Hover or tap to water!"
            class="kettle-card group relative overflow-hidden rounded-2xl border border-sky-200/90 bg-gradient-to-br from-white to-sky-50/80 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-sky-400 cursor-pointer select-none"
          >
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-sky-700">Maintenance Completed</p>
                <p id="stat-maintenance-completed" class="mt-2 text-3xl font-extrabold text-sky-950 tabular-nums">--</p>
                <p class="mt-1 text-xs text-slate-500">Hover or tap kettle to water</p>
              </div>
              <div class="h-16 w-20 rounded-2xl bg-sky-100/90 flex items-center justify-center p-1.5 shrink-0">
                <svg class="w-16 h-14 overflow-visible" viewBox="0 0 72 56" fill="none">
                  <!-- Watering Kettle -->
                  <g class="kettle-body transition-transform duration-300 ease-out origin-[46px_20px]">
                    <!-- Handle -->
                    <path d="M48 13C56 10 61 18 55 26" stroke="#0284C7" stroke-width="3" stroke-linecap="round"/>
                    <!-- Spout -->
                    <path d="M32 22L20 15L22 19L32 26Z" fill="#0EA5E9"/>
                    <!-- Kettle Tank -->
                    <rect x="31" y="15" width="20" height="16" rx="5" fill="#0284C7"/>
                    <rect x="35" y="12" width="12" height="4" rx="2" fill="#38BDF8"/>
                  </g>

                  <!-- Animated Water Droplets -->
                  <path class="water-drop-1 opacity-0" d="M20 20C20 20 17 24 17 26C17 27.6 18.3 29 20 29C21.7 29 23 27.6 23 26C23 24 20 20 20 20Z" fill="#38BDF8"/>
                  <path class="water-drop-2 opacity-0" d="M15 24C15 24 12.5 27.5 12.5 29C12.5 30.4 13.6 31.5 15 31.5C16.4 31.5 17.5 30.4 17.5 29C17.5 27.5 15 24 15 24Z" fill="#0EA5E9"/>
                  <path class="water-drop-3 opacity-0" d="M24 25C24 25 22 28 22 29.5C22 30.6 22.9 31.5 24 31.5C25.1 31.5 26 30.6 26 29.5C26 28 24 25 24 25Z" fill="#7DD3FC"/>

                  <!-- Soil ripple & Sprout -->
                  <ellipse class="soil-ripple opacity-0" cx="15" cy="49" rx="9" ry="2.5" stroke="#38BDF8" stroke-width="1.5"/>
                  <ellipse cx="15" cy="49" rx="10" ry="3" fill="#92400E" fill-opacity="0.25"/>
                  <g class="sprout-grow transition-transform duration-300 ease-out origin-[15px_49px]">
                    <path d="M15 49V39" stroke="#059669" stroke-width="2.5" stroke-linecap="round"/>
                    <path d="M15 42C10 42 7 38 7 34C11 34 15 37 15 42Z" fill="#10B981"/>
                    <path d="M15 40C20 40 23 36 23 32C19 32 15 35 15 40Z" fill="#34D399"/>
                  </g>
                </svg>
              </div>
            </div>
          </article>
        </div>

        <!-- Visual Plantation Showcase + Survival Health Bar -->
        <div class="grid grid-cols-1 lg:grid-cols-5 gap-5 items-stretch">
          <div class="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between gap-5">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-base font-bold text-slate-900">Plantation Survival Health</h3>
                <span id="health-ratio-label" class="text-sm font-semibold text-emerald-700">--% Alive</span>
              </div>
              <p class="text-xs text-slate-500">Live ratio of surviving trees vs. trees needing replacement.</p>
              <div class="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-rose-100">
                <div
                  id="health-progress-bar"
                  class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 ease-out"
                  style="width: 0%"
                ></div>
              </div>
              <div class="flex justify-between text-xs text-slate-500 pt-1">
                <span id="legend-alive">Alive: --</span>
                <span id="legend-dead">Dead: --</span>
              </div>
            </div>

            <div class="rounded-xl bg-emerald-50/80 border border-emerald-100 p-4 text-xs text-emerald-900 flex items-center gap-3">
              <svg class="w-5 h-5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <span>Tip: Hover over any metric card (or tap the kettle card on phones) to preview interactive care animations.</span>
            </div>
          </div>

          <div class="lg:col-span-2 group rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs flex flex-col items-center justify-center overflow-hidden transition-all duration-300 hover:shadow-md">
            <img
              src="${HERO_IMG_SRC}"
              alt="Open-source botanical illustration of planted trees and saplings"
              class="w-full max-w-[280px] h-auto rounded-xl transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <p class="mt-2 text-xs font-medium text-emerald-800">Active Plantation Canopy</p>
          </div>
        </div>
      </div>
    `,
  });

  bindDashboardInteractions(container);
  loadDashboardData(container);
}

function bindDashboardInteractions(container) {
  const kettleCard = container.querySelector('#kettle-card');
  const refreshBtn = container.querySelector('#refresh-dashboard-btn');

  if (kettleCard) {
    kettleCard.addEventListener('click', () => {
      kettleCard.classList.toggle('is-watering');
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      loadDashboardData(container);
    });
  }
}

async function loadDashboardData(container) {
  const dot = container.querySelector('#sync-dot');
  const statusText = container.querySelector('#sync-status-text');
  const refreshIcon = container.querySelector('#refresh-icon');

  if (!dot || !statusText) return;

  dot.className = 'h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse';
  statusText.textContent = 'Syncing with backend...';
  refreshIcon?.classList.add('animate-spin');

  try {
    const metrics = await fetchDashboardMetrics();
    applyDashboardMetrics(container, metrics);

    dot.className = metrics.partialError
      ? 'h-2.5 w-2.5 rounded-full bg-amber-500'
      : 'h-2.5 w-2.5 rounded-full bg-emerald-500';
    statusText.textContent = metrics.partialError
      ? 'Partially synced (one endpoint not ready yet)'
      : `Synced from backend at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } catch (error) {
    applyDashboardMetrics(container, {
      totalTrees: 0,
      aliveTrees: 0,
      deadTrees: 0,
      maintenanceCompleted: 0,
    });
    dot.className = 'h-2.5 w-2.5 rounded-full bg-rose-500';
    statusText.textContent = `Backend unavailable (${error.message})`;
  } finally {
    refreshIcon?.classList.remove('animate-spin');
  }
}

function applyDashboardMetrics(container, { totalTrees, aliveTrees, deadTrees, maintenanceCompleted }) {
  const totalEl = container.querySelector('#stat-total-trees');
  const aliveEl = container.querySelector('#stat-alive-trees');
  const deadEl = container.querySelector('#stat-dead-trees');
  const maintEl = container.querySelector('#stat-maintenance-completed');
  const badgeEl = container.querySelector('#stat-survival-badge');
  const ratioLabel = container.querySelector('#health-ratio-label');
  const progressBar = container.querySelector('#health-progress-bar');
  const legendAlive = container.querySelector('#legend-alive');
  const legendDead = container.querySelector('#legend-dead');

  if (!totalEl) return;

  const survivalPct = totalTrees > 0 ? Math.round((aliveTrees / totalTrees) * 100) : 0;

  totalEl.textContent = String(totalTrees);
  aliveEl.textContent = String(aliveTrees);
  deadEl.textContent = String(deadTrees);
  maintEl.textContent = String(maintenanceCompleted);
  badgeEl.textContent = `${survivalPct}% survival`;
  ratioLabel.textContent = `${survivalPct}% Alive`;
  progressBar.style.width = `${survivalPct}%`;
  legendAlive.textContent = `Alive: ${aliveTrees}`;
  legendDead.textContent = `Dead: ${deadTrees}`;
}
