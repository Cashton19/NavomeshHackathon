import { createTree, fetchMyTrees } from '../../api/treesApi.js';
import { isAuthBypassedForTab } from '../../config/devFlags.js';
import { isAuthenticated } from '../../utils/authSession.js';
import { mountMapPicker } from '../MapPicker.js';
import { renderSectionShell } from '../SectionShell.js';

let activeMapController = null;

const STATUS_BADGE_MAP = {
  alive: { label: 'Alive / Healthy', classes: 'bg-emerald-100 text-emerald-800' },
  'needs-care': { label: 'Alive (Needs Care)', classes: 'bg-amber-100 text-amber-800' },
  dead: { label: 'Dead', classes: 'bg-rose-100 text-rose-800' },
};

function getTodayDateString() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Render the Register a Tree form, GPS/map selector, and user tree preview list.
 */
export function renderRegisterTreeView(container, meta) {
  if (activeMapController) {
    activeMapController.destroy();
    activeMapController = null;
  }

  const showDevBanner = isAuthBypassedForTab('register-tree') && !isAuthenticated();
  const today = getTodayDateString();

  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Plantation Entry',
    body: `
      <div class="space-y-6">
        ${
          showDevBanner
            ? `
          <div class="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-bold uppercase tracking-wide text-amber-800">DEV FLAG ACTIVE:</span>
              <span>Auth gate temporarily bypassed for Register a Tree during development.</span>
            </div>
            <span class="font-mono text-[11px] bg-amber-100 px-2 py-0.5 rounded-md">client/src/config/devFlags.js</span>
          </div>
        `
            : ''
        }

        <form id="register-tree-form" class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs space-y-6" novalidate>
          <div id="register-alert" class="hidden rounded-xl border px-4 py-3 text-sm"></div>

          <!-- Species & Date -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label for="tree-species" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Tree Species / Name <span class="text-rose-500">*</span>
              </label>
              <input
                id="tree-species"
                name="species"
                type="text"
                required
                placeholder="e.g., Neem (Azadirachta indica)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div class="space-y-1.5">
              <label for="tree-planted-date" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Date Planted <span class="text-rose-500">*</span>
              </label>
              <input
                id="tree-planted-date"
                name="plantedDate"
                type="date"
                required
                max="${today}"
                value="${today}"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>
          </div>

          <!-- Planting Location & Current Status -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label for="tree-location-name" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Planting Location <span class="text-rose-500">*</span>
              </label>
              <input
                id="tree-location-name"
                name="locationName"
                type="text"
                required
                placeholder="e.g., North Campus Plot B"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div class="space-y-1.5">
              <label for="tree-status" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Current Status <span class="text-rose-500">*</span>
              </label>
              <select
                id="tree-status"
                name="status"
                required
                class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              >
                <option value="alive">Alive / Healthy</option>
                <option value="needs-care">Alive (Needs Care)</option>
                <option value="dead">Dead</option>
              </select>
            </div>
          </div>

          <!-- GPS Coordinates & Interactive Map -->
          <div class="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 sm:p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 class="text-sm font-bold text-slate-900">
                  GPS Coordinates <span class="text-rose-500">*</span>
                </h3>
                <p class="text-xs text-slate-600">Use your device GPS, type coordinates, or click on the map to drop a pin.</p>
              </div>
              <button
                type="button"
                id="use-gps-btn"
                class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 2v3m0 14v3m10-10h-3M5 12H2m14.243 0a4.243 4.243 0 11-8.486 0 4.243 4.243 0 018.486 0z"/>
                </svg>
                <span>Get Current Location</span>
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label for="tree-lat" class="block text-xs font-semibold text-slate-600">Latitude</label>
                <input
                  id="tree-lat"
                  name="lat"
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  required
                  placeholder="e.g., 19.076090"
                  class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
              <div class="space-y-1">
                <label for="tree-lng" class="block text-xs font-semibold text-slate-600">Longitude</label>
                <input
                  id="tree-lng"
                  name="lng"
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  required
                  placeholder="e.g., 72.877426"
                  class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
            </div>

            <p id="gps-status-msg" class="text-xs text-slate-500"></p>

            <div class="overflow-hidden rounded-2xl border border-emerald-200 bg-slate-100">
              <div id="tree-map-picker" class="h-64 sm:h-72 w-full z-10"></div>
            </div>
          </div>

          <!-- Description -->
          <div class="space-y-1.5">
            <label for="tree-description" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Description / Notes
            </label>
            <textarea
              id="tree-description"
              name="description"
              rows="3"
              placeholder="Soil type, sapling height, fencing/guard installed, watering needs..."
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            ></textarea>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="reset"
              id="reset-tree-btn"
              class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Clear Form
            </button>
            <button
              type="submit"
              id="submit-tree-btn"
              class="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Register Tree
            </button>
          </div>
        </form>

        <!-- Registered Trees List for Current User -->
        <section class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-bold text-slate-900">Your Registered Trees</h3>
              <p class="text-xs text-slate-500">Available to Maintenance Tracking, Location Tracking, and Tree Details.</p>
            </div>
            <span id="trees-source-badge" class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Loading...</span>
          </div>
          <div id="registered-trees-list" class="space-y-2.5"></div>
        </section>
      </div>
    `,
  });

  bindRegisterFormEvents(container, today);
  loadRegisteredTrees(container);
}

