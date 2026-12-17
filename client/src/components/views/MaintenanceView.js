import {
  createMaintenanceLog,
  fetchMyMaintenance,
  startMaintenanceStripeBooking,
} from '../../api/maintenanceApi.js';
import { fetchMyTrees } from '../../api/treesApi.js';
import { isAuthBypassedForTab } from '../../config/devFlags.js';
import {
  formatUsd,
  getMaintenanceTypeMeta,
  MAINTENANCE_TYPES,
} from '../../config/maintenanceTypes.js';
import { isAuthenticated } from '../../utils/authSession.js';
import { escapeHtml, getTodayDateString } from '../../utils/formatters.js';
import { renderSectionShell } from '../SectionShell.js';

/**
 * Render the Maintenance Tracking view:
 * - Log completed care or book non-cancellable scheduled maintenance via Stripe
 * - Display maintenance logs & scheduled bookings grouped per user tree
 */
export function renderMaintenanceView(container, meta) {
  const showDevBanner = isAuthBypassedForTab('maintenance-tracking') && !isAuthenticated();
  const paymentStatus = new URLSearchParams(window.location.search).get('payment');
  const today = getTodayDateString();

  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Care Logs & Bookings',
    body: `
      <div class="space-y-6">
        ${
          showDevBanner
            ? `
          <div class="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-bold uppercase tracking-wide text-amber-800">DEV FLAG ACTIVE:</span>
              <span>Auth gate temporarily bypassed for Maintenance Tracking during development.</span>
            </div>
            <span class="font-mono text-[11px] bg-amber-100 px-2 py-0.5 rounded-md">client/src/config/devFlags.js</span>
          </div>
        `
            : ''
        }

        ${
          paymentStatus === 'success' || paymentStatus === 'scheduled'
            ? `
          <div class="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between gap-2">
            <span><strong>Payment Confirmed:</strong> Your maintenance booking has been scheduled (final, no cancellations).</span>
          </div>
        `
            : ''
        }

        <!-- Log Care / Book Scheduled Maintenance Card -->
        <section id="maintenance-action-panel" class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-slate-900">Record or Book Maintenance</h3>
              <p class="text-xs text-slate-500">Log care you performed or schedule paid professional service via Stripe.</p>
            </div>
            <div class="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button type="button" id="mode-log-btn" class="rounded-lg px-3 py-1.5 transition-all cursor-pointer">
                Log Care
              </button>
              <button type="button" id="mode-book-btn" class="rounded-lg px-3 py-1.5 transition-all cursor-pointer">
                Book via Stripe
              </button>
            </div>
          </div>

          <div id="maint-alert" class="hidden rounded-xl border px-4 py-3 text-sm"></div>

          <form id="maintenance-form" class="space-y-4" novalidate>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label for="maint-tree-select" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Select Tree <span class="text-rose-500">*</span>
                </label>
                <select
                  id="maint-tree-select"
                  required
                  class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  <option value="">Loading your trees...</option>
                </select>
              </div>

              <div class="space-y-1.5">
                <label for="maint-date" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <span id="maint-date-label">Maintenance Date</span> <span class="text-rose-500">*</span>
                </label>
                <input
                  id="maint-date"
                  type="date"
                  required
                  value="${today}"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
            </div>

            <!-- Single-select Activity Type for Log Mode -->
            <div id="log-activity-section" class="space-y-1.5">
              <label for="maint-activity-select" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Maintenance Type <span class="text-rose-500">*</span>
              </label>
              <select
                id="maint-activity-select"
                class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              >
                ${MAINTENANCE_TYPES.map((t) => `<option value="${t.id}">${t.label}</option>`).join('')}
              </select>
            </div>

            <!-- Multi-select Services for Stripe Booking Mode -->
            <div id="book-services-section" class="hidden space-y-3">
              <label class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Select Services to Schedule <span class="text-rose-500">*</span>
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${MAINTENANCE_TYPES.map(
                  (t) => `
                  <label class="flex items-start gap-3 rounded-2xl border border-slate-200 p-3.5 hover:border-indigo-300 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      name="bookingServices"
                      value="${t.id}"
                      data-price-cents="${t.priceCents}"
                      class="mt-1 rounded border-slate-300 text-indigo-600"
                    />
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-sm font-semibold text-slate-900">${t.label}</span>
                        <span class="text-xs font-bold text-indigo-700">${formatUsd(t.priceCents)}</span>
                      </div>
                      <p class="text-xs text-slate-500 mt-0.5">${t.description}</p>
                    </div>
                  </label>
                `
                ).join('')}
              </div>

              <div class="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                <span><strong>Scheduled Payment Policy:</strong> Bookings go through Stripe and are final (no cancellations).</span>
                <span id="booking-total-label" class="font-bold text-sm text-indigo-900">Total: $0.00</span>
              </div>
            </div>

            <div class="space-y-1.5">
              <label for="maint-notes" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Maintenance Notes
              </label>
              <textarea
                id="maint-notes"
                rows="2"
                placeholder="Observations, amount of water/fertilizer used, pest signs, or instructions..."
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              ></textarea>
            </div>

            <div class="flex justify-end">
              <button
                type="submit"
                id="maint-submit-btn"
                class="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                Save Maintenance Log
              </button>
            </div>
          </form>
        </section>

        <!-- Per-Tree Maintenance History & Scheduled Bookings -->
        <section class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-bold text-slate-900">Maintenance by Tree</h3>
              <p class="text-xs text-slate-500">Watering, fertilization, pruning, and pest control records for each of your trees.</p>
            </div>
            <span id="maint-source-badge" class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Loading...</span>
          </div>
          <div id="per-tree-maintenance-list" class="space-y-4"></div>
        </section>
      </div>
    `,
  });

  bindMaintenanceController(container, today);
}

