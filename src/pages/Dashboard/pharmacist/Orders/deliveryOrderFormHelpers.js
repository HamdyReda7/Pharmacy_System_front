/**
 * Pure helpers for Pharmacist Delivery Orders:
 * - Status action guards (edit/cancel rules)
 * - Live order preview calculations (informational only; Backend computes final totals)
 * - Strict Request Body builder (documented fields only)
 */

import { getDeliveryProductAvailability } from "../Products/pharmacistInventoryHelpers.js";

const VALID_DISCOUNT_TYPES = new Set(["none", "fixed", "percentage"]);

export const canEditDeliveryOrder = (order) => {
  if (!order) return false;
  const status = String(order.status || "").trim().toLowerCase();
  const hasInvoice =
    order.invoice_id !== null &&
    order.invoice_id !== undefined &&
    order.invoice_id !== "";
  return status === "pending" && !hasInvoice;
};

export const canCancelDeliveryOrder = (order) => {
  if (!order) return false;
  const status = String(order.status || "").trim().toLowerCase();
  const hasInvoice =
    order.invoice_id !== null &&
    order.invoice_id !== undefined &&
    order.invoice_id !== "";
  return status === "pending" && !hasInvoice;
};

export const getProductLocalizedName = (product, isRTL) => {
  if (!product) return "—";
  return isRTL
    ? product.name_ar || product.name_en || product.name || "—"
    : product.name_en || product.name_ar || product.name || "—";
};

export const getProductDisplayPrice = (product) => {
  if (!product) return 0;
  const raw =
    product.final_price ??
    product.price_after_discount ??
    product.selling_price ??
    product.unit_price ??
    product.price ??
    0;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

export const normalizeDiscountType = (discountType) => {
  const normalized = String(discountType || "fixed").trim().toLowerCase();
  if (VALID_DISCOUNT_TYPES.has(normalized)) {
    return normalized;
  }
  return "fixed";
};

export const calculateDeliveryOrderPreviewSummary = ({
  items = [],
  productsById = {},
  discountType = "fixed",
  discountValue = 0,
  shippingFee = 0,
}) => {
  let subtotal = 0;

  const lineSummaries = items.map((item) => {
    const pid = item?.product_id ? String(item.product_id) : "";
    const product = pid ? productsById[pid] || item.productFallback || null : null;
    const unitPrice = product
      ? getProductDisplayPrice(product)
      : Number(item?.unit_price) || 0;
    const qtyNum = Number(item?.quantity);
    const validQty = Number.isInteger(qtyNum) && qtyNum > 0 ? qtyNum : 0;
    const lineTotal = unitPrice * validQty;
    subtotal += lineTotal;

    return {
      product_id: pid,
      product,
      barcode: product?.barcode || item?.barcode || "—",
      unitPrice,
      quantity: validQty,
      lineTotal,
    };
  });

  const normalizedType = normalizeDiscountType(discountType);
  const rawDiscount = Math.max(0, Number(discountValue) || 0);
  let discountAmount = 0;

  if (normalizedType === "fixed") {
    discountAmount = Math.min(subtotal, rawDiscount);
  } else if (normalizedType === "percentage") {
    const clampedPct = Math.min(100, Math.max(0, rawDiscount));
    discountAmount = Math.min(subtotal, (subtotal * clampedPct) / 100);
  }

  const normalizedShipping = Math.max(0, Number(shippingFee) || 0);
  const totalAmount = Math.max(0, subtotal - discountAmount) + normalizedShipping;

  return {
    lineSummaries,
    subtotal,
    discountAmount,
    shippingFee: normalizedShipping,
    totalAmount,
  };
};

export const buildDeliveryOrderRequestPayload = ({
  customerName,
  customerPhone,
  deliveryAddress,
  discountType,
  discountValue,
  shippingFee,
  customerNotes,
  items,
}) => {
  const normalizedDiscountType = normalizeDiscountType(discountType);
  const parsedDiscountValue =
    normalizedDiscountType === "none"
      ? 0
      : Math.max(0, Number(discountValue) || 0);
  const parsedShippingFee = Math.max(0, Number(shippingFee) || 0);

  return {
    customer_name: String(customerName || "").trim(),
    customer_phone: String(customerPhone || "").trim(),
    delivery_address: String(deliveryAddress || "").trim(),
    discount_type: normalizedDiscountType,
    discount_value: parsedDiscountValue,
    shipping_fee: parsedShippingFee,
    customer_notes: String(customerNotes || "").trim(),
    items: (Array.isArray(items) ? items : [])
      .map((item) => ({
        product_id: Number(item?.product_id),
        quantity: Number(item?.quantity),
      }))
      .filter(
        (item) =>
          Number.isInteger(item.product_id) &&
          item.product_id > 0 &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
      ),
  };
};

export const isPlaceholderDeliveryOrderItem = (item) => {
  if (!item || typeof item !== "object") return false;
  const hasProduct = Boolean(String(item.product_id || "").trim());
  const qty = Number(item.quantity);
  return !hasProduct && (qty === 1 || String(item.quantity ?? "") === "");
};

/**
 * Adds a barcode-scanned or search-selected product to a Pharmacist Delivery Order.
 * Preserves Delivery Order rules:
 * - Blocks inactive/out-of-stock products
 * - Prevents duplicate rows by incrementing existing product quantity up to available stock
 * - Replaces a single empty placeholder row cleanly
 */
export const applyScannedDeliveryProduct = ({
  items = [],
  product,
  batchesIndex = null,
  batchesLoaded = true,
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

  if (!batchesLoaded) {
    return { status: "stock_not_loaded", items: list, productId: pid };
  }

  const avail = getDeliveryProductAvailability({
    product,
    productId: pid,
    batchesIndex,
    batchesLoaded,
  });

  if (!avail.isSelectable) {
    return {
      status: "out_of_stock",
      items: list,
      productId: pid,
      maxOrderableQuantity: avail.maxOrderableQuantity,
    };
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

    if (nextQty > avail.maxOrderableQuantity) {
      return {
        status: "max_stock_reached",
        items: list,
        itemIndex: existingIndex,
        productId: pid,
        quantity: currentQty,
        maxOrderableQuantity: avail.maxOrderableQuantity,
      };
    }

    const nextItems = list.map((it, idx) =>
      idx === existingIndex
        ? {
            ...it,
            quantity: nextQty,
            unit_price: getProductDisplayPrice(product),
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
      maxOrderableQuantity: avail.maxOrderableQuantity,
    };
  }

  const baseRow =
    typeof createEmptyItemFn === "function"
      ? createEmptyItemFn()
      : {
          product_id: "",
          quantity: 1,
          unit_price: 0,
          barcode: "",
          productFallback: null,
        };

  const newRow = {
    ...baseRow,
    product_id: pid,
    quantity: 1,
    unit_price: getProductDisplayPrice(product),
    barcode: product?.barcode || "",
    productFallback: product,
  };

  if (list.length === 1 && isPlaceholderDeliveryOrderItem(list[0])) {
    const replacedRow = {
      ...list[0],
      product_id: pid,
      quantity: 1,
      unit_price: getProductDisplayPrice(product),
      barcode: product?.barcode || "",
      productFallback: product,
    };
    return {
      status: "added",
      items: [replacedRow],
      itemIndex: 0,
      productId: pid,
      quantity: 1,
      maxOrderableQuantity: avail.maxOrderableQuantity,
    };
  }

  return {
    status: "added",
    items: [...list, newRow],
    itemIndex: list.length,
    productId: pid,
    quantity: 1,
    maxOrderableQuantity: avail.maxOrderableQuantity,
  };
};
