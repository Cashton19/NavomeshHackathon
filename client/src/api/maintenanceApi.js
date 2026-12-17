import { getMaintenanceTypeMeta } from '../config/maintenanceTypes.js';
import { getAuthHeaders, getSessionUser } from '../utils/authSession.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const DEV_MAINT_STORAGE_PREFIX = 'tpt_dev_maintenance_';
const PENDING_BOOKING_KEY = 'tpt_pending_stripe_booking';

function getUserScopeKey() {
  const user = getSessionUser();
  return (user?.id || user?.email || 'dev-guest').toLowerCase();
}

export function getLocalPreviewMaintenance() {
  try {
    const raw = localStorage.getItem(`${DEV_MAINT_STORAGE_PREFIX}${getUserScopeKey()}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalPreviewMaintenance(record) {
  const existing = getLocalPreviewMaintenance();
  const entry = {
    ...record,
    _id: record._id || `maint-${Date.now()}`,
    ownerEmail: getSessionUser()?.email || 'dev-guest',
    createdAt: record.createdAt || new Date().toISOString(),
    isLocalPreview: true,
  };
  localStorage.setItem(
    `${DEV_MAINT_STORAGE_PREFIX}${getUserScopeKey()}`,
    JSON.stringify([entry, ...existing])
  );
  return entry;
}

/**
 * Fetch maintenance records for the current user's trees.
 */
export async function fetchMyMaintenance() {
  try {
    const response = await fetch(`${API_BASE}/api/maintenance/mine`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...getAuthHeaders(),
      },
    });

    if (response.ok) {
      const data = await response.json();
      return {
        records: Array.isArray(data) ? data : data.records || data.maintenance || [],
        fromLocalPreview: false,
      };
    }
  } catch {
    // Fall back to local preview list when backend is offline
  }

  return { records: getLocalPreviewMaintenance(), fromLocalPreview: true };
}

/**
 * Record a maintenance activity for a specific tree via POST /api/maintenance.
 */
export async function createMaintenanceLog({ treeId, treeSpecies, activityType, maintenanceDate, notes }) {
  const body = {
    treeId,
    treeSpecies,
    activityType,
    maintenanceDate,
    notes: notes.trim(),
    status: 'completed',
    completed: true,
  };

  try {
    const response = await fetch(`${API_BASE}/api/maintenance`, {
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
      return { record: data.record || data, savedLocally: false };
    }

    if (response.status >= 400 && response.status < 500 && response.status !== 404) {
      throw new Error(data?.message || data?.error || `Failed to save maintenance (${response.status})`);
    }

    return { record: saveLocalPreviewMaintenance(body), savedLocally: true };
  } catch (error) {
    if (error.name === 'TypeError' || /failed to fetch|network/i.test(error.message)) {
      return { record: saveLocalPreviewMaintenance(body), savedLocally: true };
    }
    throw error;
  }
}

/**
 * Create a non-cancellable Stripe Checkout booking session.
 * Redirects to Stripe's hosted URL when backend responds, or to stripe-checkout.html preview if backend is offline.
 */
export async function startMaintenanceStripeBooking({ treeId, treeSpecies, activityTypes, scheduledDate, notes }) {
  const amountCents = activityTypes.reduce(
    (sum, typeId) => sum + getMaintenanceTypeMeta(typeId).priceCents,
    0
  );

  const baseUrl = import.meta.env.BASE_URL || '/';
  const successUrl = new URL(baseUrl, window.location.origin);
  successUrl.searchParams.set('tab', 'maintenance-tracking');
  successUrl.searchParams.set('payment', 'success');

  const returnUrl = new URL(baseUrl, window.location.origin);
  returnUrl.searchParams.set('tab', 'maintenance-tracking');

  const bookingPayload = {
    treeId,
    treeSpecies,
    activityTypes,
    scheduledDate,
    notes: notes.trim(),
    amountCents,
    cancellable: false,
    successUrl: `${successUrl.toString()}&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: returnUrl.toString(),
  };

  try {
    const response = await fetch(`${API_BASE}/api/payments/create-checkout-session`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(bookingPayload),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok && data?.url) {
      window.location.assign(data.url);
      return;
    }

    if (response.status >= 400 && response.status < 500 && response.status !== 404) {
      throw new Error(data?.message || data?.error || `Booking failed (${response.status})`);
    }
  } catch (error) {
    if (error.name !== 'TypeError' && !/failed to fetch|network/i.test(error.message)) {
      throw error;
    }
  }

  // Backend payment route not live yet -> store pending booking & route to Stripe Checkout preview page
  sessionStorage.setItem(PENDING_BOOKING_KEY, JSON.stringify(bookingPayload));
  const checkoutUrl = new URL(`${baseUrl}stripe-checkout.html`, window.location.origin);
  window.location.assign(checkoutUrl.toString());
}

export function getPendingStripeBooking() {
  try {
    const raw = sessionStorage.getItem(PENDING_BOOKING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function confirmLocalStripeBooking() {
  const pending = getPendingStripeBooking();
  if (!pending) {
    throw new Error('No pending maintenance booking found.');
  }

  const createdRecords = pending.activityTypes.map((activityType) =>
    saveLocalPreviewMaintenance({
      treeId: pending.treeId,
      treeSpecies: pending.treeSpecies,
      activityType,
      maintenanceDate: pending.scheduledDate,
      notes: pending.notes,
      status: 'scheduled',
      completed: false,
      paymentStatus: 'paid',
      cancellable: false,
      amountCents: getMaintenanceTypeMeta(activityType).priceCents,
    })
  );

  sessionStorage.removeItem(PENDING_BOOKING_KEY);
  return createdRecords;
}
