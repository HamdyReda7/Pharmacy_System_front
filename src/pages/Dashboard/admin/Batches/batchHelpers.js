/**
 * Shared formatting and status-mapping helpers for Batches & Stock Movements.
 */

export function formatBatchDate(dateStr, isRTL, withTime = false) {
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

export function formatUnitCost(val, currencyLabel, notSpecifiedLabel) {
  if (val === null || val === undefined || val === "") {
    return notSpecifiedLabel;
  }
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return `${num.toFixed(2)} ${currencyLabel}`;
}

export function getLocalizedProductName(product, isRTL) {
  if (!product) return "—";
  return isRTL
    ? product.name_ar || product.name_en || product.name || "—"
    : product.name_en || product.name_ar || product.name || "—";
}

export function getBatchStatusMeta(status, t) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "active") {
    return { label: t("batchesPage.active"), badgeClass: "active" };
  }
  if (normalized === "inactive") {
    return { label: t("batchesPage.inactive"), badgeClass: "inactive" };
  }
  return {
    label: status || t("batchesPage.notSpecified"),
    badgeClass: "neutral",
  };
}

export function getCostStatusMeta(costStatus, t) {
  const normalized = String(costStatus || "").toLowerCase();
  if (normalized === "pending") {
    return { label: t("batchesPage.costPending"), badgeClass: "pending" };
  }
  if (
    normalized === "completed" ||
    normalized === "confirmed" ||
    normalized === "costed"
  ) {
    return { label: t("batchesPage.costCompleted"), badgeClass: "completed" };
  }
  return {
    label: costStatus ? String(costStatus).replace(/_/g, " ") : t("batchesPage.notSpecified"),
    badgeClass: "neutral",
  };
}

const MOVEMENT_TYPE_MAP = {
  purchase: { key: "batchesPage.typePurchase", badgeClass: "purchase" },
  sale: { key: "batchesPage.typeSale", badgeClass: "sale" },
  return: { key: "batchesPage.typeReturn", badgeClass: "return" },
  sales_return: { key: "batchesPage.typeSalesReturn", badgeClass: "return" },
  purchase_return: { key: "batchesPage.typePurchaseReturn", badgeClass: "return" },
  adjustment: { key: "batchesPage.typeAdjustment", badgeClass: "adjustment" },
  manual_adjustment: { key: "batchesPage.typeAdjustment", badgeClass: "adjustment" },
  damage: { key: "batchesPage.typeDamage", badgeClass: "danger" },
  waste: { key: "batchesPage.typeDamage", badgeClass: "danger" },
  expired: { key: "batchesPage.typeExpired", badgeClass: "danger" },
  initial: { key: "batchesPage.typeInitial", badgeClass: "neutral" },
  opening: { key: "batchesPage.typeInitial", badgeClass: "neutral" },
};

export function getMovementTypeMeta(movementType, t) {
  const normalized = String(movementType || "").toLowerCase();
  const mapped = MOVEMENT_TYPE_MAP[normalized];
  if (mapped) {
    return { label: t(mapped.key), badgeClass: mapped.badgeClass };
  }
  return {
    label: movementType
      ? String(movementType).replace(/_/g, " ")
      : t("batchesPage.notSpecified"),
    badgeClass: "neutral",
  };
}
