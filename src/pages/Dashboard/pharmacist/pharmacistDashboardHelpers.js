/**
 * Pure aggregation & alert computation helpers for Pharmacist Dashboard.
 * Every metric is derived strictly from real API records without mock values.
 */

import {
  getProductTotalQuantity,
  indexBatchesByProduct,
} from "./Products/pharmacistInventoryHelpers.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRING_SOON_DAYS = 30;

export const computeOrderStats = (orders = []) => {
  const stats = {
    total: orders.length,
    pending: 0,
    inProgress: 0,
    delivered: 0,
    cancelled: 0,
  };

  orders.forEach((order) => {
    const st = String(order?.status || "").trim().toLowerCase();
    if (st === "pending") {
      stats.pending += 1;
    } else if (
      st === "invoiced" ||
      st === "confirmed" ||
      st === "processing" ||
      st === "shipped"
    ) {
      stats.inProgress += 1;
    } else if (st === "delivered") {
      stats.delivered += 1;
    } else if (st === "cancelled" || st === "rejected") {
      stats.cancelled += 1;
    }
  });

  return stats;
};

export const computePrescriptionStats = (prescriptions = []) => {
  const stats = {
    total: prescriptions.length,
    pending: 0,
    confirmed: 0,
    delivered: 0,
    cancelled: 0,
  };

  prescriptions.forEach((rx) => {
    const st = String(rx?.status || "").trim().toLowerCase();
    if (st === "pending") {
      stats.pending += 1;
    } else if (st === "confirmed") {
      stats.confirmed += 1;
    } else if (st === "delivered") {
      stats.delivered += 1;
    } else if (st === "cancelled") {
      stats.cancelled += 1;
    }
  });

  return stats;
};

export const computeProductInventoryStats = (products = [], batches = []) => {
  const hasBatchArray = Array.isArray(batches);
  const batchesIndex = indexBatchesByProduct(hasBatchArray ? batches : []);

  const stats = {
    total: products.length,
    active: 0,
    inactive: 0,
    lowStock: 0,
    outOfStock: 0,
  };

  const enrichedProducts = products.map((product) => {
    const isActive =
      product?.status === "active" || product?.is_active === true;
    if (isActive) stats.active += 1;
    else stats.inactive += 1;

    const currentQuantity = getProductTotalQuantity({
      product,
      batchesIndex,
      batchesLoaded: hasBatchArray,
    });

    const minStockLevel = Number(product?.min_stock_level) || 0;
    const isOutOfStock = currentQuantity <= 0;
    const isLowStock =
      !isOutOfStock && minStockLevel > 0 && currentQuantity <= minStockLevel;

    if (isOutOfStock) stats.outOfStock += 1;
    else if (isLowStock) stats.lowStock += 1;

    return {
      ...product,
      computed_quantity: currentQuantity,
      computed_min_stock: minStockLevel,
      is_out_of_stock: isOutOfStock,
      is_low_stock: isLowStock,
    };
  });

  return {
    ...stats,
    enrichedProducts,
  };
};

export const getRecentSortedItems = (items = [], limit = 5) => {
  return [...items]
    .sort((a, b) => {
      const timeA = new Date(a?.created_at || 0).getTime() || 0;
      const timeB = new Date(b?.created_at || 0).getTime() || 0;
      if (timeB !== timeA) return timeB - timeA;
      return (Number(b?.id) || 0) - (Number(a?.id) || 0);
    })
    .slice(0, limit);
};

