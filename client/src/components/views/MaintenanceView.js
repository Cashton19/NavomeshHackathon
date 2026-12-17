import { renderSectionShell } from '../SectionShell.js';

/**
 * Render the Maintenance Tracking panel.
 */
export function renderMaintenanceView(container, meta) {
  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Care Logs',
    body: `
      <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Maintenance activity form and log list (watering, pruning, fertilizing, health check) will be built here.
      </div>
    `,
  });
}
