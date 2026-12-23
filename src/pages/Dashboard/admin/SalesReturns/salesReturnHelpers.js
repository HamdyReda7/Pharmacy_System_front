/**
 * Shared formatting and status-mapping helpers for Admin Sales Returns.
 */

export function formatSalesReturnDate(dateStr, isRTL, withTime = false) {
  if (!dateStr) return "—";
  try {
    const options = withTime
      ? {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      : {
          year: "numeric",
          month: "short",
          day: "numeric",
        };
    return new Date(dateStr).toLocaleDateString(
      isRTL ? "ar-EG" : "en-US",
      options
    );
  } catch {
    return dateStr;
  }
}

const SALES_RETURN_STATUS_MAP = {
  approved: { key: "salesReturnsPage.statusApproved", badgeClass: "approved" },
  pending: { key: "salesReturnsPage.statusPending", badgeClass: "pending" },
  rejected: { key: "salesReturnsPage.statusRejected", badgeClass: "cancelled" },
  cancelled: {
    key: "salesReturnsPage.statusCancelled",
    badgeClass: "cancelled",
  },
};

export function getSalesReturnStatusMeta(status, t) {
  const normalized = String(status || "").toLowerCase();
  const mapped = SALES_RETURN_STATUS_MAP[normalized];
  if (mapped) {
    return { label: t(mapped.key), badgeClass: mapped.badgeClass };
  }
  return {
    label: status ? String(status).replace(/_/g, " ") : "—",
    badgeClass: "neutral",
  };
}
