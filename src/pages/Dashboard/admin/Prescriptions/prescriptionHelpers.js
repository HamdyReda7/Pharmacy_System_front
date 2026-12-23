/**
 * Shared formatting and status-mapping helpers for Admin Prescriptions.
 */

export function formatPrescriptionDate(dateStr, isRTL, withTime = false) {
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

const PRESCRIPTION_STATUS_MAP = {
  pending: { key: "prescriptionsPage.statusPending", badgeClass: "pending" },
  confirmed: {
    key: "prescriptionsPage.statusConfirmed",
    badgeClass: "confirmed",
  },
  completed: {
    key: "prescriptionsPage.statusCompleted",
    badgeClass: "confirmed",
  },
  rejected: {
    key: "prescriptionsPage.statusRejected",
    badgeClass: "cancelled",
  },
  cancelled: {
    key: "prescriptionsPage.statusCancelled",
    badgeClass: "cancelled",
  },
};

export function getPrescriptionStatusMeta(status, t) {
  const normalized = String(status || "").toLowerCase();
  const mapped = PRESCRIPTION_STATUS_MAP[normalized];
  if (mapped) {
    return { label: t(mapped.key), badgeClass: mapped.badgeClass };
  }
  return {
    label: status ? String(status).replace(/_/g, " ") : "—",
    badgeClass: "neutral",
  };
}
