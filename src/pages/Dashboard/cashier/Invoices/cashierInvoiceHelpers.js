import {
  formatInvoiceDate,
  formatInvoiceMoney,
  getDiscountTypeLabel,
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
  getPaymentStatusMeta,
} from "../../admin/OfflineInvoices/invoiceHelpers.js";
import { getLocalizedPharmacyName } from "../../../../utils/pharmacyName.js";

export {
  formatInvoiceDate,
  formatInvoiceMoney,
  getDiscountTypeLabel,
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
  getPaymentStatusMeta,
};

const VALID_DISCOUNT_TYPES = new Set(["fixed", "percentage"]);

export const normalizeDiscountType = (discountType) => {
  const normalized = String(discountType || "").trim().toLowerCase();
  if (VALID_DISCOUNT_TYPES.has(normalized)) {
    return normalized;
  }
  return "";
};

/**
 * Payment methods explicitly documented in Cashier Payments API contract.
 * Extend only when Backend confirms additional allowed enum values.
 */
export const CASHIER_PAYMENT_METHODS = [
  {
    value: "cash",
    labelKey: "cashierInvoicesPage.methodCash",
  },
];

const toFiniteNonNegative = (val) => {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

/**
 * Resolves a product's final price after product discount directly from the Backend `final_price` field
 * returned by GET /api/cashier/products (`CashierProductResource`), without applying duplicate math.
 */
export const getCashierProductPrice = (rawProduct) => {
  if (!rawProduct || typeof rawProduct !== "object") return 0;

  const finalPrice = toFiniteNonNegative(rawProduct.final_price);
  if (finalPrice !== null) {
    return finalPrice;
  }

  return (
    toFiniteNonNegative(rawProduct.unit_price) ??
    toFiniteNonNegative(rawProduct.selling_price) ??
    0
  );
};

/**
 * Resolves the saved final unit price for an invoice line item from invoice details response
 * without reading current catalog prices or double-applying discounts.
 */
export const getInvoiceItemDisplayPrice = (item) => {
  if (!item || typeof item !== "object") return 0;

  const explicitFinalUnit =
    toFiniteNonNegative(item.final_unit_price) ??
    toFiniteNonNegative(item.unit_price_after_discount) ??
    toFiniteNonNegative(item.final_price);

  if (explicitFinalUnit !== null) {
    return explicitFinalUnit;
  }

  const unitPrice = toFiniteNonNegative(item.unit_price);
  const qty = toFiniteNonNegative(item.quantity);
  const lineTotal = toFiniteNonNegative(item.line_total);
  const discountAmount = toFiniteNonNegative(item.discount_amount);

  if (unitPrice !== null && qty !== null && qty > 0 && lineTotal !== null) {
    if (Math.abs(unitPrice * qty - lineTotal) < 0.01) {
      return unitPrice;
    }
    if (
      discountAmount !== null &&
      discountAmount > 0 &&
      Math.abs(unitPrice * qty - discountAmount - lineTotal) < 0.01
    ) {
      return Number(((unitPrice * qty - discountAmount) / qty).toFixed(2));
    }
  }

  return unitPrice ?? 0;
};

/**
 * Normalize a product returned by GET /api/cashier/products:
 * - id, name, barcode, selling_price, final_price, available_quantity, in_stock
 */
export const normalizeCashierProduct = (rawProduct) => {
  if (!rawProduct || typeof rawProduct !== "object") return null;

  const nestedName =
    rawProduct.name && typeof rawProduct.name === "object"
      ? rawProduct.name
      : null;

  const flatName =
    typeof rawProduct.name === "string" ? rawProduct.name.trim() : "";
  const nameAr = rawProduct.name_ar || nestedName?.ar || flatName || "";
  const nameEn = rawProduct.name_en || nestedName?.en || flatName || "";
  const resolvedName = flatName || nameAr || nameEn || "";

  const resolvedFinalPrice = getCashierProductPrice(rawProduct);
  const parsedSelling = toFiniteNonNegative(rawProduct.selling_price);
  const sellingPrice = parsedSelling !== null ? parsedSelling : resolvedFinalPrice;

  const rawAvail = rawProduct.available_quantity;
  const hasNumericStock =
    rawAvail !== undefined && rawAvail !== null && rawAvail !== "";
  const parsedAvail = hasNumericStock ? Number(rawAvail) : null;

  let availableQuantity = null;
  if (hasNumericStock && Number.isFinite(parsedAvail)) {
    availableQuantity = Math.max(0, parsedAvail);
  } else if (rawProduct.in_stock === false) {
    availableQuantity = 0;
  }

  const inStock =
    rawProduct.in_stock !== false &&
    (availableQuantity === null ? true : availableQuantity > 0);

  return {
    ...rawProduct,
    id: rawProduct.id,
    name: resolvedName,
    name_ar: nameAr,
    name_en: nameEn,
    barcode: rawProduct.barcode || "",
    selling_price: sellingPrice,
    final_price: resolvedFinalPrice,
    unit_price: resolvedFinalPrice,
    available_quantity: availableQuantity,
    in_stock: inStock,
    has_known_stock: availableQuantity !== null || typeof rawProduct.in_stock === "boolean",
  };
};

export const normalizeCatalogProduct = normalizeCashierProduct;

export const getLocalizedCatalogProductName = (product, isRTL) => {
  if (!product) return "—";
  return isRTL
    ? product.name_ar || product.name || product.name_en || "—"
    : product.name_en || product.name || product.name_ar || "—";
};

export const getCashierProductAvailability = (product) => {
  if (!product) {
    return {
      availableQuantity: 0,
      hasKnownStock: true,
      isActive: false,
      isOutOfStock: true,
      isSelectable: false,
      unavailableReason: "out_of_stock",
    };
  }

  const rawAvail = product.available_quantity;
  const hasNumericStock =
    rawAvail !== undefined && rawAvail !== null && rawAvail !== "";
  const parsedAvail = hasNumericStock ? Number(rawAvail) : null;

  let availableQuantity = null;
  if (hasNumericStock && Number.isFinite(parsedAvail)) {
    availableQuantity = Math.max(0, parsedAvail);
  } else if (product.in_stock === false) {
    availableQuantity = 0;
  }

  const isOutOfStock =
    product.in_stock === false ||
    (availableQuantity !== null && availableQuantity <= 0);
  const isSelectable = !isOutOfStock && product.in_stock !== false;

  return {
    availableQuantity: isOutOfStock ? 0 : availableQuantity,
    hasKnownStock:
      availableQuantity !== null || typeof product.in_stock === "boolean",
    isActive: true,
    isOutOfStock,
    isSelectable,
    unavailableReason: isOutOfStock ? "out_of_stock" : null,
  };
};

export const getRemainingAvailableQuantity = ({
  product = null,
  items = [],
  excludeIndex = -1,
} = {}) => {
  const avail = getCashierProductAvailability(product);
  const pidKey =
    product?.id !== undefined && product?.id !== null ? String(product.id) : "";

  let allocatedQuantity = 0;
  if (pidKey && Array.isArray(items)) {
    items.forEach((it, idx) => {
      if (idx === excludeIndex || !it?.product_id) return;
      if (String(it.product_id) !== pidKey) return;
      const qty = Number(it.quantity);
      if (Number.isFinite(qty) && qty > 0) {
        allocatedQuantity += qty;
      }
    });
  }

  const totalAvailable = avail.availableQuantity;
  const remainingQuantity =
    avail.hasKnownStock && totalAvailable !== null
      ? Math.max(0, totalAvailable - allocatedQuantity)
      : null;

  return {
    ...avail,
    totalAvailable,
    allocatedQuantity,
    remainingQuantity,
  };
};

export const filterCashierProducts = (products = [], query = "") => {
  if (!Array.isArray(products)) return [];
  const q = String(query || "").trim().toLowerCase();
  if (!q) return products;

  return products.filter((prod) => {
    const fields = [
      prod?.name_ar,
      prod?.name_en,
      prod?.title_ar,
      prod?.title_en,
      prod?.name,
      prod?.barcode,
      prod?.sku,
    ]
      .filter(Boolean)
      .map((v) => String(v).toLowerCase());
    return fields.some((f) => f.includes(q));
  });
};

export const canCollectDeliveryInvoice = (invoice) => {
  if (!invoice || typeof invoice !== "object") return false;
  const invoiceType = String(invoice.invoice_type || "").trim().toLowerCase();
  const paymentStatus = String(invoice.payment_status || "")
    .trim()
    .toLowerCase();
  const invoiceStatus = String(invoice.status || "").trim().toLowerCase();

  if (invoiceType !== "delivery") return false;
  if (paymentStatus === "paid" || paymentStatus === "refunded") return false;
  if (["cancelled", "void", "refunded"].includes(invoiceStatus)) return false;

  if (
    invoice.remaining_amount !== undefined &&
    invoice.remaining_amount !== null &&
    Number(invoice.remaining_amount) <= 0
  ) {
    return false;
  }

  return true;
};

export const canIssueDeliveryOrderInvoice = (order) => {
  if (!order || typeof order !== "object") return false;
  const status = String(order.status || "").trim().toLowerCase();
  const hasInvoiceId =
    order.invoice_id !== null &&
    order.invoice_id !== undefined &&
    order.invoice_id !== "";
  const hasNestedInvoice =
    order.invoice !== null &&
    order.invoice !== undefined &&
    Boolean(order.invoice?.id);
  return status === "pending" && !hasInvoiceId && !hasNestedInvoice;
};

export const filterIssuableDeliveryOrders = (orders = []) =>
  (Array.isArray(orders) ? orders : []).filter(canIssueDeliveryOrderInvoice);

export const extractIssuedInvoiceFromResponse = (resData) => {
  if (!resData || typeof resData !== "object" || resData.success === false) {
    return null;
  }
  if (resData.data?.invoice && typeof resData.data.invoice === "object") {
    const inv = resData.data.invoice;
    const resolvedId = inv.id ?? inv.invoice_id ?? resData.data?.invoice_id;
    return resolvedId !== undefined && resolvedId !== null
      ? { ...inv, id: resolvedId }
      : inv;
  }
  if (resData.invoice && typeof resData.invoice === "object") {
    const inv = resData.invoice;
    const resolvedId = inv.id ?? inv.invoice_id ?? resData.invoice_id;
    return resolvedId !== undefined && resolvedId !== null
      ? { ...inv, id: resolvedId }
      : inv;
  }
  const inner = resData.data?.data || resData.data || resData;
  if (inner && typeof inner === "object") {
    const resolvedId = inner.id ?? inner.invoice_id;
    if (resolvedId !== undefined && resolvedId !== null) {
      return { ...inner, id: resolvedId };
    }
    if (inner.invoice_number) {
      return inner;
    }
  }
  return null;
};

export const buildCreateInvoicePayload = ({
  invoiceType = "offline",
  customerName,
  customerPhone,
  deliveryAddress,
  discountType,
  discountValue,
  notes,
  items,
}) => {
  const normalizedInvoiceType =
    String(invoiceType || "offline").trim().toLowerCase() === "delivery"
      ? "delivery"
      : "offline";
  const normalizedDiscount = normalizeDiscountType(discountType);
  const trimmedName = customerName?.trim() || "";
  const trimmedPhone = customerPhone?.trim() || "";
  const trimmedAddress = deliveryAddress?.trim() || "";
  const trimmedNotes = notes?.trim() || "";

  const mergedByProductId = new Map();
  (Array.isArray(items) ? items : []).forEach((it) => {
    const pid = Number(it?.product_id);
    const qty = Number(it?.quantity);
    if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) {
      return;
    }
    mergedByProductId.set(pid, (mergedByProductId.get(pid) || 0) + qty);
  });

  const payload = {
    customer_name: trimmedName,
    notes: trimmedNotes || null,
    items: Array.from(mergedByProductId.entries()).map(
      ([product_id, quantity]) => ({
        product_id,
        quantity,
      })
    ),
  };

  if (trimmedPhone) {
    payload.customer_phone = trimmedPhone;
  }

  // Only include delivery fields when creating a Delivery invoice; keep Offline payload aligned with Postman.
  if (normalizedInvoiceType === "delivery") {
    payload.invoice_type = "delivery";
    payload.delivery_address = trimmedAddress;
  }

  if (normalizedDiscount) {
    payload.discount_type = normalizedDiscount;
    payload.discount_value = Math.max(0, Number(discountValue) || 0);
  }

  return payload;
};

