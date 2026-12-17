import { renderSectionShell } from '../SectionShell.js';

/**
 * Render the Register a Tree panel.
 */
export function renderRegisterTreeView(container, meta) {
  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Plantation Entry',
    body: `
      <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Tree registration form (species, planted date, location, caretaker, notes) will be built here.
      </div>
    `,
  });
}
