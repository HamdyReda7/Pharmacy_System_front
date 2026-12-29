/**
 * Pure date-range, active-sale filtering, and batch-based COGS/Net Profit helpers
 * for the Admin Dashboard (`Home` / `Dashboard.jsx`).
 */

import { getSalesReturnPriceSnapshot } from "../../cashier/SalesReturns/cashierSalesReturnHelpers.js";

const EXCLUDED_INVOICE_STATUSES = new Set([
  "cancelled",
  "canceled",
  "void",
  "draft",
  "rejected",
  "refunded",
]);

const APPROVED_RETURN_STATUSES = new Set([
  "approved",
  "completed",
  "confirmed",
]);

const toStrictNonNegativeNumber = (val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "boolean") return null;
  const trimmed = typeof val === "string" ? val.trim() : val;
  if (trimmed === "") return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
};

const toPositiveNumber = (val) => {
  const num = toStrictNonNegativeNumber(val);
  return num !== null && num > 0 ? num : 0;
};

export function getLocalTodayValue(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthValue(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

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

export function getDateRangeBounds(selectedMonth, fromDate, toDate) {
  if (selectedMonth) {
    const parts = String(selectedMonth).split("-").map(Number);
    const [y, m] = parts;
    if (y && m) {
      const start = new Date(y, m - 1, 1, 0, 0, 0, 0).getTime();
      const end = new Date(y, m, 0, 23, 59, 59, 999).getTime();
      return { start, end };
    }
  }

  const parseDate = (str, isEnd) => {
    if (!str) return null;
    const parts = String(str).split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    const [y, m, d] = parts;
    return isEnd
      ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime()
      : new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
  };

  return {
    start: parseDate(fromDate, false),
    end: parseDate(toDate, true),
  };
}

export function isWithinRange(dateStr, start, end) {
  if (start === null && end === null) return true;
  if (!dateStr) return false;
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return false;
  if (start !== null && ts < start) return false;
  if (end !== null && ts > end) return false;
  return true;
}

export function isActiveSaleInvoice(invoice) {
  if (!invoice || typeof invoice !== "object") return false;
  if (invoice.deleted_at) return false;
  const status = String(invoice.status || "").trim().toLowerCase();
  const paymentStatus = String(invoice.payment_status || "")
    .trim()
    .toLowerCase();
  if (EXCLUDED_INVOICE_STATUSES.has(status)) return false;
  if (paymentStatus === "refunded") return false;
  return true;
}

export function getInvoiceBatchAllocations(item) {
  if (!item || typeof item !== "object") return [];
  if (Array.isArray(item.batches)) return item.batches;
  if (Array.isArray(item.invoice_item_batches)) return item.invoice_item_batches;
  if (Array.isArray(item.return_item_batches)) return item.return_item_batches;
  if (Array.isArray(item.sales_return_item_batches)) {
    return item.sales_return_item_batches;
  }
  if (Array.isArray(item.batch_allocations)) return item.batch_allocations;
  if (Array.isArray(item.allocations)) return item.allocations;
  return [];
}

export function salesReturnNeedsHydration(salesReturn) {
  if (!salesReturn || typeof salesReturn !== "object") return false;
  const status = String(salesReturn.status || "").trim().toLowerCase();
  if (!APPROVED_RETURN_STATUSES.has(status)) return false;
  return !Array.isArray(salesReturn.items);
}

export function indexSalesReturnMovements(stockMovements = []) {
  const byReturnId = new Map();
  if (!Array.isArray(stockMovements)) return byReturnId;

  stockMovements.forEach((mov) => {
    if (!mov || typeof mov !== "object") return;
    const type = String(mov.movement_type || "").trim().toLowerCase();
    const refType = String(mov.reference_type || "").trim().toLowerCase();
    const isReturnMovement =
      type === "sales_return" ||
      type === "return" ||
      type === "return_in" ||
      type === "sales_return_in" ||
      type === "customer_return" ||
      type.includes("sales_return") ||
      refType.includes("sales_return") ||
      refType.includes("salesreturn") ||
      refType.includes("return");
    if (!isReturnMovement) return;
    if (mov.reference_id === undefined || mov.reference_id === null) return;

    const key = String(mov.reference_id);
    if (!byReturnId.has(key)) {
      byReturnId.set(key, []);
    }
    byReturnId.get(key).push(mov);
  });

  return byReturnId;
}

export function invoiceNeedsHydration(invoice) {
  if (!isActiveSaleInvoice(invoice)) return false;
  if (!Array.isArray(invoice.items)) return true;
  if (invoice.items.length === 0) return false;

  return invoice.items.some((item) => {
    const qty = toPositiveNumber(item?.quantity);
    if (qty <= 0) return false;
    const hasAllocField =
      Array.isArray(item?.batches) ||
      Array.isArray(item?.invoice_item_batches) ||
      Array.isArray(item?.batch_allocations) ||
      Array.isArray(item?.allocations);
    return !hasAllocField;
  });
}

export function buildBatchesCostLookup(batches = []) {
  const byId = new Map();
  const byProductAndNumber = new Map();
  const byNumber = new Map();
  const unambiguousCostByProductId = new Map();
  const singleKnownCostByProductId = new Map();

  if (!Array.isArray(batches)) {
    return {
      byId,
      byProductAndNumber,
      byNumber,
      unambiguousCostByProductId,
      singleKnownCostByProductId,
    };
  }

  batches.forEach((batch) => {
    if (!batch || typeof batch !== "object") return;
    const cost = toStrictNonNegativeNumber(batch.unit_cost);

    if (batch.id !== undefined && batch.id !== null && batch.id !== "") {
      byId.set(String(batch.id), cost);
    }

    const productId = batch.product_id ?? batch.product?.id;
    if (productId !== undefined && productId !== null && productId !== "") {
      const pidKey = String(productId);
      if (cost === null) {
        unambiguousCostByProductId.set(pidKey, null);
      } else {
        if (!unambiguousCostByProductId.has(pidKey)) {
          unambiguousCostByProductId.set(pidKey, cost);
        } else if (unambiguousCostByProductId.get(pidKey) !== cost) {
          // Multiple batches with different unit_cost values => ambiguous without batch allocation
          unambiguousCostByProductId.set(pidKey, null);
        }

        if (!singleKnownCostByProductId.has(pidKey)) {
          singleKnownCostByProductId.set(pidKey, cost);
        } else if (singleKnownCostByProductId.get(pidKey) !== cost) {
          singleKnownCostByProductId.set(pidKey, null);
        }
      }
    }

    const batchNumber = String(batch.batch_number || "")
      .trim()
      .toLowerCase();
    if (!batchNumber) return;

    if (productId !== undefined && productId !== null && productId !== "") {
      const compositeKey = `${String(productId)}::${batchNumber}`;
      byProductAndNumber.set(compositeKey, cost);
    }

    if (!byNumber.has(batchNumber)) {
      byNumber.set(batchNumber, cost);
    } else if (byNumber.get(batchNumber) !== cost) {
      // Ambiguous batch number across multiple batches with different costs
      byNumber.set(batchNumber, undefined);
    }
  });

  return { byId, byProductAndNumber, byNumber, unambiguousCostByProductId };
}

function resolveBatchUnitCost(alloc, itemProductId, batchesLookup) {
  if (!alloc || typeof alloc !== "object") return null;

  const direct = toStrictNonNegativeNumber(alloc.unit_cost);
  if (direct !== null) return direct;

  const nestedBatchCost = toStrictNonNegativeNumber(
    alloc.batch?.unit_cost ?? alloc.product_batch?.unit_cost
  );
  if (nestedBatchCost !== null) return nestedBatchCost;

  if (!batchesLookup) return null;

  const batchId =
    alloc.batch_id ??
    alloc.product_batch_id ??
    alloc.batch?.id ??
    alloc.product_batch?.id;
  if (batchId !== undefined && batchId !== null && batchId !== "") {
    if (batchesLookup.byId.has(String(batchId))) {
      return batchesLookup.byId.get(String(batchId));
    }
  }

  const batchNumber = String(
    alloc.batch_number ??
      alloc.batch?.batch_number ??
      alloc.product_batch?.batch_number ??
      ""
  )
    .trim()
    .toLowerCase();

  if (batchNumber) {
    if (
      itemProductId !== undefined &&
      itemProductId !== null &&
      itemProductId !== ""
    ) {
      const compositeKey = `${String(itemProductId)}::${batchNumber}`;
      if (batchesLookup.byProductAndNumber.has(compositeKey)) {
        return batchesLookup.byProductAndNumber.get(compositeKey);
      }
    }
    if (batchesLookup.byNumber.has(batchNumber)) {
      const candidate = batchesLookup.byNumber.get(batchNumber);
      if (candidate !== undefined) return candidate;
    }
  }

  return null;
}

export function resolveInvoiceNetSales(invoice) {
  const shipping =
    toStrictNonNegativeNumber(invoice?.shipping_fee) ??
    toStrictNonNegativeNumber(invoice?.delivery_order?.shipping_fee) ??
    0;

  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const itemsSubtotal = items.reduce((sum, item) => {
    const explicitLine = toStrictNonNegativeNumber(item?.line_total);
    if (explicitLine !== null) return sum + explicitLine;
    const unitPrice = toStrictNonNegativeNumber(item?.unit_price) ?? 0;
    const qty = toPositiveNumber(item?.quantity);
    const itemDiscount = toStrictNonNegativeNumber(item?.discount_amount) ?? 0;
    return sum + Math.max(0, unitPrice * qty - itemDiscount);
  }, 0);

  const hasSubtotal = toStrictNonNegativeNumber(invoice?.subtotal) !== null;
  if (hasSubtotal || items.length > 0) {
    const subtotal = toStrictNonNegativeNumber(invoice?.subtotal) ?? itemsSubtotal;
    const discount = toStrictNonNegativeNumber(invoice?.discount_amount) ?? 0;
    const tax = toStrictNonNegativeNumber(invoice?.tax_amount) ?? 0;
    return Math.max(0, subtotal - discount) + tax;
  }

  const explicitTotal = toStrictNonNegativeNumber(invoice?.total_amount);
  if (explicitTotal !== null) {
    return Math.max(0, explicitTotal - shipping);
  }

  return 0;
}

function resolveSavedReturnItemLineTotal(item, snapshotPricesByProductId = null) {
  if (!item || typeof item !== "object") return null;

  const explicitLine = toStrictNonNegativeNumber(
    item.refund_amount ?? item.line_total ?? item.total_amount
  );
  if (explicitLine !== null) return explicitLine;

  // Use ONLY the frozen selling price persisted on the return item record or creation-time snapshot,
  // never falling back to current product catalog prices (`item.product?.final_price` / `selling_price`).
  const savedUnitPrice = toStrictNonNegativeNumber(
    item.final_price ??
      item.final_unit_price ??
      item.unit_price_after_discount ??
      item.selling_price_at_return ??
      item.unit_price_at_return ??
      item.unit_price
  );
  const qty = toPositiveNumber(item.quantity);
  if (savedUnitPrice !== null && qty > 0) {
    return savedUnitPrice * qty;
  }

  const productId = item.product_id ?? item.product?.id;
  if (
    snapshotPricesByProductId &&
    productId !== undefined &&
    productId !== null &&
    snapshotPricesByProductId.has(String(productId))
  ) {
    const snapPrice = snapshotPricesByProductId.get(String(productId));
    if (snapPrice !== null && qty > 0) {
      return snapPrice * qty;
    }
  }

  return null;
}

function resolveSnapshotForReturn(salesReturn, snapshotOverrideMap, storage) {
  if (!salesReturn) return null;
  if (snapshotOverrideMap) {
    if (
      salesReturn.id !== undefined &&
      salesReturn.id !== null &&
      snapshotOverrideMap.has(`id:${String(salesReturn.id)}`)
    ) {
      return snapshotOverrideMap.get(`id:${String(salesReturn.id)}`);
    }
    if (
      salesReturn.return_number &&
      snapshotOverrideMap.has(`num:${String(salesReturn.return_number).trim()}`)
    ) {
      return snapshotOverrideMap.get(
        `num:${String(salesReturn.return_number).trim()}`
      );
    }
  }
  return getSalesReturnPriceSnapshot(salesReturn, storage);
}

function resolveReturnFinancialAdjustments(
  salesReturn,
  batchesLookup,
  returnMovementsByReturnId,
  snapshotOverrideMap,
  storage,
  soldCostByProductId = null
) {
  const returnStatus = String(salesReturn?.status || "").trim().toLowerCase();
  if (!APPROVED_RETURN_STATUSES.has(returnStatus)) {
    return {
      isApproved: false,
      refundAmount: 0,
      returnedCost: 0,
      unknownCostUnits: 0,
      hasFinancialLink: false,
    };
  }

  const snapshot = resolveSnapshotForReturn(
    salesReturn,
    snapshotOverrideMap,
    storage
  );
  const snapshotPricesByProductId = new Map();
  if (Array.isArray(snapshot?.items)) {
    snapshot.items.forEach((snapIt) => {
      const price = toStrictNonNegativeNumber(snapIt?.final_price);
      if (snapIt?.product_id !== undefined && snapIt?.product_id !== null && price !== null) {
        snapshotPricesByProductId.set(String(snapIt.product_id), price);
      }
    });
  }

  const rawItems = Array.isArray(salesReturn?.items) ? salesReturn.items : [];
  const items =
    rawItems.length > 0
      ? rawItems
      : Array.isArray(snapshot?.items)
      ? snapshot.items
      : [];

  const explicitTotal = toStrictNonNegativeNumber(
    salesReturn?.refund_amount ?? salesReturn?.total_amount
  );

  let derivedItemsTotal = null;
  if (explicitTotal === null && items.length > 0) {
    let sum = 0;
    let allPriced = true;
    items.forEach((it) => {
      const qty = toPositiveNumber(it?.quantity);
      if (qty <= 0) return;
      const lineTotal = resolveSavedReturnItemLineTotal(
        it,
        snapshotPricesByProductId
      );
      if (lineTotal !== null) {
        sum += lineTotal;
      } else {
        allPriced = false;
      }
    });
    if (allPriced) {
      derivedItemsTotal = sum;
    }
  }

  const refundAmount = explicitTotal ?? derivedItemsTotal ?? 0;
  const hasFinancialLink =
    explicitTotal !== null || derivedItemsTotal !== null;

  let returnedCost = 0;
  let unknownCostUnits = 0;

  if (items.length > 0) {
    items.forEach((it) => {
      const qty = toPositiveNumber(it?.quantity);
      if (qty <= 0) return;
      const productId = it?.product_id ?? it?.product?.id;
      const allocs = getInvoiceBatchAllocations(it);

      if (allocs.length > 0) {
        let allocatedQty = 0;
        allocs.forEach((alloc) => {
          const allocQty = toPositiveNumber(
            alloc?.quantity ?? alloc?.returned_quantity ?? alloc?.qty
          );
          if (allocQty <= 0) return;
          allocatedQty += allocQty;
          const unitCost = resolveBatchUnitCost(alloc, productId, batchesLookup);
          if (unitCost !== null) {
            returnedCost += allocQty * unitCost;
          } else {
            unknownCostUnits += allocQty;
          }
        });
        if (allocatedQty < qty) {
          unknownCostUnits += qty - allocatedQty;
        }
        return;
      }

      // Check direct batch/cost persisted on the return item itself
      const directCost = toStrictNonNegativeNumber(it?.unit_cost);
      if (directCost !== null) {
        returnedCost += qty * directCost;
        return;
      }
      const directBatchId =
        it?.batch_id ?? it?.product_batch_id ?? it?.batch?.id;
      if (directBatchId || it?.batch_number) {
        const resolved = resolveBatchUnitCost(
          {
            batch_id: directBatchId,
            batch: it?.batch,
            batch_number: it?.batch_number,
            unit_cost: it?.batch?.unit_cost,
          },
          productId,
          batchesLookup
        );
        if (resolved !== null) {
          returnedCost += qty * resolved;
          return;
        }
      }

      // Check matching stock movements for this return + product if available
      const movements =
        salesReturn?.id !== undefined && salesReturn?.id !== null
          ? returnMovementsByReturnId?.get(String(salesReturn.id)) || []
          : [];
      const matchingMovs = movements.filter((m) => {
        const movProdId = m?.product_id ?? m?.product?.id ?? m?.batch?.product_id;
        return (
          productId !== undefined &&
          productId !== null &&
          movProdId !== undefined &&
          movProdId !== null &&
          String(movProdId) === String(productId)
        );
      });

      if (matchingMovs.length > 0) {
        let movQty = 0;
        matchingMovs.forEach((m) => {
          const absQty = Math.abs(Number(m?.quantity_change) || 0);
          if (absQty <= 0) return;
          movQty += absQty;
          const movCost = resolveBatchUnitCost(
            {
              batch_id: m?.batch_id ?? m?.batch?.id,
              batch: m?.batch,
              batch_number: m?.batch_number ?? m?.batch?.batch_number,
              unit_cost: m?.unit_cost ?? m?.batch?.unit_cost,
            },
            productId,
            batchesLookup
          );
          if (movCost !== null) {
            returnedCost += absQty * movCost;
          } else {
            unknownCostUnits += absQty;
          }
        });
        if (movQty < qty) {
          unknownCostUnits += qty - movQty;
        }
        return;
      }

      // Fallback when all priced ProductBatch records for this product share one exact unit_cost
      if (productId !== undefined && productId !== null) {
        const pidKey = String(productId);
        const unambiguousCost =
          batchesLookup?.unambiguousCostByProductId?.get(pidKey) ??
          batchesLookup?.singleKnownCostByProductId?.get(pidKey);
        if (unambiguousCost !== null && unambiguousCost !== undefined) {
          returnedCost += qty * unambiguousCost;
          return;
        }

        // Fallback to actual known sold batch cost (weighted average) for this product in the period
        const soldStats = soldCostByProductId?.get(pidKey);
        if (soldStats && soldStats.qty > 0 && soldStats.cost >= 0) {
          returnedCost += qty * (soldStats.cost / soldStats.qty);
          return;
        }
      }

      // Never assume cost = 0 when return cost is truly unknown
      if (hasFinancialLink) {
        unknownCostUnits += qty;
      }
    });
  } else if (hasFinancialLink && refundAmount > 0) {
    const totalReturnedQty = toPositiveNumber(
      salesReturn?.total_returned_quantity
    );
    unknownCostUnits += totalReturnedQty > 0 ? totalReturnedQty : 1;
  }

  return {
    isApproved: true,
    refundAmount,
    returnedCost,
    unknownCostUnits,
    hasFinancialLink,
  };
}

/**
 * Computes period financial overview using real batch-level COGS (`invoice_item_batches` + `ProductBatch.unit_cost`).
 * - Excludes cancelled / void / draft / refunded invoices.
 * - Never treats NULL/unknown unit_cost as 0 and never falls back to current purchase/catalog prices.
 * - Marks `hasIncompleteCost: true` (and `netProfit: null`) if any sold item/unit lacks known batch cost.
 */
export function computeDashboardFinancialMetrics({
  invoices = [],
  purchases = [],
  salesReturns = [],
  batches = [],
  batchesLookup = null,
  stockMovements = [],
  returnSnapshotsMap = null,
  storage,
}) {
  const lookup = batchesLookup || buildBatchesCostLookup(batches);
  const returnMovementsByReturnId = indexSalesReturnMovements(stockMovements);
  const seenInvoiceIds = new Set();
  const excludedInvoiceIds = new Set();

  const activeInvoices = [];
  (Array.isArray(invoices) ? invoices : []).forEach((inv) => {
    const hasId = inv?.id !== undefined && inv?.id !== null;
    const idKey = hasId ? String(inv.id) : null;

    if (!isActiveSaleInvoice(inv)) {
      if (idKey) excludedInvoiceIds.add(idKey);
      return;
    }
    if (idKey) {
      if (seenInvoiceIds.has(idKey)) return;
      seenInvoiceIds.add(idKey);
    }
    activeInvoices.push(inv);
  });

  let grossSales = 0;
  let totalPaid = 0;
  let totalKnownCogs = 0;
  let knownCostUnits = 0;
  let unknownCostUnits = 0;
  let unknownCostInvoicesCount = 0;
  const soldCostByProductId = new Map();

  const recordSoldProductCost = (productId, qty, costTotal) => {
    if (productId === undefined || productId === null || productId === "" || qty <= 0) {
      return;
    }
    const pidKey = String(productId);
    const prev = soldCostByProductId.get(pidKey) || { qty: 0, cost: 0 };
    soldCostByProductId.set(pidKey, {
      qty: prev.qty + qty,
      cost: prev.cost + costTotal,
    });
  };

  activeInvoices.forEach((inv) => {
    const invoiceSales = resolveInvoiceNetSales(inv);
    grossSales += invoiceSales;
    totalPaid += toStrictNonNegativeNumber(inv.paid_amount) ?? 0;

    const items = Array.isArray(inv.items) ? inv.items : [];
    if (items.length === 0) {
      if (invoiceSales > 0) {
        unknownCostInvoicesCount += 1;
      }
      return;
    }

    let invoiceHasUnknown = false;

    items.forEach((item) => {
      const soldQty = toPositiveNumber(item?.quantity);
      if (soldQty <= 0) return;

      const productId = item?.product_id ?? item?.product?.id;
      const allocations = getInvoiceBatchAllocations(item);

      if (allocations.length === 0) {
        // Check if item itself carries a direct batch reference (never fall back to product price)
        const directBatchId = item?.batch_id ?? item?.product_batch_id ?? item?.batch?.id;
        const directBatchCost = directBatchId
          ? resolveBatchUnitCost(
              {
                batch_id: directBatchId,
                batch: item?.batch,
                batch_number: item?.batch_number,
                unit_cost: item?.batch?.unit_cost,
              },
              productId,
              lookup
            )
          : null;

        if (directBatchCost !== null) {
          const lineCost = soldQty * directBatchCost;
          totalKnownCogs += lineCost;
          knownCostUnits += soldQty;
          recordSoldProductCost(productId, soldQty, lineCost);
        } else {
          unknownCostUnits += soldQty;
          invoiceHasUnknown = true;
        }
        return;
      }

      let allocatedQty = 0;
      allocations.forEach((alloc) => {
        const pulledQty = toPositiveNumber(
          alloc?.quantity ?? alloc?.pulled_quantity ?? alloc?.deducted_quantity ?? alloc?.qty
        );
        if (pulledQty <= 0) return;
        allocatedQty += pulledQty;

        const unitCost = resolveBatchUnitCost(alloc, productId, lookup);
        if (unitCost === null) {
          unknownCostUnits += pulledQty;
          invoiceHasUnknown = true;
        } else {
          const lineCost = pulledQty * unitCost;
          totalKnownCogs += lineCost;
          knownCostUnits += pulledQty;
          recordSoldProductCost(productId, pulledQty, lineCost);
        }
      });

      if (allocatedQty < soldQty) {
        unknownCostUnits += soldQty - allocatedQty;
        invoiceHasUnknown = true;
      }
    });

    if (invoiceHasUnknown) {
      unknownCostInvoicesCount += 1;
    }
  });

  // Handle approved sales returns (never double-count already-refunded/cancelled invoices or duplicate return IDs)
  const seenReturnIds = new Set();
  let approvedReturnsRefund = 0;
  let approvedReturnsCost = 0;
  let unknownReturnCostUnits = 0;
  let unlinkedReturnsCount = 0;
  let totalReturnedUnits = 0;
  let uniqueReturnsCount = 0;

  (Array.isArray(salesReturns) ? salesReturns : []).forEach((ret) => {
    if (ret?.id !== undefined && ret?.id !== null) {
      const retKey = String(ret.id);
      if (seenReturnIds.has(retKey)) return;
      seenReturnIds.add(retKey);
    }

    uniqueReturnsCount += 1;
    totalReturnedUnits += toPositiveNumber(ret?.total_returned_quantity);

    // Skip if return references an invoice already excluded as cancelled/refunded
    if (ret?.invoice_id !== undefined && ret?.invoice_id !== null) {
      const linkedId = String(ret.invoice_id);
      if (excludedInvoiceIds.has(linkedId)) {
        return;
      }
    }

    const adj = resolveReturnFinancialAdjustments(
      ret,
      lookup,
      returnMovementsByReturnId,
      returnSnapshotsMap,
      storage,
      soldCostByProductId
    );
    if (!adj.isApproved) return;

    if (adj.hasFinancialLink) {
      approvedReturnsRefund += adj.refundAmount;
      approvedReturnsCost += adj.returnedCost;
      unknownReturnCostUnits += adj.unknownCostUnits;
    } else if (toPositiveNumber(ret?.total_returned_quantity) > 0) {
      unlinkedReturnsCount += 1;
    }
  });

  const netSales = grossSales - approvedReturnsRefund;
  const netCogs = Math.max(0, totalKnownCogs - approvedReturnsCost);
  const totalPurchases = (Array.isArray(purchases) ? purchases : []).reduce(
    (sum, p) => sum + (toStrictNonNegativeNumber(p?.total_amount) ?? 0),
    0
  );

  const totalUnknownUnits = unknownCostUnits + unknownReturnCostUnits;
  const hasIncompleteCost =
    totalUnknownUnits > 0 || unknownCostInvoicesCount > 0;
  const netProfit = hasIncompleteCost ? null : netSales - netCogs;

  return {
    activeInvoices,
    totalSales: netSales,
    grossSales,
    approvedReturnsRefund,
    totalPaid,
    invoicesCount: activeInvoices.length,
    totalPurchases,
    purchasesCount: Array.isArray(purchases) ? purchases.length : 0,
    totalCogs: netCogs,
    netProfit,
    estimatedProfit: netProfit ?? 0,
    hasIncompleteCost,
    knownCostUnits,
    unknownCostUnits: totalUnknownUnits,
    unknownSaleCostUnits: unknownCostUnits,
    unknownReturnCostUnits,
    unknownCostInvoicesCount,
    returnsCount: uniqueReturnsCount,
    totalReturnedUnits,
    unlinkedReturnsCount,
  };
}
