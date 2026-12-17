import { renderSectionShell } from '../SectionShell.js';

/**
 * Render the individual Tree Details & History profile panel.
 */
export function renderTreeDetailsView(container, meta) {
  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Tree Profile',
    body: `
      <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Individual tree selector, profile summary, and chronological maintenance history will be built here.
      </div>
    `,
  });
}
