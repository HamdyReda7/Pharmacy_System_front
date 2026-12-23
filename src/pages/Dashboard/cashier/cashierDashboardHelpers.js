import {
  computeDashboardFinancialMetrics,
  getCurrentMonthValue,
  getDateRangeBounds,
  getLocalTodayValue,
  isWithinRange,
  salesReturnNeedsHydration,
} from "../admin/Dashboard/dashboardProfitHelpers.js";

export {
  getCurrentMonthValue,
  getLocalTodayValue,
  isWithinRange,
  salesReturnNeedsHydration,
};

export const CASHIER_DASHBOARD_PERIODS = {
  TODAY: "today",
  WEEK: "week",
  MONTH: "month",
  CUSTOM: "custom",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a custom date range `{ fromDate, toDate }`.
 * Returns `{ valid: true }` or `{ valid: false, errorKey }`.
 */
export function validateCustomDateRange(fromDate, toDate) {
  const from = String(fromDate || "").trim();
  const to = String(toDate || "").trim();

  if (!from && !to) {
    return { valid: false, errorKey: "dateRangeRequired" };
  }
  if (!from || !ISO_DATE_RE.test(from)) {
    return { valid: false, errorKey: "fromDateRequired" };
  }
  if (!to || !ISO_DATE_RE.test(to)) {
    return { valid: false, errorKey: "toDateRequired" };
  }

  const fromBounds = getDateRangeBounds("", from, from);
  const toBounds = getDateRangeBounds("", to, to);
  if (fromBounds.start === null || toBounds.end === null) {
    return { valid: false, errorKey: "invalidDateRange" };
  }
  if (from > to || fromBounds.start > toBounds.start) {
    return { valid: false, errorKey: "fromAfterToError" };
  }
  return { valid: true, fromDate: from, toDate: to };
}

/**
 * Computes the local week date range (Saturday -> Friday, matching Egypt/MENA pharmacy week).
 * Returns YYYY-MM-DD strings compatible with `getDateRangeBounds`.
 */
export function getCurrentWeekDateRange(now = new Date()) {
  const localNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // JS getDay(): Sunday=0 .. Saturday=6 => days since Saturday = (day + 1) % 7
  const daysSinceSaturday = (localNow.getDay() + 1) % 7;
  const weekStart = new Date(localNow);
  weekStart.setDate(localNow.getDate() - daysSinceSaturday);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  return {
    fromDate: getLocalTodayValue(weekStart),
    toDate: getLocalTodayValue(weekEnd),
  };
}

/**
 * Resolves millisecond bounds `{ start, end }` for `"today" | "week" | "month" | "custom"`
 * using the browser's local timezone (matching Admin Dashboard `dashboardProfitHelpers`).
 */
export function getCashierPeriodBounds(
  period = "today",
  now = new Date(),
  customRange = null
) {
  if (period === CASHIER_DASHBOARD_PERIODS.CUSTOM) {
    const fromDate = String(customRange?.fromDate || "").trim();
    const toDate = String(customRange?.toDate || "").trim();
    if (fromDate && toDate && fromDate <= toDate) {
      return getDateRangeBounds("", fromDate, toDate);
    }
    return { start: null, end: null };
  }
  if (period === CASHIER_DASHBOARD_PERIODS.MONTH) {
    return getDateRangeBounds(getCurrentMonthValue(now), "", "");
  }
  if (period === CASHIER_DASHBOARD_PERIODS.WEEK) {
    const { fromDate, toDate } = getCurrentWeekDateRange(now);
    return getDateRangeBounds("", fromDate, toDate);
  }
  const today = getLocalTodayValue(now);
  return getDateRangeBounds("", today, today);
}

/**
 * Extracts explicit cashier/creator ID from an invoice or sales return record if present.
 * Returns `null` when the API payload does not expose an owner ID field.
 */
export function extractRecordOwnerId(record) {
  if (!record || typeof record !== "object") return null;

  const candidates = [
    record.cashier_id,
    record.cashier?.id,
    record.invoiced_by,
    record.invoiced_by_user?.id,
    record.issued_by,
    record.issued_by_user?.id,
    record.created_by,
    record.created_by_user?.id,
    record.creator?.id,
    record.processed_by,
    record.user_id,
    record.user?.id,
  ];

  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== "" && typeof val !== "object") {
      return String(val);
    }
  }
  return null;
}