export const buildInventoryAlerts = (
  enrichedProducts = [],
  batches = [],
  referenceDate = new Date()
) => {
  const outOfStockAlerts = enrichedProducts
    .filter((p) => p.is_out_of_stock)
    .map((p) => ({
      alertType: "out_of_stock",
      product: p,
      currentQuantity: p.computed_quantity,
      minStockLevel: p.computed_min_stock,
    }));

  const lowStockAlerts = enrichedProducts
    .filter((p) => p.is_low_stock)
    .map((p) => ({
      alertType: "low_stock",
      product: p,
      currentQuantity: p.computed_quantity,
      minStockLevel: p.computed_min_stock,
    }));

  const nowMs = referenceDate.getTime();
  const soonThresholdMs = nowMs + EXPIRING_SOON_DAYS * DAY_MS;

  const productMap = {};
  enrichedProducts.forEach((p) => {
    if (p?.id != null) productMap[p.id] = p;
  });

  const expiryAlerts = [];
  batches.forEach((batch) => {
    const qty = Number(batch?.current_quantity) || 0;
    const expiryTime = batch?.expiry_date
      ? new Date(batch.expiry_date).getTime()
      : NaN;
    const isExpiredFlag = batch?.is_expired === true;
    const isExpiredByDate =
      !Number.isNaN(expiryTime) && expiryTime < nowMs && qty > 0;
    const isExpired = (isExpiredFlag && qty > 0) || isExpiredByDate;
    const isExpiringSoon =
      !isExpired &&
      qty > 0 &&
      !Number.isNaN(expiryTime) &&
      expiryTime >= nowMs &&
      expiryTime <= soonThresholdMs;

    if (!isExpired && !isExpiringSoon) return;

    const pid = batch?.product_id ?? batch?.product?.id;
    const resolvedProduct = productMap[pid] || batch?.product || null;

    expiryAlerts.push({
      alertType: isExpired ? "expired" : "expiring_soon",
      batch,
      product: resolvedProduct,
      productId: pid,
      currentQuantity: qty,
      expiryDate: batch?.expiry_date || null,
      daysRemaining: !Number.isNaN(expiryTime)
        ? Math.ceil((expiryTime - nowMs) / DAY_MS)
        : null,
    });
  });

  expiryAlerts.sort((a, b) => {
    if (a.alertType !== b.alertType) {
      return a.alertType === "expired" ? -1 : 1;
    }
    const ta = new Date(a.expiryDate || 0).getTime() || 0;
    const tb = new Date(b.expiryDate || 0).getTime() || 0;
    return ta - tb;
  });

  return {
    outOfStockAlerts,
    lowStockAlerts,
    expiryAlerts,
  };
};

export const buildOrdersTrendSeries = (
  orders = [],
  days = 7,
  isRTL = true,
  referenceDate = new Date()
) => {
  const safeDays = Math.max(1, Number(days) || 7);
  const endDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  );
  const startCurrentMs = endDay.getTime() - safeDays * DAY_MS + 1;
  const startPrevMs = startCurrentMs - safeDays * DAY_MS;

  const buckets = [];
  const bucketMap = {};

  for (let i = safeDays - 1; i >= 0; i -= 1) {
    const d = new Date(endDay.getTime() - i * DAY_MS);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const dateKey = `${yyyy}-${mm}-${dd}`;
    const label = d.toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
      month: "short",
      day: "numeric",
    });

    const entry = {
      dateKey,
      label,
      total: 0,
      delivered: 0,
    };
    buckets.push(entry);
    bucketMap[dateKey] = entry;
  }

  let currentPeriodTotal = 0;
  let previousPeriodTotal = 0;

  orders.forEach((order) => {
    if (!order?.created_at) return;
    const d = new Date(order.created_at);
    const ts = d.getTime();
    if (Number.isNaN(ts)) return;

    if (ts >= startCurrentMs && ts <= endDay.getTime()) {
      currentPeriodTotal += 1;
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const key = `${yyyy}-${mm}-${dd}`;
      if (bucketMap[key]) {
        bucketMap[key].total += 1;
        if (String(order.status || "").toLowerCase() === "delivered") {
          bucketMap[key].delivered += 1;
        }
      }
    } else if (ts >= startPrevMs && ts < startCurrentMs) {
      previousPeriodTotal += 1;
    }
  });

  const deltaPercent =
    previousPeriodTotal > 0
      ? Math.round(
          ((currentPeriodTotal - previousPeriodTotal) / previousPeriodTotal) *
            100
        )
      : currentPeriodTotal > 0
      ? 100
      : 0;

  return {
    buckets,
    currentPeriodTotal,
    previousPeriodTotal,
    deltaPercent,
  };
};
