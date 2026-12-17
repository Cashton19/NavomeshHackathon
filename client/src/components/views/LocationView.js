import { renderSectionShell } from '../SectionShell.js';

/**
 * Render the Location Tracking panel.
 */
export function renderLocationView(container, meta) {
  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Geo & Zones',
    body: `
      <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Location map / coordinates tracker and zone filter view will be built here.
      </div>
    `,
  });
}