function bindMaintenanceController(container, today) {
  const modeLogBtn = container.querySelector('#mode-log-btn');
  const modeBookBtn = container.querySelector('#mode-book-btn');
  const logSection = container.querySelector('#log-activity-section');
  const bookSection = container.querySelector('#book-services-section');
  const dateLabel = container.querySelector('#maint-date-label');
  const dateInput = container.querySelector('#maint-date');
  const treeSelect = container.querySelector('#maint-tree-select');
  const activitySelect = container.querySelector('#maint-activity-select');
  const notesInput = container.querySelector('#maint-notes');
  const submitBtn = container.querySelector('#maint-submit-btn');
  const totalLabel = container.querySelector('#booking-total-label');
  const alertBox = container.querySelector('#maint-alert');
  const form = container.querySelector('#maintenance-form');
  const actionPanel = container.querySelector('#maintenance-action-panel');

  let mode = 'log'; // 'log' | 'book'
  let cachedTrees = [];

  function showAlert(message, tone = 'error') {
    const classes =
      tone === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : 'border-rose-200 bg-rose-50 text-rose-900';
    alertBox.className = `rounded-xl border px-4 py-3 text-sm ${classes}`;
    alertBox.textContent = message;
  }

  function clearAlert() {
    alertBox.className = 'hidden';
    alertBox.textContent = '';
  }

  function updateBookingTotal() {
    const checked = Array.from(container.querySelectorAll('input[name="bookingServices"]:checked'));
    const totalCents = checked.reduce((sum, el) => sum + Number(el.dataset.priceCents || 0), 0);
    totalLabel.textContent = `Total: ${formatUsd(totalCents)}`;
  }

  function syncMode() {
    const isBooking = mode === 'book';
    modeLogBtn.className = `rounded-lg px-3 py-1.5 transition-all cursor-pointer ${
      !isBooking ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;
    modeBookBtn.className = `rounded-lg px-3 py-1.5 transition-all cursor-pointer ${
      isBooking ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;

    logSection.classList.toggle('hidden', isBooking);
    bookSection.classList.toggle('hidden', !isBooking);
    dateLabel.textContent = isBooking ? 'Scheduled Service Date' : 'Maintenance Date';

    if (isBooking) {
      dateInput.min = today;
      dateInput.removeAttribute('max');
      submitBtn.className =
        'rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-60';
      submitBtn.textContent = 'Proceed to Stripe Payment';
      updateBookingTotal();
    } else {
      dateInput.removeAttribute('min');
      dateInput.max = today;
      submitBtn.className =
        'rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60';
      submitBtn.textContent = 'Save Maintenance Log';
    }
    clearAlert();
  }

  modeLogBtn.addEventListener('click', () => {
    mode = 'log';
    syncMode();
  });

  modeBookBtn.addEventListener('click', () => {
    mode = 'book';
    syncMode();
  });

  container.querySelectorAll('input[name="bookingServices"]').forEach((checkbox) => {
    checkbox.addEventListener('change', updateBookingTotal);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAlert();

    const selectedTreeId = treeSelect.value;
    const selectedTree = cachedTrees.find((t) => (t._id || t.id) === selectedTreeId);
    if (!selectedTree) {
      showAlert('Please select one of your registered trees first.');
      return;
    }

    if (!dateInput.value) {
      showAlert('Please select a date.');
      return;
    }

    if (mode === 'book') {
      const selectedServices = Array.from(
        container.querySelectorAll('input[name="bookingServices"]:checked')
      ).map((el) => el.value);

      if (selectedServices.length === 0) {
        showAlert('Select at least one maintenance service to book.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Redirecting to Stripe...';

      try {
        await startMaintenanceStripeBooking({
          treeId: selectedTreeId,
          treeSpecies: selectedTree.species,
          activityTypes: selectedServices,
          scheduledDate: dateInput.value,
          notes: notesInput.value,
        });
      } catch (error) {
        showAlert(error.message || 'Unable to start Stripe checkout.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Proceed to Stripe Payment';
      }
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      const { savedLocally } = await createMaintenanceLog({
        treeId: selectedTreeId,
        treeSpecies: selectedTree.species,
        activityType: activitySelect.value,
        maintenanceDate: dateInput.value,
        notes: notesInput.value,
      });

      const typeLabel = getMaintenanceTypeMeta(activitySelect.value).label;
      showAlert(
        savedLocally
          ? `Logged "${typeLabel}" for ${selectedTree.species} in local dev preview (backend offline).`
          : `Saved "${typeLabel}" log for ${selectedTree.species}!`,
        'success'
      );

      notesInput.value = '';
      await refreshTreesAndLogs();
    } catch (error) {
      showAlert(error.message || 'Unable to save maintenance record.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Maintenance Log';
    }
  });

  async function refreshTreesAndLogs() {
    const [treesRes, maintRes] = await Promise.all([fetchMyTrees(), fetchMyMaintenance()]);
    cachedTrees = treesRes.trees;

    populateTreeSelect(treeSelect, cachedTrees);
    renderPerTreeCards(container, {
      trees: cachedTrees,
      records: maintRes.records,
      fromLocalPreview: treesRes.fromLocalPreview || maintRes.fromLocalPreview,
      onQuickAction(treeId, targetMode) {
        treeSelect.value = treeId;
        mode = targetMode;
        syncMode();
        actionPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    });
  }

  syncMode();
  refreshTreesAndLogs();
}

function populateTreeSelect(selectEl, trees) {
  const previous = selectEl.value;
  if (trees.length === 0) {
    selectEl.innerHTML = `<option value="">No registered trees found — register a tree first</option>`;
    return;
  }

  selectEl.innerHTML = trees
    .map((tree) => {
      const id = tree._id || tree.id;
      return `<option value="${escapeHtml(id)}">${escapeHtml(tree.species)} — ${escapeHtml(tree.locationName)}</option>`;
    })
    .join('');

  if (previous && trees.some((t) => (t._id || t.id) === previous)) {
    selectEl.value = previous;
  }
}

function renderPerTreeCards(container, { trees, records, fromLocalPreview, onQuickAction }) {
  const listEl = container.querySelector('#per-tree-maintenance-list');
  const sourceBadge = container.querySelector('#maint-source-badge');

  sourceBadge.textContent = fromLocalPreview ? 'Local Dev Preview' : 'Synced with Backend';
  sourceBadge.className = fromLocalPreview
    ? 'rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800'
    : 'rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800';

  if (trees.length === 0) {
    listEl.innerHTML = `
      <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600 space-y-2">
        <p class="font-semibold text-slate-800">You haven't registered any trees yet.</p>
        <p class="text-xs text-slate-500">Go to <strong>Register a Tree</strong> first, then return here to log or book maintenance for each tree.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = trees
    .map((tree) => {
      const treeId = tree._id || tree.id;
      const treeRecords = records.filter((rec) => rec.treeId === treeId);

      const categorySummary = MAINTENANCE_TYPES.map((type) => {
        const count = treeRecords.filter((rec) => rec.activityType === type.id).length;
        return `
          <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${type.badgeClasses}">
            <span>${type.label}:</span>
            <span>${count}</span>
          </span>
        `;
      }).join('');

      const recordsMarkup =
        treeRecords.length === 0
          ? `<p class="text-xs text-slate-500 py-2">No maintenance logged or scheduled for this tree yet.</p>`
          : treeRecords
              .map((rec) => {
                const typeMeta = getMaintenanceTypeMeta(rec.activityType);
                const isScheduled = rec.status === 'scheduled';
                const statusBadge = isScheduled
                  ? `<span class="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">Scheduled &bull; Paid (Non-cancellable)</span>`
                  : `<span class="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">Completed</span>`;

                return `
                  <div class="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex flex-wrap items-start justify-between gap-2">
                    <div class="space-y-1 min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold ${typeMeta.badgeClasses}">${typeMeta.label}</span>
                        ${statusBadge}
                      </div>
                      ${rec.notes ? `<p class="text-xs text-slate-600">${escapeHtml(rec.notes)}</p>` : ''}
                    </div>
                    <span class="text-xs font-mono text-slate-500 shrink-0">${escapeHtml(rec.maintenanceDate)}</span>
                  </div>
                `;
              })
              .join('');

      return `
        <article class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 class="text-base font-bold text-slate-900">${escapeHtml(tree.species)}</h4>
              <p class="text-xs text-slate-500">${escapeHtml(tree.locationName)} &bull; Planted ${escapeHtml(tree.plantedDate)}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                data-tree-action="log"
                data-tree-id="${escapeHtml(treeId)}"
                class="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
              >
                + Log Care
              </button>
              <button
                type="button"
                data-tree-action="book"
                data-tree-id="${escapeHtml(treeId)}"
                class="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                Book via Stripe
              </button>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            ${categorySummary}
          </div>

          <div class="space-y-2 pt-1 border-t border-slate-100">
            ${recordsMarkup}
          </div>
        </article>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-tree-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onQuickAction(btn.dataset.treeId, btn.dataset.treeAction);
    });
  });
}
