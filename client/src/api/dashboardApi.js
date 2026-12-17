const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function fetchJson(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`GET ${path} failed with status ${response.status}`);
  }

  return response.json();
}

function summarizeTrees(payload) {
  if (Array.isArray(payload)) {
    const totalTrees = payload.length;
    const deadTrees = payload.filter(
      (tree) => String(tree?.status || '').toLowerCase() === 'dead' || tree?.isAlive === false
    ).length;
    const aliveTrees = payload.filter((tree) => {
      const status = String(tree?.status || '').toLowerCase();
      return status === 'alive' || (status !== 'dead' && tree?.isAlive !== false);
    }).length;

    return { totalTrees, aliveTrees, deadTrees };
  }

  return {
    totalTrees: Number(payload?.totalTrees ?? payload?.total ?? 0),
    aliveTrees: Number(payload?.aliveTrees ?? payload?.alive ?? 0),
    deadTrees: Number(payload?.deadTrees ?? payload?.dead ?? 0),
  };
}

function summarizeMaintenance(payload) {
  if (Array.isArray(payload)) {
    const completed = payload.filter((item) => {
      const status = String(item?.status || '').toLowerCase();
      return item?.completed === true || status === 'completed' || status === 'done' || !status;
    }).length;
    return completed;
  }

  return Number(payload?.maintenanceCompleted ?? payload?.completedCount ?? payload?.total ?? 0);
}

/**
 * Fetch dashboard metrics from backend GET endpoints.
 * Queries /api/trees and /api/maintenance in parallel.
 */
export async function fetchDashboardMetrics() {
  const [treesResult, maintenanceResult] = await Promise.allSettled([
    fetchJson('/api/trees'),
    fetchJson('/api/maintenance'),
  ]);

  const treesOk = treesResult.status === 'fulfilled';
  const maintenanceOk = maintenanceResult.status === 'fulfilled';

  if (!treesOk && !maintenanceOk) {
    const error = treesResult.reason || maintenanceResult.reason;
    throw new Error(error?.message || 'Unable to reach backend API');
  }

  const treeSummary = treesOk
    ? summarizeTrees(treesResult.value)
    : { totalTrees: 0, aliveTrees: 0, deadTrees: 0 };

  const maintenanceCompleted = maintenanceOk
    ? summarizeMaintenance(maintenanceResult.value)
    : 0;

  return {
    ...treeSummary,
    maintenanceCompleted,
    partialError: !treesOk || !maintenanceOk,
  };
}
