import { getAuthHeaders, getSessionUser } from '../utils/authSession.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const DEV_TREES_STORAGE_PREFIX = 'tpt_dev_trees_';

function getUserScopeKey() {
  const user = getSessionUser();
  return (user?.id || user?.email || 'dev-guest').toLowerCase();
}

export function getLocalPreviewTrees() {
  try {
    const raw = localStorage.getItem(`${DEV_TREES_STORAGE_PREFIX}${getUserScopeKey()}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalPreviewTree(tree) {
  const existing = getLocalPreviewTrees();
  const entry = {
    ...tree,
    _id: tree._id || `local-${Date.now()}`,
    ownerEmail: getSessionUser()?.email || 'dev-guest',
    createdAt: tree.createdAt || new Date().toISOString(),
    isLocalPreview: true,
  };
  localStorage.setItem(
    `${DEV_TREES_STORAGE_PREFIX}${getUserScopeKey()}`,
    JSON.stringify([entry, ...existing])
  );
  return entry;
}

/**
 * Register a new tree via POST /api/trees.
 * Falls back to a clearly flagged browser preview store if the backend is offline during dev.
 */
export async function createTree(payload) {
  const body = {
    species: payload.species.trim(),
    plantedDate: payload.plantedDate,
    locationName: payload.locationName.trim(),
    coordinates: {
      lat: Number(payload.lat),
      lng: Number(payload.lng),
    },
    status: payload.status,
    description: payload.description.trim(),
  };

  try {
    const response = await fetch(`${API_BASE}/api/trees`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (response.ok) {
      return { tree: data.tree || data, savedLocally: false };
    }

    // Surface real auth or validation errors from a live backend
    if (response.status >= 400 && response.status < 500 && response.status !== 404) {
      throw new Error(data?.message || data?.error || `Failed to register tree (${response.status})`);
    }

    // Backend route not implemented yet (404/5xx proxy) -> save in local dev preview
    const previewTree = saveLocalPreviewTree(body);
    return { tree: previewTree, savedLocally: true };
  } catch (error) {
    if (error.name === 'TypeError' || /failed to fetch|network/i.test(error.message)) {
      const previewTree = saveLocalPreviewTree(body);
      return { tree: previewTree, savedLocally: true };
    }
    throw error;
  }
}

/**
 * Fetch trees belonging to the current authenticated user.
 */
export async function fetchMyTrees() {
  try {
    const response = await fetch(`${API_BASE}/api/trees/mine`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...getAuthHeaders(),
      },
    });

    if (response.ok) {
      const data = await response.json();
      return { trees: Array.isArray(data) ? data : data.trees || [], fromLocalPreview: false };
    }
  } catch {
    // Fall back to local preview list when backend is offline
  }

  return { trees: getLocalPreviewTrees(), fromLocalPreview: true };
}

/**
 * Update a tree's current condition/status via PATCH /api/trees/:id.
 */
export async function updateTreeStatus(treeId, status) {
  try {
    const response = await fetch(`${API_BASE}/api/trees/${encodeURIComponent(treeId)}`, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ status }),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      return { tree: data.tree || data, savedLocally: false };
    }

    if (response.status >= 400 && response.status < 500 && response.status !== 404) {
      throw new Error(data?.message || data?.error || `Failed to update status (${response.status})`);
    }
  } catch (error) {
    if (error.name !== 'TypeError' && !/failed to fetch|network/i.test(error.message)) {
      throw error;
    }
  }

  const existing = getLocalPreviewTrees();
  const updated = existing.map((tree) =>
    (tree._id || tree.id) === treeId ? { ...tree, status } : tree
  );
  localStorage.setItem(
    `${DEV_TREES_STORAGE_PREFIX}${getUserScopeKey()}`,
    JSON.stringify(updated)
  );
  const updatedTree = updated.find((tree) => (tree._id || tree.id) === treeId) || { _id: treeId, status };
  return { tree: updatedTree, savedLocally: true };
}
