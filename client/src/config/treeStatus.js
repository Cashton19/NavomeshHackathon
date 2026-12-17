export const TREE_STATUS_META = {
  alive: {
    label: 'Alive / Healthy',
    badgeClasses: 'bg-emerald-100 text-emerald-800',
    pinBgClasses: 'bg-emerald-600',
    conditionNote: 'Healthy growth observed; continue routine care.',
  },
  'needs-care': {
    label: 'Alive (Needs Care)',
    badgeClasses: 'bg-amber-100 text-amber-800',
    pinBgClasses: 'bg-amber-500',
    conditionNote: 'Attention needed; schedule watering or pest inspection.',
  },
  dead: {
    label: 'Dead',
    badgeClasses: 'bg-rose-100 text-rose-800',
    pinBgClasses: 'bg-rose-600',
    conditionNote: 'Tree marked dead; flagged for site replacement.',
  },
};

export function getTreeStatusMeta(status) {
  return TREE_STATUS_META[status] || TREE_STATUS_META.alive;
}
