export const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    subtitle: 'Global plantation metrics, survival health, and care progress.',
    requiresAuth: false,
    icon: `<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zm10-18v6h8V3h-8z"/></svg>`,
  },
  {
    id: 'register-tree',
    label: 'Register a Tree',
    subtitle: 'Add a newly planted tree under your personal account.',
    requiresAuth: true,
    icon: `<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>`,
  },
  {
    id: 'maintenance-tracking',
    label: 'Maintenance Tracking',
    subtitle: 'Log watering, fertilizing, pruning, and care for your trees.',
    requiresAuth: true,
    icon: `<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>`,
  },
  {
    id: 'location-tracking',
    label: 'Location Tracking',
    subtitle: 'View and manage GPS coordinates and zones for your planted trees.',
    requiresAuth: true,
    icon: `<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>`,
  },
  {
    id: 'tree-details',
    label: 'Tree Details & History',
    subtitle: 'Inspect your individual tree profiles and maintenance timelines.',
    requiresAuth: true,
    icon: `<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 22v-8m0 0c-3.5 0-6-2.5-6-6 0-2.5 1.8-4.8 4-5.6C10.6 2.1 11.3 2 12 2s1.4.1 2 .4c2.2.8 4 3.1 4 5.6 0 3.5-2.5 6-6 6z"/></svg>`,
  },
];
