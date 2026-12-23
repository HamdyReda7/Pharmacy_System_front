/**
 * Pure helpers for Storefront Customer Orders (Profile -> My Orders):
 * - Status, payment status, and payment method metadata (always localized via `t`)
 * - Cancel eligibility guard (strictly checks raw API `status === "pending"`)
 * - Safe money & date formatting
 * - API list, pagination, and details response extractors
 */

export const canCancelCustomerOrder = (order) => {
  if (!order || typeof order !== "object") return false;
  return String(order.status || "").trim().toLowerCase() === "pending";
};

export const getOrderStatusMeta = (status, t) => {
  const normalized = String(status || "").trim().toLowerCase();
  switch (normalized) {
    case "pending":
      return {
        key: "pending",
        label: t("orders.statusPending"),
        className: "pending",
      };
    case "confirmed":
      return {
        key: "confirmed",
        label: t("orders.statusConfirmed"),
        className: "confirmed",
      };
    case "processing":
      return {
        key: "processing",
        label: t("orders.statusProcessing"),
        className: "processing",
      };
    case "shipped":
      return {
        key: "shipped",
        label: t("orders.statusShipped"),
        className: "shipped",
      };
    case "delivered":
      return {
        key: "delivered",
        label: t("orders.statusDelivered"),
        className: "delivered",
      };
    case "cancelled":
      return {
        key: "cancelled",
        label: t("orders.statusCancelled"),
        className: "cancelled",
      };
    default:
      return {
        key: normalized || "unknown",
        label: t("orders.statusUnknown"),
        className: "pending",
      };
  }
};

export const getPaymentStatusMeta = (paymentStatus, t) => {
  const normalized = String(paymentStatus || "").trim().toLowerCase();
  if (normalized === "paid") {
    return {
      key: "paid",
      label: t("orders.paymentPaid"),
      className: "paid",
    };
  }
  if (normalized === "unpaid") {
    return {
      key: "unpaid",
      label: t("orders.paymentUnpaid"),
      className: "unpaid",
    };
  }
  return {
    key: normalized || "unknown",
    label: t("orders.paymentUnknown"),
    className: "unpaid",
  };
};

export const getPaymentMethodLabel = (paymentMethod, t) => {
  const normalized = String(paymentMethod || "").trim().toLowerCase();
  if (normalized === "cash_on_delivery") {
    return t("orders.paymentMethodCod");
  }
  return normalized ? t("orders.paymentMethodOther") : "—";
};

export const formatCustomerOrderMoney = (value, currency = "EGP") => {
  const num = Number(value);
  const safeNum = Number.isFinite(num) ? num : 0;
  return `${safeNum.toFixed(2)} ${currency}`;
};

export const formatCustomerOrderDate = (value, language = "ar") => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }
  try {
    return new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(parsed);
  } catch {
    return String(value);
  }
};

export const extractCustomerOrdersList = (resData) => {
  if (!resData) return [];
  if (Array.isArray(resData.data)) return resData.data;
  if (Array.isArray(resData.data?.data)) return resData.data.data;
  if (Array.isArray(resData)) return resData;
  return [];
};

export const extractCustomerOrdersPagination = (
  resData,
  fallbackPage = 1,
  itemsLength = 0
) => {
  const raw = resData?.pagination || resData?.meta || {};
  const currentPage = Math.max(
    1,
    Number(raw.current_page ?? fallbackPage) || 1
  );
  const lastPage = Math.max(1, Number(raw.last_page ?? currentPage) || 1);
  const perPage = Math.max(
    1,
    Number(raw.per_page ?? (itemsLength || 10)) || 10
  );
  const total = Math.max(
    itemsLength,
    Number(raw.total ?? itemsLength) || 0
  );

  return {
    current_page: currentPage,
    last_page: lastPage,
    per_page: perPage,
    total,
  };
};

export const extractCustomerOrderDetails = (resData) => {
  if (!resData || typeof resData !== "object") return null;
  if (
    resData.data &&
    typeof resData.data === "object" &&
    !Array.isArray(resData.data)
  ) {
    if (
      resData.data.data &&
      typeof resData.data.data === "object" &&
      !Array.isArray(resData.data.data)
    ) {
      return resData.data.data;
    }
    return resData.data;
  }
  return resData.id || resData.order_number ? resData : null;
};

export const mergeCancelledOrderState = (order, apiResponse = null) => {
  const returnedOrder = extractCustomerOrderDetails(apiResponse);
  if (
    returnedOrder &&
    returnedOrder.id !== undefined &&
    String(returnedOrder.id) === String(order?.id)
  ) {
    return {
      ...order,
      ...returnedOrder,
      status: returnedOrder.status || "cancelled",
    };
  }
  return {
    ...order,
    status: "cancelled",
  };
};
