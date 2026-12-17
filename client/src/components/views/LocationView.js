import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { fetchMyTrees } from '../../api/treesApi.js';
import { isAuthBypassedForTab } from '../../config/devFlags.js';
import { getTreeStatusMeta } from '../../config/treeStatus.js';
import { isAuthenticated } from '../../utils/authSession.js';
import { escapeHtml } from '../../utils/formatters.js';
import { createTreePinIcon } from '../MapPicker.js';
import { renderSectionShell } from '../SectionShell.js';

let activeLocationMap = null;

/**
 * Render Location Tracking with multi-tree Leaflet map markers and clickable tree info.
 */
export function renderLocationView(container, meta, { onNavigate } = {}) {
  if (activeLocationMap) {
    activeLocationMap.remove();
    activeLocationMap = null;
  }

  const showDevBanner = isAuthBypassedForTab('location-tracking') && !isAuthenticated();

  container.innerHTML = renderSectionShell({
    title: meta.label,
    subtitle: meta.subtitle,
    badge: 'Geo & Zones',
    body: `
      <div class="space-y-6">
        ${
          showDevBanner
            ? `
          <div class="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-bold uppercase tracking-wide text-amber-800">DEV FLAG ACTIVE:</span>
              <span>Auth gate temporarily bypassed for Location Tracking during development.</span>
            </div>
            <span class="font-mono text-[11px] bg-amber-100 px-2 py-0.5 rounded-md">client/src/config/devFlags.js</span>
          </div>
        `
            : ''
        }

        <!-- Map + Selected Marker Info -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          <div class="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h3 class="text-sm font-bold text-slate-900">Your Planted Tree Map</h3>
                <p class="text-xs text-slate-500">Click any marker to inspect coordinates and tree information.</p>
              </div>
              <span id="location-source-badge" class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Loading...</span>
            </div>

            <div class="overflow-hidden rounded-2xl border border-emerald-200 bg-slate-100">
              <div id="location-map" class="h-72 sm:h-96 w-full z-10"></div>
            </div>

            <div class="flex flex-wrap items-center gap-3 px-1 text-[11px] text-slate-600">
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-600"></span> Alive / Healthy</span>
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Needs Care</span>
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-rose-600"></span> Dead</span>
            </div>
          </div>

          <!-- Selected Marker Inspector -->
          <aside id="selected-marker-panel" class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4">
            <div class="space-y-2 text-sm text-slate-500">
              <p class="text-xs font-semibold uppercase tracking-wider text-emerald-700">Selected Tree Pin</p>
              <p class="font-semibold text-slate-800">Click a marker on the map or select a tree below.</p>
            </div>
          </aside>
        </div>

        <!-- Filterable Coordinates Directory -->
        <section class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-slate-900">Tree Coordinates Directory</h3>
              <p class="text-xs text-slate-500">Latitude and longitude for each registered tree.</p>
            </div>
            <div class="flex flex-wrap gap-2 w-full sm:w-auto">
              <input
                id="location-search-input"
                type="search"
                placeholder="Search species or location..."
                class="flex-1 sm:w-52 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
              />
              <select
                id="location-status-filter"
                class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="alive">Alive / Healthy</option>
                <option value="needs-care">Needs Care</option>
                <option value="dead">Dead</option>
              </select>
            </div>
          </div>

          <div id="location-trees-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        </section>
      </div>
    `,
  });

  initLocationTracking(container, onNavigate);
}

async function initLocationTracking(container, onNavigate) {
  const mapEl = container.querySelector('#location-map');
  const sourceBadge = container.querySelector('#location-source-badge');
  const selectedPanel = container.querySelector('#selected-marker-panel');
  const listEl = container.querySelector('#location-trees-list');
  const searchInput = container.querySelector('#location-search-input');
  const statusFilter = container.querySelector('#location-status-filter');

  const { trees, fromLocalPreview } = await fetchMyTrees();

  sourceBadge.textContent = fromLocalPreview ? 'Local Dev Preview' : 'Synced with Backend';
  sourceBadge.className = fromLocalPreview
    ? 'rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800'
    : 'rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800';

  const map = L.map(mapEl, { center: [20.5937, 78.9629], zoom: 5 });
  activeLocationMap = map;

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  const markerLookup = new Map();
  const validCoords = [];

  trees.forEach((tree) => {
    const lat = Number(tree.coordinates?.lat);
    const lng = Number(tree.coordinates?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const treeId = tree._id || tree.id;
    const statusMeta = getTreeStatusMeta(tree.status);

    const marker = L.marker([lat, lng], {
      icon: createTreePinIcon(statusMeta.pinBgClasses),
    }).addTo(map);

    marker.bindPopup(`
      <div class="text-xs space-y-1">
        <p class="font-bold text-slate-900">${escapeHtml(tree.species)}</p>
        <p class="text-slate-600">${escapeHtml(tree.locationName)}</p>
        <p class="font-mono text-[11px] text-emerald-700">${lat.toFixed(6)}, ${lng.toFixed(6)}</p>
      </div>
    `);

    marker.on('click', () => {
      renderSelectedPanel(selectedPanel, tree, onNavigate);
    });

    markerLookup.set(treeId, marker);
    validCoords.push([lat, lng]);
  });

  if (validCoords.length === 1) {
    map.setView(validCoords[0], 15);
  } else if (validCoords.length > 1) {
    map.fitBounds(validCoords, { padding: [36, 36], maxZoom: 16 });
  }

  setTimeout(() => map.invalidateSize(), 260);

  if (trees.length > 0) {
    renderSelectedPanel(selectedPanel, trees[0], onNavigate);
  } else {
    selectedPanel.innerHTML = `
      <div class="space-y-3 text-center my-auto py-6">
        <p class="text-sm font-semibold text-slate-800">No tree locations yet</p>
        <p class="text-xs text-slate-500">Register a tree with GPS coordinates to see its pin plotted here.</p>
      </div>
    `;
  }

  function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    const statusVal = statusFilter.value;

    const filtered = trees.filter((tree) => {
      const matchesStatus = statusVal === 'all' || tree.status === statusVal;
      const matchesQuery =
        !query ||
        String(tree.species || '').toLowerCase().includes(query) ||
        String(tree.locationName || '').toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });

    renderLocationList(listEl, filtered, (tree) => {
      const treeId = tree._id || tree.id;
      const marker = markerLookup.get(treeId);
      renderSelectedPanel(selectedPanel, tree, onNavigate);
      if (marker) {
        map.setView(marker.getLatLng(), 16, { animate: true });
        marker.openPopup();
      }
    });
  }

  searchInput.addEventListener('input', applyFilters);
  statusFilter.addEventListener('change', applyFilters);
  applyFilters();
}