export const buildRecordPaymentPayload = ({
  paymentMethod,
  referenceNumber,
  notes,
}) => {
  return {
    payment_method: String(paymentMethod || "cash").trim().toLowerCase(),
    reference_number: referenceNumber?.trim() || null,
    notes: notes?.trim() || null,
  };
};

export const calculateCashierInvoicePreview = ({
  items = [],
  productsById = {},
  discountType = "",
  discountValue = 0,
}) => {
  let subtotal = 0;

  const lineSummaries = items.map((item) => {
    const pid = item?.product_id ? String(item.product_id) : "";
    const prod = pid ? productsById[pid] || item.productFallback || null : null;
    const unitPrice = prod
      ? getCashierProductPrice(prod)
      : toFiniteNonNegative(item?.unit_price) ?? 0;
    const qtyNum = Number(item?.quantity);
    const validQty = Number.isInteger(qtyNum) && qtyNum > 0 ? qtyNum : 0;
    const lineTotal = unitPrice * validQty;
    subtotal += lineTotal;

    return {
      product_id: pid,
      product: prod,
      barcode: prod?.barcode || item?.barcode || "—",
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

  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  return {
    lineSummaries,
    subtotal,
    discountAmount,
    estimatedTotal,
  };
};

const hasPresentValue = (val) =>
  val !== undefined && val !== null && String(val).trim() !== "";

/**
 * Unwraps invoice details response (GET /api/cashier/invoices/{id}) and merges
 * pharmacy brand details (GET /api/cashier/pharmacy) into a clean print payload.
 * Returns null if invoice details are unavailable.
 */
export const buildPrintableInvoiceData = ({
  invoiceResponse,
  pharmacyBrand = null,
  language = "ar",
} = {}) => {
  if (!invoiceResponse || invoiceResponse.success === false) {
    return null;
  }

  const rawInvoice =
    invoiceResponse?.data?.data || invoiceResponse?.data || invoiceResponse;

  if (!rawInvoice || typeof rawInvoice !== "object" || !rawInvoice.id) {
    return null;
  }

  const rawPharmacy = pharmacyBrand?.raw || pharmacyBrand || {};
  const pharmacyName = getLocalizedPharmacyName(
    pharmacyBrand || rawPharmacy,
    language
  );
  const logoUrl = pharmacyBrand?.logoPath || null;
  const whatsappNumber = hasPresentValue(rawPharmacy?.whatsapp_number)
    ? String(rawPharmacy.whatsapp_number).trim()
    : null;
  const landlineNumber = hasPresentValue(rawPharmacy?.landline_number)
    ? String(rawPharmacy.landline_number).trim()
    : null;

  const deliveryOrder = rawInvoice.delivery_order || null;
  const deliveryAddress = hasPresentValue(rawInvoice.delivery_address)
    ? String(rawInvoice.delivery_address).trim()
    : hasPresentValue(deliveryOrder?.delivery_address)
    ? String(deliveryOrder.delivery_address).trim()
    : null;
  const customerAddress = hasPresentValue(rawInvoice.customer_address)
    ? String(rawInvoice.customer_address).trim()
    : null;

  // Use cashier.name strictly from invoice details; never substitute current user or creator.
  const cashierName = hasPresentValue(rawInvoice?.cashier?.name)
    ? String(rawInvoice.cashier.name).trim()
    : null;

  return {
    pharmacy: {
      pharmacyName,
      logoUrl,
      whatsappNumber,
      landlineNumber,
    },
    invoice: {
      id: rawInvoice.id,
      invoice_number: rawInvoice.invoice_number || null,
      invoice_type: rawInvoice.invoice_type || null,
      issued_at: rawInvoice.issued_at || rawInvoice.created_at || null,
      status: rawInvoice.status || null,
      payment_status: rawInvoice.payment_status || null,
      customer_name: hasPresentValue(rawInvoice.customer_name)
        ? String(rawInvoice.customer_name).trim()
        : null,
      customer_phone: hasPresentValue(rawInvoice.customer_phone)
        ? String(rawInvoice.customer_phone).trim()
        : null,
      customer_address: customerAddress,
      delivery_address: deliveryAddress,
      cashier_name: cashierName,
      items: Array.isArray(rawInvoice.items) ? rawInvoice.items : [],
      subtotal: rawInvoice.subtotal,
      discount_type: rawInvoice.discount_type || null,
      discount_value: rawInvoice.discount_value,
      discount_amount: rawInvoice.discount_amount,
      shipping_fee: rawInvoice.shipping_fee,
      tax_amount: rawInvoice.tax_amount,
      total_amount: rawInvoice.total_amount,
      paid_amount: rawInvoice.paid_amount,
      remaining_amount: rawInvoice.remaining_amount,
      notes: hasPresentValue(rawInvoice.notes)
        ? String(rawInvoice.notes).trim()
        : null,
    },
  };
};

export const isPlaceholderCashierItem = (item) => {
  if (!item || typeof item !== "object") return false;
  const hasProduct = Boolean(String(item.product_id || "").trim());
  const qty = Number(item.quantity);
  return !hasProduct && (qty === 1 || String(item.quantity ?? "") === "");
};

/**
 * Adds a barcode-scanned or search-selected product to a Cashier offline sales invoice.
 * Preserves all existing invoice rules:
 * - Blocks out-of-stock / unavailable products
 * - Prevents duplicate rows by incrementing existing quantity up to available stock
 * - Uses final_price directly via getCashierProductPrice
 * - Replaces a single empty placeholder row cleanly
 */
export const applyScannedCashierInvoiceProduct = ({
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

  const avail = getCashierProductAvailability(product);
  if (!avail.isSelectable) {
    return {
      status: "out_of_stock",
      items: list,
      productId: pid,
      availableQuantity: avail.availableQuantity,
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

    if (
      avail.hasKnownStock &&
      avail.availableQuantity !== null &&
      nextQty > avail.availableQuantity
    ) {
      return {
        status: "max_stock_reached",
        items: list,
        itemIndex: existingIndex,
        productId: pid,
        quantity: currentQty,
        availableQuantity: avail.availableQuantity,
      };
    }

    const nextItems = list.map((it, idx) =>
      idx === existingIndex
        ? {
            ...it,
            quantity: nextQty,
            unit_price: getCashierProductPrice(product),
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
      availableQuantity: avail.availableQuantity,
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

  if (list.length === 1 && isPlaceholderCashierItem(list[0])) {
    const replacedRow = {
      ...list[0],
      product_id: pid,
      quantity: 1,
      unit_price: getCashierProductPrice(product),
      barcode: product?.barcode || "",
      productFallback: product,
    };
    return {
      status: "added",
      items: [replacedRow],
      itemIndex: 0,
      productId: pid,
      quantity: 1,
      availableQuantity: avail.availableQuantity,
    };
  }

  const newRow = {
    ...baseRow,
    product_id: pid,
    quantity: 1,
    unit_price: getCashierProductPrice(product),
    barcode: product?.barcode || "",
    productFallback: product,
  };

  return {
    status: "added",
    items: [...list, newRow],
    itemIndex: list.length,
    productId: pid,
    quantity: 1,
    availableQuantity: avail.availableQuantity,
  };
};