/**
 * Checks whether a record belongs to the currently authenticated cashier.
 * - If an explicit owner ID is present on the record, it MUST match `currentUser.id`.
 * - If the API omits owner ID fields, defers to server-side `/api/cashier/*` scoping.
 */
export function belongsToCurrentCashier(record, currentUser) {
  const currentUserId =
    currentUser?.id !== undefined && currentUser?.id !== null && currentUser?.id !== ""
      ? String(currentUser.id)
      : null;

  const ownerId = extractRecordOwnerId(record);
  if (ownerId !== null && currentUserId !== null) {
    return ownerId === currentUserId;
  }
  return true;
}

/**
 * Computes period statistics for the Cashier Dashboard using the EXACT same
 * calculation rules and helper (`computeDashboardFinancialMetrics`) as Admin Dashboard:
 * - Excludes cancelled / void / draft / rejected / refunded invoices.
 * - Deduplicates invoices and sales returns by ID.
 * - Gross sales = sum of active invoice totals (`total_amount` or subtotal-discount+tax+shipping).
 * - Returns count = unique returns in the selected period.
 * - Returns value = sum of approved/completed/confirmed returns using persisted refund/unit price only
 *   (skipping returns linked to already-excluded cancelled/refunded invoices).
 * - Net sales = grossSales - approvedReturnsRefund (never double-counting).
 */
export function computeCashierPeriodMetrics({
  invoices = [],
  salesReturns = [],
  period = CASHIER_DASHBOARD_PERIODS.TODAY,
  customRange = null,
  currentUser = null,
  now = new Date(),
  returnSnapshotsMap = null,
  storage,
}) {
  const { start, end } = getCashierPeriodBounds(period, now, customRange);

  const safeInvoices = Array.isArray(invoices) ? invoices : [];
  const safeReturns = Array.isArray(salesReturns) ? salesReturns : [];

  const invoicesWithOwnerField = safeInvoices.filter(
    (inv) => extractRecordOwnerId(inv) !== null
  ).length;
  const returnsWithOwnerField = safeReturns.filter(
    (ret) => extractRecordOwnerId(ret) !== null
  ).length;

  const scopedInvoices = safeInvoices.filter(
    (inv) =>
      belongsToCurrentCashier(inv, currentUser) &&
      isWithinRange(inv?.issued_at || inv?.created_at, start, end)
  );

  const scopedReturns = safeReturns.filter(
    (ret) =>
      belongsToCurrentCashier(ret, currentUser) &&
      isWithinRange(ret?.created_at, start, end)
  );

  const metrics = computeDashboardFinancialMetrics({
    invoices: scopedInvoices,
    purchases: [],
    salesReturns: scopedReturns,
    batches: [],
    stockMovements: [],
    returnSnapshotsMap,
    storage,
  });

  // Check whether any approved return in this period lacks saved monetary value
  const hasUnlinkedReturns = metrics.unlinkedReturnsCount > 0;

  return {
    period,
    bounds: { start, end },
    invoicesCount: metrics.invoicesCount,
    grossSales: metrics.grossSales,
    totalPaid: metrics.totalPaid,
    returnsCount: metrics.returnsCount,
    totalReturnedUnits: metrics.totalReturnedUnits,
    approvedReturnsRefund: metrics.approvedReturnsRefund,
    netSales: metrics.totalSales,
    unlinkedReturnsCount: metrics.unlinkedReturnsCount,
    hasUnlinkedReturns,
    ownerScope: {
      invoicesHaveOwnerId:
        safeInvoices.length === 0 || invoicesWithOwnerField === safeInvoices.length,
      returnsHaveOwnerId:
        safeReturns.length === 0 || returnsWithOwnerField === safeReturns.length,
    },
  };
}