function renderSelectedPanel(panel, tree, onNavigate) {
  const treeId = tree._id || tree.id;
  const lat = Number(tree.coordinates?.lat);
  const lng = Number(tree.coordinates?.lng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const statusMeta = getTreeStatusMeta(tree.status);
  const mapsHref = hasCoords ? `https://www.google.com/maps?q=${lat},${lng}` : '#';

  panel.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-emerald-700">Selected Tree Pin</p>
          <h4 class="mt-1 text-lg font-bold text-slate-900">${escapeHtml(tree.species)}</h4>
        </div>
        <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClasses}">${statusMeta.label}</span>
      </div>

      <dl class="space-y-2.5 text-xs border-t border-slate-100 pt-3">
        <div>
          <dt class="text-slate-400 uppercase font-semibold">Planting Location</dt>
          <dd class="text-slate-800 font-medium mt-0.5">${escapeHtml(tree.locationName)}</dd>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div class="rounded-xl bg-slate-50 p-2.5">
            <dt class="text-slate-400 uppercase font-semibold">Latitude</dt>
            <dd class="font-mono text-slate-900 font-semibold mt-0.5">${hasCoords ? lat.toFixed(6) : '--'}</dd>
          </div>
          <div class="rounded-xl bg-slate-50 p-2.5">
            <dt class="text-slate-400 uppercase font-semibold">Longitude</dt>
            <dd class="font-mono text-slate-900 font-semibold mt-0.5">${hasCoords ? lng.toFixed(6) : '--'}</dd>
          </div>
        </div>
        <div>
          <dt class="text-slate-400 uppercase font-semibold">Date Planted</dt>
          <dd class="text-slate-800 mt-0.5">${escapeHtml(tree.plantedDate)}</dd>
        </div>
        ${
          tree.description
            ? `<div>
                <dt class="text-slate-400 uppercase font-semibold">Notes</dt>
                <dd class="text-slate-600 mt-0.5">${escapeHtml(tree.description)}</dd>
              </div>`
            : ''
        }
      </dl>
    </div>

    <div class="space-y-2 pt-3 border-t border-slate-100">
      <button
        type="button"
        id="jump-to-tree-profile-btn"
        class="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
      >
        View Full Tree Profile &amp; History
      </button>
      ${
        hasCoords
          ? `<a
              href="${mapsHref}"
              target="_blank"
              rel="noopener noreferrer"
              class="block w-full text-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Open in Google Maps &rarr;
            </a>`
          : ''
      }
    </div>
  `;

  panel.querySelector('#jump-to-tree-profile-btn')?.addEventListener('click', () => {
    onNavigate?.('tree-details', { treeId });
  });
}

function renderLocationList(listEl, trees, onFocusTree) {
  if (trees.length === 0) {
    listEl.innerHTML = `
      <p class="md:col-span-2 text-sm text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-2xl">
        No matching trees found.
      </p>
    `;
    return;
  }

  listEl.innerHTML = trees
    .map((tree) => {
      const treeId = tree._id || tree.id;
      const statusMeta = getTreeStatusMeta(tree.status);
      const lat = Number(tree.coordinates?.lat);
      const lng = Number(tree.coordinates?.lng);
      const coordText =
        Number.isFinite(lat) && Number.isFinite(lng)
          ? `${lat.toFixed(6)}, ${lng.toFixed(6)}`
          : 'No coordinates';

      return `
        <button
          type="button"
          data-focus-tree-id="${escapeHtml(treeId)}"
          class="text-left rounded-2xl border border-slate-200 p-3.5 hover:border-emerald-400 hover:bg-emerald-50/30 transition-all cursor-pointer flex items-start justify-between gap-3"
        >
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-bold text-sm text-slate-900 truncate">${escapeHtml(tree.species)}</span>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMeta.badgeClasses}">${statusMeta.label}</span>
            </div>
            <p class="text-xs text-slate-600 truncate">${escapeHtml(tree.locationName)}</p>
          </div>
          <span class="font-mono text-[11px] text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg shrink-0">${coordText}</span>
        </button>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-focus-tree-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const match = trees.find((t) => (t._id || t.id) === btn.dataset.focusTreeId);
      if (match) onFocusTree(match);
    });
  });
}
