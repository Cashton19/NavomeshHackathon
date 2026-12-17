/**
 * TODO(DEV-ONLY): Remove or set flags to false before production deployment.
 * Allows direct preview of in-progress views before backend auth is running.
 */
export const DEV_FLAGS = {
  BYPASS_REGISTER_TREE_AUTH: true,
};

export function isAuthBypassedForTab(tabId) {
  return Boolean(DEV_FLAGS.BYPASS_REGISTER_TREE_AUTH && tabId === 'register-tree');
}
