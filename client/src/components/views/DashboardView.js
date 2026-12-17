import { renderSectionShell } from '../SectionShell.js';

/**
 * Render the Dashboard overview panel.
 */
export function renderDashboardView(container, meta) {
  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Overview',
    body: `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p class="text-xs font-medium text-slate-500 uppercase">Total Trees</p>
          <p class="mt-2 text-2xl font-bold text-slate-900">--</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p class="text-xs font-medium text-slate-500 uppercase">Maintenance Logs</p>
          <p class="mt-2 text-2xl font-bold text-slate-900">--</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p class="text-xs font-medium text-slate-500 uppercase">Active Zones</p>
          <p class="mt-2 text-2xl font-bold text-slate-900">--</p>
        </div>
      </div>
      <div class="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Dashboard charts and recent activity feed will be placed here.
      </div>
    `,
  });
}
