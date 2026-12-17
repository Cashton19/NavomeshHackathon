export const MAINTENANCE_TYPES = [
  {
    id: 'watering',
    label: 'Watering',
    priceCents: 1000,
    badgeClasses: 'bg-sky-100 text-sky-800',
    description: 'Deep root hydration and moisture check',
  },
  {
    id: 'fertilization',
    label: 'Fertilization',
    priceCents: 1800,
    badgeClasses: 'bg-emerald-100 text-emerald-800',
    description: 'Organic compost and nutrient enrichment',
  },
  {
    id: 'pruning',
    label: 'Pruning',
    priceCents: 2200,
    badgeClasses: 'bg-amber-100 text-amber-800',
    description: 'Deadwood trimming and canopy shaping',
  },
  {
    id: 'pest-control',
    label: 'Pest control',
    priceCents: 2500,
    badgeClasses: 'bg-rose-100 text-rose-800',
    description: 'Eco-safe inspection and pest treatment',
  },
];

export function getMaintenanceTypeMeta(typeId) {
  return (
    MAINTENANCE_TYPES.find((item) => item.id === typeId) || {
      id: typeId,
      label: typeId,
      priceCents: 0,
      badgeClasses: 'bg-slate-100 text-slate-700',
      description: '',
    }
  );
}

export function formatUsd(cents) {
  return `$${(Number(cents || 0) / 100).toFixed(2)}`;
}
