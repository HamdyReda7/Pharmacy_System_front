import {
  formatSalesReturnDate,
  getSalesReturnStatusMeta,
} from "../../admin/SalesReturns/salesReturnHelpers.js";
import {
  getCashierProductPrice,
  getLocalizedCatalogProductName,
  normalizeCashierProduct,
} from "../Invoices/cashierInvoiceHelpers.js";

export {
  formatSalesReturnDate,
  getSalesReturnStatusMeta,
  getCashierProductPrice,
  getLocalizedCatalogProductName,
  normalizeCashierProduct,
};

export const SALES_RETURN_PRICE_SNAPSHOTS_KEY =
  "pharmacy_sales_return_price_snapshots_v1";
const MAX_RETURN_SNAPSHOT_ENTRIES = 500;

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    return typeof globalThis !== "undefined" ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

export function buildSalesReturnCreationSnapshotItems({
  items = [],
  productsById = {},
} = {}) {
  const merged = new Map();

  (Array.isArray(items) ? items : []).forEach((it) => {
    const pid = Number(it?.product_id);
    const qty = Number(it?.quantity);
    if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) {
      return;
    }

    const pidKey = String(pid);
    const prod = productsById?.[pidKey] || it?.productFallback || null;
    if (!prod) return;

    const hasExplicitPrice =
      prod.final_price !== undefined && prod.final_price !== null
        ? true
        : prod.unit_price !== undefined && prod.unit_price !== null
        ? true
        : prod.selling_price !== undefined && prod.selling_price !== null;
    if (!hasExplicitPrice) return;

    const unitFinalPrice = getCashierProductPrice(prod);
    if (!Number.isFinite(unitFinalPrice) || unitFinalPrice < 0) return;

    const existing = merged.get(pid);
    if (existing) {
      existing.quantity += qty;
    } else {
      merged.set(pid, {
        product_id: pid,
        quantity: qty,
        final_price: unitFinalPrice,
      });
    }
  });

  return Array.from(merged.values());
}

