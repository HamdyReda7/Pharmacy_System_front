/**
 * Shared formatting and status-mapping helpers for Admin Delivery Orders.
 */

export function formatDeliveryOrderDate(dateStr, isRTL, withTime = false) {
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

export function formatDeliveryOrderMoney(val, currencyLabel) {
  if (val === null || val === undefined || val === "") return "—";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return `${num.toFixed(2)} ${currencyLabel}`;
}

const DELIVERY_ORDER_STATUS_MAP = {
  pending: { key: "deliveryOrdersPage.statusPending", badgeClass: "pending" },
  invoiced: { key: "deliveryOrdersPage.statusInvoiced", badgeClass: "invoiced" },
  confirmed: {
    key: "deliveryOrdersPage.statusConfirmed",
    badgeClass: "invoiced",
  },
  processing: {
    key: "deliveryOrdersPage.statusProcessing",
    badgeClass: "processing",
  },
  shipped: {
    key: "deliveryOrdersPage.statusShipped",
    badgeClass: "shipped",
  },
  delivered: {
    key: "deliveryOrdersPage.statusDelivered",
    badgeClass: "delivered",
  },
  cancelled: {
    key: "deliveryOrdersPage.statusCancelled",
    badgeClass: "cancelled",
  },
};

export function getPaymentMethodLabel(method, t) {
  const normalized = String(method || "").toLowerCase();
  if (normalized === "cash_on_delivery") {
    return t("deliveryOrdersPage.paymentCashOnDelivery");
  }
  return method ? String(method).replace(/_/g, " ") : "—";
}

export function getDeliveryOrderStatusMeta(status, t) {
  const normalized = String(status || "").toLowerCase();
  const mapped = DELIVERY_ORDER_STATUS_MAP[normalized];
  if (mapped) {
    return { label: t(mapped.key), badgeClass: mapped.badgeClass };
  }
  return {
    label: status ? String(status).replace(/_/g, " ") : "—",
    badgeClass: "neutral",
  };
}

export function getDeliveryDiscountTypeLabel(discountType, t) {
  const normalized = String(discountType || "").toLowerCase();
  if (!normalized || normalized === "none") {
    return t("deliveryOrdersPage.discountNone");
  }
  if (normalized === "percentage" || normalized === "percent") {
    return t("deliveryOrdersPage.discountPercentage");
  }
  if (normalized === "fixed" || normalized === "amount") {
    return t("deliveryOrdersPage.discountFixed");
  }
  return String(discountType).replace(/_/g, " ");
}
