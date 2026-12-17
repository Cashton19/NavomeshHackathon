import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;

export function createTreePinIcon(pinBgClasses = 'bg-emerald-600') {
  return L.divIcon({
    className: 'tree-map-pin',
    html: `
      <div class="flex items-center justify-center w-8 h-8 -mt-8 -ml-4 rounded-full ${pinBgClasses} text-white shadow-md border-2 border-white">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 21v-7m0 0c-3 0-5-2-5-5 0-2.5 2-4.5 5-6 3 1.5 5 3.5 5 6 0 3-2 5-5 5z"/>
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });
}

/**
 * Mount an interactive Leaflet map that emits { lat, lng } on click or pin drag.
 */
export function mountMapPicker(container, { initialLat, initialLng, onSelectCoords } = {}) {
  const hasInitial = Number.isFinite(initialLat) && Number.isFinite(initialLng);
  const startCenter = hasInitial ? [initialLat, initialLng] : DEFAULT_CENTER;
  const startZoom = hasInitial ? 15 : DEFAULT_ZOOM;

  const map = L.map(container, {
    center: startCenter,
    zoom: startZoom,
    scrollWheelZoom: true,
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  let marker = null;

  function placeMarker(lat, lng, pan = false) {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

    if (!marker) {
      marker = L.marker([roundedLat, roundedLng], {
        draggable: true,
        icon: createTreePinIcon(),
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onSelectCoords?.({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });
    } else {
      marker.setLatLng([roundedLat, roundedLng]);
    }

    if (pan) {
      map.setView([roundedLat, roundedLng], Math.max(map.getZoom(), 15), { animate: true });
    }

    return { lat: roundedLat, lng: roundedLng };
  }

  if (hasInitial) {
    placeMarker(initialLat, initialLng, false);
  }

  map.on('click', (event) => {
    const coords = placeMarker(event.latlng.lat, event.latlng.lng, false);
    onSelectCoords?.(coords);
  });

  // Ensure Leaflet measures container accurately after view transition animation
  setTimeout(() => {
    map.invalidateSize();
  }, 260);

  return {
    setCoordinates(lat, lng, pan = true) {
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      placeMarker(lat, lng, pan);
    },
    destroy() {
      map.remove();
    },
  };
}
