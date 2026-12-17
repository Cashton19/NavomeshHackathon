/**
 * TODO(DEV-ONLY): Remove or set flags to false before production deployment.
 * Allows direct preview of in-progress views before backend auth is running.
 */
export const DEV_FLAGS = {
  BYPASS_REGISTER_TREE_AUTH: true,
  BYPASS_MAINTENANCE_AUTH: true,
  BYPASS_LOCATION_AUTH: true,
  BYPASS_TREE_DETAILS_AUTH: true,
};

const TAB_FLAG_MAP = {
  'register-tree': 'BYPASS_REGISTER_TREE_AUTH',
  'maintenance-tracking': 'BYPASS_MAINTENANCE_AUTH',
  'location-tracking': 'BYPASS_LOCATION_AUTH',
  'tree-details': 'BYPASS_TREE_DETAILS_AUTH',
};

export function isAuthBypassedForTab(tabId) {
  const flagKey = TAB_FLAG_MAP[tabId];
  return flagKey ? Boolean(DEV_FLAGS[flagKey]) : false;
}