export function saveSalesReturnPriceSnapshot(
  createdReturn,
  snapshotItems = [],
  explicitStorage
) {
  const storage = resolveStorage(explicitStorage);
  if (!storage || !createdReturn || !Array.isArray(snapshotItems) || snapshotItems.length === 0) {
    return false;
  }

  const returnId =
    createdReturn.id !== undefined && createdReturn.id !== null
      ? String(createdReturn.id)
      : "";
  const returnNumber = createdReturn.return_number
    ? String(createdReturn.return_number).trim()
    : "";
  if (!returnId && !returnNumber) return false;

  const entry = {
    id: returnId || null,
    return_number: returnNumber || null,
    created_at: createdReturn.created_at || new Date().toISOString(),
    items: snapshotItems.map((it) => ({
      product_id: Number(it.product_id),
      quantity: Number(it.quantity),
      final_price: Number(it.final_price),
    })),
  };

  try {
    const raw = storage.getItem(SALES_RETURN_PRICE_SNAPSHOTS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const store = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};

    if (returnId) store[`id:${returnId}`] = entry;
    if (returnNumber) store[`num:${returnNumber}`] = entry;

    const keys = Object.keys(store);
    if (keys.length > MAX_RETURN_SNAPSHOT_ENTRIES) {
      const dropCount = keys.length - MAX_RETURN_SNAPSHOT_ENTRIES;
      keys.slice(0, dropCount).forEach((k) => {
        delete store[k];
      });
    }

    storage.setItem(SALES_RETURN_PRICE_SNAPSHOTS_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function getSalesReturnPriceSnapshot(salesReturn, explicitStorage) {
  if (!salesReturn || typeof salesReturn !== "object") return null;
  const storage = resolveStorage(explicitStorage);
  if (!storage) return null;

  try {
    const raw = storage.getItem(SALES_RETURN_PRICE_SNAPSHOTS_KEY);
    if (!raw) return null;
    const store = JSON.parse(raw);
    if (!store || typeof store !== "object") return null;

    if (salesReturn.id !== undefined && salesReturn.id !== null) {
      const byId = store[`id:${String(salesReturn.id)}`];
      if (byId) return byId;
    }
    if (salesReturn.return_number) {
      const byNum = store[`num:${String(salesReturn.return_number).trim()}`];
      if (byNum) return byNum;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Builds the exact POST /api/cashier/sales-returns payload:
 * - Only `notes` and `items` (`[{ product_id, quantity }]`).
 * - Merges duplicate product IDs by summing positive integer quantities (no stock max cap).
 */
export const buildCreateSalesReturnPayload = ({ notes = "", items = [] } = {}) => {
  const trimmedNotes = String(notes ?? "").trim();
  const mergedByProductId = new Map();

  (Array.isArray(items) ? items : []).forEach((it) => {
    const pid = Number(it?.product_id);
    const qty = Number(it?.quantity);
    if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) {
      return;
    }
    mergedByProductId.set(pid, (mergedByProductId.get(pid) || 0) + qty);
  });

  return {
    notes: trimmedNotes || null,
    items: Array.from(mergedByProductId.entries()).map(
      ([product_id, quantity]) => ({
        product_id,
        quantity,
      })
    ),
  };
};

export const isPlaceholderSalesReturnItem = (item) => {
  if (!item || typeof item !== "object") return false;
  const hasProduct = Boolean(String(item.product_id || "").trim());
  const qty = Number(item.quantity);
  return !hasProduct && (qty === 1 || String(item.quantity ?? "") === "");
};

/**
 * Adds a barcode-scanned or search-selected product to a Cashier sales return.
 * Preserves existing Sales Returns rules:
 * - No stock maximum cap (returns restock inventory on the server)
 * - Merges duplicate product by incrementing its existing row quantity
 * - Replaces a single empty placeholder row cleanly
 */
export const applyScannedSalesReturnProduct = ({
  items = [],
  product,
  createEmptyItemFn,
}) => {
  const list = Array.isArray(items) ? items : [];
  if (!product || product.id === undefined || product.id === null) {
    return { status: "invalid_product", items: list };
  }

  const pid = String(product.id).trim();
  if (!pid) {
    return { status: "invalid_product", items: list };
  }

  const existingIndex = list.findIndex(
    (it) => String(it?.product_id || "").trim() === pid
  );

  if (existingIndex !== -1) {
    const existing = list[existingIndex];
    const parsedQty = Number(existing?.quantity);
    const currentQty =
      Number.isInteger(parsedQty) && parsedQty > 0 ? parsedQty : 0;
    const nextQty = currentQty + 1;

    const nextItems = list.map((it, idx) =>
      idx === existingIndex
        ? {
            ...it,
            quantity: nextQty,
            barcode: product?.barcode || it?.barcode || "",
            productFallback: product,
          }
        : it
    );

    return {
      status: "incremented",
      items: nextItems,
      itemIndex: existingIndex,
      productId: pid,
      quantity: nextQty,
    };
  }

  const baseRow =
    typeof createEmptyItemFn === "function"
      ? createEmptyItemFn()
      : {
          product_id: "",
          quantity: 1,
          barcode: "",
          productFallback: null,
        };

  if (list.length === 1 && isPlaceholderSalesReturnItem(list[0])) {
    const replacedRow = {
      ...list[0],
      product_id: pid,
      quantity: 1,
      barcode: product?.barcode || "",
      productFallback: product,
    };
    return {
      status: "added",
      items: [replacedRow],
      itemIndex: 0,
      productId: pid,
      quantity: 1,
    };
  }

  const newRow = {
    ...baseRow,
    product_id: pid,
    quantity: 1,
    barcode: product?.barcode || "",
    productFallback: product,
  };

  return {
    status: "added",
    items: [...list, newRow],
    itemIndex: list.length,
    productId: pid,
    quantity: 1,
  };
};

const toNonNegNumber = (val) => {
  if (val === undefined || val === null || val === "") return null;
  if (typeof val === "boolean") return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

/**
 * Resolves per-item unit price, line refund total, and overall refund amount
 * for sales return details modals using API fields, creation snapshots, nested product price,
 * or optional product catalog lookup (matched by product_id or barcode).
 */
export function resolveSalesReturnPricing(salesReturn, catalogProducts = []) {
  const items = Array.isArray(salesReturn?.items) ? salesReturn.items : [];
  const snapshot = getSalesReturnPriceSnapshot(salesReturn);
  const snapshotPriceMap = new Map();
  if (Array.isArray(snapshot?.items)) {
    snapshot.items.forEach((snapIt) => {
      const p = toNonNegNumber(snapIt?.final_price);
      if (snapIt?.product_id !== undefined && snapIt?.product_id !== null && p !== null) {
        snapshotPriceMap.set(String(snapIt.product_id), p);
      }
    });
  }

  const catalogById = new Map();
  const catalogByBarcode = new Map();
  if (Array.isArray(catalogProducts)) {
    catalogProducts.forEach((prod) => {
      if (!prod || typeof prod !== "object") return;
      const price =
        toNonNegNumber(prod.final_price) ??
        toNonNegNumber(prod.unit_price) ??
        toNonNegNumber(prod.selling_price) ??
        toNonNegNumber(prod.price);
      if (price === null) return;
      if (prod.id !== undefined && prod.id !== null && prod.id !== "") {
        catalogById.set(String(prod.id), price);
      }
      const barcode = String(prod.barcode || "").trim().toLowerCase();
      if (barcode) {
        catalogByBarcode.set(barcode, price);
      }
    });
  }

  let computedTotal = 0;
  let hasAnyPricedItem = false;

  const itemPrices = items.map((item) => {
    const qty = Number(item?.quantity) || 0;
    const explicitLine =
      toNonNegNumber(item?.refund_amount) ??
      toNonNegNumber(item?.line_total) ??
      toNonNegNumber(item?.total_amount);

    let unitPrice =
      toNonNegNumber(item?.final_price) ??
      toNonNegNumber(item?.final_unit_price) ??
      toNonNegNumber(item?.unit_price_after_discount) ??
      toNonNegNumber(item?.selling_price_at_return) ??
      toNonNegNumber(item?.unit_price_at_return) ??
      toNonNegNumber(item?.unit_price);

    if (unitPrice === null && explicitLine !== null && qty > 0) {
      unitPrice = explicitLine / qty;
    }

    const pid = item?.product_id ?? item?.product?.id;
    if (unitPrice === null && pid !== undefined && pid !== null && snapshotPriceMap.has(String(pid))) {
      unitPrice = snapshotPriceMap.get(String(pid));
    }

    if (unitPrice === null && item?.product && typeof item.product === "object") {
      unitPrice =
        toNonNegNumber(item.product.final_price) ??
        toNonNegNumber(item.product.selling_price) ??
        toNonNegNumber(item.product.price);
    }

    if (unitPrice === null && pid !== undefined && pid !== null && catalogById.has(String(pid))) {
      unitPrice = catalogById.get(String(pid));
    }

    if (unitPrice === null) {
      const barcode = String(item?.barcode || item?.product?.barcode || "")
        .trim()
        .toLowerCase();
      if (barcode && catalogByBarcode.has(barcode)) {
        unitPrice = catalogByBarcode.get(barcode);
      }
    }

    const lineTotal =
      explicitLine !== null
        ? explicitLine
        : unitPrice !== null && qty > 0
        ? unitPrice * qty
        : null;

    if (lineTotal !== null) {
      computedTotal += lineTotal;
      hasAnyPricedItem = true;
    }

    return { unitPrice, lineTotal };
  });

  const explicitTotal =
    toNonNegNumber(salesReturn?.refund_amount) ??
    toNonNegNumber(salesReturn?.total_amount);

  return {
    itemPrices,
    totalRefund: explicitTotal !== null ? explicitTotal : hasAnyPricedItem ? computedTotal : null,
  };
}