function bindRegisterFormEvents(container, today) {
  const form = container.querySelector('#register-tree-form');
  const alertBox = container.querySelector('#register-alert');
  const speciesInput = container.querySelector('#tree-species');
  const dateInput = container.querySelector('#tree-planted-date');
  const locationInput = container.querySelector('#tree-location-name');
  const statusInput = container.querySelector('#tree-status');
  const latInput = container.querySelector('#tree-lat');
  const lngInput = container.querySelector('#tree-lng');
  const descInput = container.querySelector('#tree-description');
  const gpsBtn = container.querySelector('#use-gps-btn');
  const gpsMsg = container.querySelector('#gps-status-msg');
  const submitBtn = container.querySelector('#submit-tree-btn');
  const mapEl = container.querySelector('#tree-map-picker');

  activeMapController = mountMapPicker(mapEl, {
    onSelectCoords({ lat, lng }) {
      latInput.value = lat;
      lngInput.value = lng;
      gpsMsg.textContent = `Pinned on map: ${lat}, ${lng}`;
      gpsMsg.className = 'text-xs text-emerald-700 font-medium';
    },
  });

  function syncInputsToMap() {
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      activeMapController?.setCoordinates(lat, lng, true);
    }
  }

  latInput.addEventListener('change', syncInputsToMap);
  lngInput.addEventListener('change', syncInputsToMap);

  gpsBtn.addEventListener('click', () => {
    if (!('geolocation' in navigator)) {
      gpsMsg.textContent = 'Geolocation is not supported by your browser. Click on the map instead.';
      gpsMsg.className = 'text-xs text-rose-600';
      return;
    }

    gpsBtn.disabled = true;
    gpsMsg.textContent = 'Detecting current GPS coordinates...';
    gpsMsg.className = 'text-xs text-slate-600';

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        latInput.value = lat;
        lngInput.value = lng;
        activeMapController?.setCoordinates(lat, lng, true);
        gpsMsg.textContent = `GPS locked (±${Math.round(position.coords.accuracy)}m accuracy): ${lat}, ${lng}`;
        gpsMsg.className = 'text-xs text-emerald-700 font-medium';
        gpsBtn.disabled = false;
      },
      (err) => {
        gpsMsg.textContent = `Location error: ${err.message}. You can click directly on the map instead.`;
        gpsMsg.className = 'text-xs text-rose-600';
        gpsBtn.disabled = false;
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  function showAlert(message, tone = 'error') {
    const classes =
      tone === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : 'border-rose-200 bg-rose-50 text-rose-900';
    alertBox.className = `rounded-xl border px-4 py-3 text-sm ${classes}`;
    alertBox.textContent = message;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.className = 'hidden';

    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);

    if (!speciesInput.value.trim()) {
      showAlert('Please enter a tree species or name.');
      speciesInput.focus();
      return;
    }
    if (!dateInput.value) {
      showAlert('Please select the date planted.');
      dateInput.focus();
      return;
    }
    if (!locationInput.value.trim()) {
      showAlert('Please enter the planting location.');
      locationInput.focus();
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      showAlert('Please provide valid GPS coordinates (use GPS button or click on the map).');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Registering...';

    try {
      const { tree, savedLocally } = await createTree({
        species: speciesInput.value,
        plantedDate: dateInput.value,
        locationName: locationInput.value,
        lat,
        lng,
        status: statusInput.value,
        description: descInput.value,
      });

      showAlert(
        savedLocally
          ? `Registered "${tree.species}" in local dev preview (backend API offline). It will appear in your user list below.`
          : `Successfully registered "${tree.species}" to your account!`,
        'success'
      );

      form.reset();
      dateInput.value = today;
      gpsMsg.textContent = '';
      await loadRegisteredTrees(container);
    } catch (error) {
      showAlert(error.message || 'Unable to register tree.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Register Tree';
    }
  });
}

async function loadRegisteredTrees(container) {
  const listEl = container.querySelector('#registered-trees-list');
  const sourceBadge = container.querySelector('#trees-source-badge');
  if (!listEl || !sourceBadge) return;

  const { trees, fromLocalPreview } = await fetchMyTrees();

  sourceBadge.textContent = fromLocalPreview ? 'Local Dev Preview' : 'Synced with Backend';
  sourceBadge.className = fromLocalPreview
    ? 'rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800'
    : 'rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800';

  if (trees.length === 0) {
    listEl.innerHTML = `
      <p class="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-2xl">
        No trees registered yet for this account. Submit the form above to add your first tree.
      </p>
    `;
    return;
  }

  listEl.innerHTML = trees
    .map((tree) => {
      const badge = STATUS_BADGE_MAP[tree.status] || STATUS_BADGE_MAP.alive;
      const lat = tree.coordinates?.lat ?? '--';
      const lng = tree.coordinates?.lng ?? '--';
      return `
        <div class="rounded-2xl border border-slate-200 p-4 flex flex-wrap items-start justify-between gap-3 hover:border-emerald-300 transition-colors">
          <div class="space-y-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h4 class="font-bold text-slate-900 text-sm">${escapeHtml(tree.species)}</h4>
              <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.classes}">${badge.label}</span>
            </div>
            <p class="text-xs text-slate-600">${escapeHtml(tree.locationName)} &bull; Planted ${escapeHtml(tree.plantedDate)}</p>
            ${tree.description ? `<p class="text-xs text-slate-500">${escapeHtml(tree.description)}</p>` : ''}
          </div>
          <span class="text-xs font-mono text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg shrink-0">
            ${escapeHtml(lat)}, ${escapeHtml(lng)}
          </span>
        </div>
      `;
    })
    .join('');
}
