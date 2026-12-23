/**
 * Shared formatting and status-mapping helpers for Admin Offline Sales Invoices.
 */

export function formatInvoiceDate(dateStr, isRTL, withTime = false) {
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

export function formatInvoiceMoney(val, currencyLabel) {
  if (val === null || val === undefined || val === "") return "—";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return `${num.toFixed(2)} ${currencyLabel}`;
}

const PAYMENT_STATUS_MAP = {
  paid: { key: "offlineInvoicesPage.paymentPaid", badgeClass: "paid" },
  unpaid: { key: "offlineInvoicesPage.paymentUnpaid", badgeClass: "unpaid" },
  partial: { key: "offlineInvoicesPage.paymentPartial", badgeClass: "partial" },
  partially_paid: {
    key: "offlineInvoicesPage.paymentPartiallyPaid",
    badgeClass: "partial",
  },
  pending: { key: "offlineInvoicesPage.paymentPending", badgeClass: "pending" },
  refunded: { key: "offlineInvoicesPage.paymentRefunded", badgeClass: "refunded" },
};

export function getPaymentStatusMeta(paymentStatus, t) {
  const normalized = String(paymentStatus || "").toLowerCase();
  const mapped = PAYMENT_STATUS_MAP[normalized];
  if (mapped) {
    return { label: t(mapped.key), badgeClass: mapped.badgeClass };
  }
  return {
    label: paymentStatus ? String(paymentStatus).replace(/_/g, " ") : "—",
    badgeClass: "neutral",
  };
}

const INVOICE_STATUS_MAP = {
  issued: { key: "offlineInvoicesPage.statusIssued", badgeClass: "issued" },
  completed: {
    key: "offlineInvoicesPage.statusCompleted",
    badgeClass: "completed",
  },
  confirmed: {
    key: "offlineInvoicesPage.statusConfirmed",
    badgeClass: "completed",
  },
  draft: { key: "offlineInvoicesPage.statusDraft", badgeClass: "draft" },
  cancelled: {
    key: "offlineInvoicesPage.statusCancelled",
    badgeClass: "cancelled",
  },
  void: { key: "offlineInvoicesPage.statusVoid", badgeClass: "cancelled" },
  refunded: {
    key: "offlineInvoicesPage.statusRefunded",
    badgeClass: "refunded",
  },
};

export function getInvoiceStatusMeta(status, t) {
  const normalized = String(status || "").toLowerCase();
  const mapped = INVOICE_STATUS_MAP[normalized];
  if (mapped) {
    return { label: t(mapped.key), badgeClass: mapped.badgeClass };
  }
  return {
    label: status ? String(status).replace(/_/g, " ") : "—",
    badgeClass: "neutral",
  };
}

export function getInvoiceTypeLabel(invoiceType, t) {
  const normalized = String(invoiceType || "").toLowerCase();
  if (normalized === "offline") return t("offlineInvoicesPage.typeOffline");
  if (normalized === "delivery") return t("offlineInvoicesPage.typeDelivery");
  return invoiceType ? String(invoiceType).replace(/_/g, " ") : "—";
}

export function getDiscountTypeLabel(discountType, t) {
  const normalized = String(discountType || "").toLowerCase();
  if (!normalized || normalized === "none") return t("offlineInvoicesPage.discountNone");
  if (normalized === "percentage" || normalized === "percent") {
    return t("offlineInvoicesPage.discountPercentage");
  }
  if (normalized === "fixed" || normalized === "amount") {
    return t("offlineInvoicesPage.discountFixed");
  }
  return String(discountType).replace(/_/g, " ");
}
