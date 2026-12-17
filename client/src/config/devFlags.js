/**
 * TODO(DEV-ONLY): Remove or set flags to false before production deployment.
 * Allows direct preview of in-progress views before backend auth is running.
 */
export const DEV_FLAGS = {
  BYPASS_REGISTER_TREE_AUTH: true,
  BYPASS_MAINTENANCE_AUTH: true,
};

export function isAuthBypassedForTab(tabId) {
  if (tabId === 'register-tree') return Boolean(DEV_FLAGS.BYPASS_REGISTER_TREE_AUTH);
  if (tabId === 'maintenance-tracking') return Boolean(DEV_FLAGS.BYPASS_MAINTENANCE_AUTH);
  return false;
}
