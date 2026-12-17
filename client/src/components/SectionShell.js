/**
 * Shared header and layout shell for each 70% main content view.
 */
export function renderSectionShell({ title, subtitle, badge, body }) {
  return `
    <section class="max-w-5xl mx-auto space-y-6">
      <header class="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
        <div class="space-y-1">
          <span class="inline-block text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
            ${badge}
          </span>
          <h2 class="text-2xl font-bold text-slate-900 pt-1">${title}</h2>
          <p class="text-sm text-slate-600">${subtitle}</p>
        </div>
      </header>
      <div>
        ${body}
      </div>
    </section>
  `;
}
