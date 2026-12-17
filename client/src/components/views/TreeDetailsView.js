import { fetchMyMaintenance } from '../../api/maintenanceApi.js';
import { fetchMyTrees, updateTreeStatus } from '../../api/treesApi.js';
import { isAuthBypassedForTab } from '../../config/devFlags.js';
import { getMaintenanceTypeMeta, MAINTENANCE_TYPES } from '../../config/maintenanceTypes.js';
import { getTreeStatusMeta } from '../../config/treeStatus.js';
import { isAuthenticated } from '../../utils/authSession.js';
import { escapeHtml } from '../../utils/formatters.js';
import { renderSectionShell } from '../SectionShell.js';

function computeAgeLabel(plantedDateStr) {
  if (!plantedDateStr) return 'Unknown age';
  const planted = new Date(`${plantedDateStr}T00:00:00`);
  if (Number.isNaN(planted.getTime())) return 'Unknown age';
  const diffDays = Math.max(0, Math.floor((Date.now() - planted.getTime()) / 86400000));
  if (diffDays === 0) return 'Planted today';
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} old`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} old`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? '' : 's'} old`;
}

/**
 * Render the Individual Tree Profile, Planting Info, Current Condition, and Maintenance History.
 */
export function renderTreeDetailsView(container, meta, { selectedTreeId, onNavigate } = {}) {
  const showDevBanner = isAuthBypassedForTab('tree-details') && !isAuthenticated();

  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Tree Profile',
    body: `
      <div class="space-y-6">
        ${
          showDevBanner
            ? `
          <div class="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-bold uppercase tracking-wide text-amber-800">DEV FLAG ACTIVE:</span>
              <span>Auth gate temporarily bypassed for Tree Details &amp; History during development.</span>
            </div>
            <span class="font-mono text-[11px] bg-amber-100 px-2 py-0.5 rounded-md">client/src/config/devFlags.js</span>
          </div>
        `
            : ''
        }

        <!-- Tree Selector Bar -->
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 flex-1 min-w-[220px]">
            <label for="profile-tree-select" class="text-xs font-semibold uppercase tracking-wider text-slate-600 shrink-0">
              Select Tree:
            </label>
            <select
              id="profile-tree-select"
              class="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="">Loading your trees...</option>
            </select>
          </div>
          <span id="profile-source-badge" class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Loading...</span>
        </div>

        <!-- Profile Container -->
        <div id="tree-profile-content" class="space-y-6"></div>
      </div>
    `,
  });

  loadTreeProfileData(container, selectedTreeId, onNavigate);
}

async function loadTreeProfileData(container, initialTreeId, onNavigate) {
  const selectEl = container.querySelector('#profile-tree-select');
  const sourceBadge = container.querySelector('#profile-source-badge');
  const profileEl = container.querySelector('#tree-profile-content');

  const [treesRes, maintRes] = await Promise.all([fetchMyTrees(), fetchMyMaintenance()]);
  let trees = treesRes.trees;
  const records = maintRes.records;
  const fromLocalPreview = treesRes.fromLocalPreview || maintRes.fromLocalPreview;

  sourceBadge.textContent = fromLocalPreview ? 'Local Dev Preview' : 'Synced with Backend';
  sourceBadge.className = fromLocalPreview
    ? 'rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800'
    : 'rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800';

  if (trees.length === 0) {
    selectEl.innerHTML = `<option value="">No trees registered yet</option>`;
    profileEl.innerHTML = `
      <div class="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
        <p class="text-base font-bold text-slate-800">No Tree Profiles Found</p>
        <p class="text-sm text-slate-500">Register your first tree to inspect its profile, planting details, and maintenance timeline.</p>
        <button
          type="button"
          id="go-register-from-profile"
          class="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
        >
          Go to Register a Tree
        </button>
      </div>
    `;
    profileEl.querySelector('#go-register-from-profile')?.addEventListener('click', () => {
      onNavigate?.('register-tree');
    });
    return;
  }

  selectEl.innerHTML = trees
    .map((tree) => {
      const id = tree._id || tree.id;
      return `<option value="${escapeHtml(id)}">${escapeHtml(tree.species)} — ${escapeHtml(tree.locationName)}</option>`;
    })
    .join('');

  const resolvedInitial =
    initialTreeId && trees.some((t) => (t._id || t.id) === initialTreeId)
      ? initialTreeId
      : trees[0]._id || trees[0].id;

  selectEl.value = resolvedInitial;

  function renderSelectedProfile() {
    const activeId = selectEl.value;
    const tree = trees.find((t) => (t._id || t.id) === activeId) || trees[0];
    const treeRecords = records
      .filter((rec) => rec.treeId === (tree._id || tree.id))
      .sort((a, b) => String(b.maintenanceDate || '').localeCompare(String(a.maintenanceDate || '')));

    renderProfileMarkup(profileEl, {
      tree,
      treeRecords,
      onNavigate,
      async onStatusChange(nextStatus) {
        const res = await updateTreeStatus(tree._id || tree.id, nextStatus);
        trees = trees.map((t) =>
          (t._id || t.id) === (tree._id || tree.id) ? { ...t, status: res.tree.status || nextStatus } : t
        );
        renderSelectedProfile();
      },
    });
  }

  selectEl.addEventListener('change', renderSelectedProfile);
  renderSelectedProfile();
}

function renderProfileMarkup(profileEl, { tree, treeRecords, onNavigate, onStatusChange }) {
  const statusMeta = getTreeStatusMeta(tree.status);
  const lat = Number(tree.coordinates?.lat);
  const lng = Number(tree.coordinates?.lng);
  const coordText =
    Number.isFinite(lat) && Number.isFinite(lng) ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : 'Not set';
  const ageLabel = computeAgeLabel(tree.plantedDate);

  const activityCounts = MAINTENANCE_TYPES.map((type) => {
    const count = treeRecords.filter((rec) => rec.activityType === type.id).length;
    return `
      <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-center">
        <p class="text-[11px] font-semibold uppercase text-slate-500">${type.label}</p>
        <p class="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">${count}</p>
      </div>
    `;
  }).join('');

  const timelineMarkup =
    treeRecords.length === 0
      ? `
        <div class="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 space-y-2">
          <p>No maintenance history recorded for this tree yet.</p>
          <button
            type="button"
            id="jump-to-maint-btn"
            class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            Log or Schedule Maintenance
          </button>
        </div>
      `
      : `
        <ol class="relative border-l-2 border-emerald-200 ml-3 space-y-4 pl-6">
          ${treeRecords
            .map((rec) => {
              const typeMeta = getMaintenanceTypeMeta(rec.activityType);
              const isScheduled = rec.status === 'scheduled';
              const statusLabel = isScheduled
                ? `<span class="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">Scheduled &bull; Paid (Non-cancellable)</span>`
                : `<span class="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">Completed</span>`;

              return `
                <li class="relative">
                  <span class="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-white ${
                    isScheduled ? 'bg-indigo-600' : 'bg-emerald-600'
                  }"></span>
                  <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ${typeMeta.badgeClasses}">${typeMeta.label}</span>
                        ${statusLabel}
                      </div>
                      <span class="font-mono text-xs text-slate-500">${escapeHtml(rec.maintenanceDate)}</span>
                    </div>
                    ${
                      rec.notes
                        ? `<p class="text-xs text-slate-700 pt-1">${escapeHtml(rec.notes)}</p>`
                        : `<p class="text-xs text-slate-400 italic pt-1">No additional notes recorded.</p>`
                    }
                  </div>
                </li>
              `;
            })
            .join('')}
        </ol>
      `;

  profileEl.innerHTML = `
    <!-- 1. Individual Tree Profile Header -->
    <section class="rounded-3xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50/70 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
          <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 22v-8m0 0c-3.5 0-6-2.5-6-6 0-2.5 1.8-4.8 4-5.6C10.6 2.1 11.3 2 12 2s1.4.1 2 .4c2.2.8 4 3.1 4 5.6 0 3.5-2.5 6-6 6z"/>
          </svg>
        </div>
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-xl font-extrabold text-slate-900">${escapeHtml(tree.species)}</h3>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClasses}">${statusMeta.label}</span>
          </div>
          <p class="text-xs text-slate-600">${escapeHtml(tree.locationName)} &bull; ${ageLabel}</p>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          id="profile-view-map-btn"
          class="rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
        >
          View on Map
        </button>
        <button
          type="button"
          id="profile-book-care-btn"
          class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
        >
          Add / Book Care
        </button>
      </div>
    </section>

    <!-- 2. Planting Information + Current Condition -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <section class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <h4 class="text-sm font-bold uppercase tracking-wider text-slate-700">Planting Information</h4>
        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-slate-400 font-semibold uppercase">Species / Name</dt>
            <dd class="mt-1 font-bold text-slate-900 text-sm">${escapeHtml(tree.species)}</dd>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-slate-400 font-semibold uppercase">Date Planted</dt>
            <dd class="mt-1 font-bold text-slate-900 text-sm">${escapeHtml(tree.plantedDate)} (${ageLabel})</dd>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-slate-400 font-semibold uppercase">Planting Location</dt>
            <dd class="mt-1 font-semibold text-slate-900">${escapeHtml(tree.locationName)}</dd>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-slate-400 font-semibold uppercase">GPS Coordinates</dt>
            <dd class="mt-1 font-mono font-semibold text-emerald-800">${escapeHtml(coordText)}</dd>
          </div>
          <div class="sm:col-span-2 rounded-xl bg-slate-50 p-3">
            <dt class="text-slate-400 font-semibold uppercase">Description / Planting Notes</dt>
            <dd class="mt-1 text-slate-700">${tree.description ? escapeHtml(tree.description) : 'No description provided.'}</dd>
          </div>
        </dl>
      </section>

      <section class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <h4 class="text-sm font-bold uppercase tracking-wider text-slate-700">Current Condition</h4>
          <div class="rounded-2xl border border-slate-200 p-4 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-slate-500">Observed Status</span>
              <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClasses}">${statusMeta.label}</span>
            </div>
            <p class="text-sm text-slate-700">${statusMeta.conditionNote}</p>
          </div>
        </div>

        <div class="space-y-2 pt-2 border-t border-slate-100">
          <label for="update-condition-select" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Update Condition
          </label>
          <div class="flex gap-2">
            <select
              id="update-condition-select"
              class="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              <option value="alive" ${tree.status === 'alive' ? 'selected' : ''}>Alive / Healthy</option>
              <option value="needs-care" ${tree.status === 'needs-care' ? 'selected' : ''}>Alive (Needs Care)</option>
              <option value="dead" ${tree.status === 'dead' ? 'selected' : ''}>Dead</option>
            </select>
            <button
              type="button"
              id="save-condition-btn"
              class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              Save
            </button>
          </div>
          <p id="condition-feedback" class="text-xs text-slate-500"></p>
        </div>
      </section>
    </div>

    <!-- 3. Maintenance History -->
    <section class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 class="text-base font-bold text-slate-900">Maintenance History</h4>
          <p class="text-xs text-slate-500">All recorded care activities and scheduled bookings for this tree.</p>
        </div>
        <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          ${treeRecords.length} record${treeRecords.length === 1 ? '' : 's'}
        </span>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        ${activityCounts}
      </div>

      ${timelineMarkup}
    </section>
  `;

  profileEl.querySelector('#profile-view-map-btn')?.addEventListener('click', () => {
    onNavigate?.('location-tracking');
  });

  profileEl.querySelector('#profile-book-care-btn')?.addEventListener('click', () => {
    onNavigate?.('maintenance-tracking');
  });

  profileEl.querySelector('#jump-to-maint-btn')?.addEventListener('click', () => {
    onNavigate?.('maintenance-tracking');
  });

  const saveCondBtn = profileEl.querySelector('#save-condition-btn');
  const condSelect = profileEl.querySelector('#update-condition-select');
  const condFeedback = profileEl.querySelector('#condition-feedback');

  saveCondBtn?.addEventListener('click', async () => {
    saveCondBtn.disabled = true;
    condFeedback.textContent = 'Updating condition...';
    try {
      await onStatusChange(condSelect.value);
    } catch (error) {
      condFeedback.textContent = error.message || 'Failed to update status.';
      condFeedback.className = 'text-xs text-rose-600';
      saveCondBtn.disabled = false;
    }
  });
}
