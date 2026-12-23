const formatLocalDate = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getTodayDateStr = () => formatLocalDate(new Date());

export const getTomorrowDateStr = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatLocalDate(d);
};

export const filterActivePurchaseProducts = (products = []) => {
  if (!Array.isArray(products)) return [];
  return products.filter((prod) => {
    if (!prod || prod.id === undefined || prod.id === null) return false;
    if (prod.status !== undefined && prod.status !== null) {
      return String(prod.status).toLowerCase() === "active";
    }
    if (prod.is_active !== undefined && prod.is_active !== null) {
      return Boolean(prod.is_active);
    }
    return true;
  });
};

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g;

export const normalizePurchaseDigits = (value = "") =>
  String(value ?? "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

export const normalizePurchaseSearchText = (value = "") =>
  normalizePurchaseDigits(value)
    .trim()
    .toLowerCase()
    .replace(ARABIC_DIACRITICS_REGEX, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");

export const normalizePurchaseBarcode = (value = "") =>
  normalizePurchaseDigits(value).trim().toLowerCase();

export const filterPurchaseProducts = (products = [], query = "") => {
  if (!Array.isArray(products)) return [];
  const rawQuery = normalizePurchaseDigits(query).trim().toLowerCase();
  const normalizedQuery = normalizePurchaseSearchText(query);
  if (!rawQuery) return products;

  const matched = [];
  products.forEach((prod, originalIdx) => {
    const nameFields = [prod?.name_ar, prod?.name_en, prod?.name].filter(Boolean);
    const barcodeStr = prod?.barcode ? String(prod.barcode) : "";
    const allFields = [...nameFields, barcodeStr].filter(Boolean);

    let score = -1;
    for (const field of allFields) {
      const rawField = normalizePurchaseDigits(field).toLowerCase();
      const normField = normalizePurchaseSearchText(field);

      if (barcodeStr && field === barcodeStr && normalizePurchaseBarcode(barcodeStr) === rawQuery) {
        score = Math.max(score, 4);
      } else if (rawField.startsWith(rawQuery) || normField.startsWith(normalizedQuery)) {
        score = Math.max(score, 3);
      } else if (rawField.includes(rawQuery) || normField.includes(normalizedQuery)) {
        score = Math.max(score, 2);
      }
    }

    if (score >= 0) {
      matched.push({ prod, score, originalIdx });
    }
  });

  matched.sort((a, b) => b.score - a.score || a.originalIdx - b.originalIdx);
  return matched.map((entry) => entry.prod);
};

export const findPurchaseProductByExactBarcode = (products = [], query = "") => {
  if (!Array.isArray(products)) return null;
  const target = normalizePurchaseBarcode(query);
  if (!target) return null;

  return (
    products.find(
      (prod) =>
        prod?.barcode !== undefined &&
        prod?.barcode !== null &&
        normalizePurchaseBarcode(prod.barcode) === target
    ) || null
  );
};

export const hasLongerBarcodePrefixMatch = (products = [], query = "") => {
  if (!Array.isArray(products)) return false;
  const target = normalizePurchaseBarcode(query);
  if (!target) return false;

  return products.some((prod) => {
    if (prod?.barcode === undefined || prod?.barcode === null) return false;
    const candidate = normalizePurchaseBarcode(prod.barcode);
    return candidate.length > target.length && candidate.startsWith(target);
  });
};

export const isBarcodeLookupCandidate = (query = "", matchingCount = 0) => {
  const normalized = normalizePurchaseBarcode(query);
  if (!normalized) return false;
  if (matchingCount === 0) return true;
  return /\d/.test(normalized);
};

export const isPlaceholderPurchaseItem = (item) => {
  if (!item || typeof item !== "object") return false;
  const hasProduct = Boolean(String(item.product_id || "").trim());
  const hasBatch = Boolean(String(item.batch_number || "").trim());
  const hasExpiry = Boolean(String(item.expiry_date || "").trim());
  const qty = Number(item.quantity);
  return !hasProduct && !hasBatch && !hasExpiry && (qty === 1 || String(item.quantity || "") === "");
};

export const appendPurchaseProductRow = (
  items = [],
  productId,
  createEmptyItemFn
) => {
  const pid = String(productId ?? "").trim();
  if (!pid) return Array.isArray(items) ? items : [];

  const list = Array.isArray(items) ? items : [];
  if (list.length === 1 && isPlaceholderPurchaseItem(list[0])) {
    return [{ ...list[0], product_id: pid, quantity: 1 }];
  }

  const baseRow =
    typeof createEmptyItemFn === "function"
      ? createEmptyItemFn()
      : { product_id: "", quantity: 1, batch_number: "", expiry_date: "" };
  return [...list, { ...baseRow, product_id: pid }];
};

export const getPurchaseProductLocalizedNames = (product, isRTL = true) => {
  if (!product) {
    return { primaryName: "—", secondaryName: "" };
  }
  const primaryName = isRTL
    ? product.name_ar || product.name_en || product.name || `#${product.id}`
    : product.name_en || product.name_ar || product.name || `#${product.id}`;

  const altCandidate = isRTL
    ? product.name_en || product.name
    : product.name_ar || product.name;

  const secondaryName =
    altCandidate &&
    normalizePurchaseSearchText(altCandidate) !==
      normalizePurchaseSearchText(primaryName)
      ? altCandidate
      : "";

  return { primaryName, secondaryName };
};

export const getPurchaseProductOptionLabel = (product, isRTL = true) => {
  if (!product) return "—";
  const { primaryName } = getPurchaseProductLocalizedNames(product, isRTL);
  return product.barcode ? `${primaryName} [${product.barcode}]` : primaryName;
};

/**
 * Validates pharmacist purchase draft against Backend StorePurchaseRequest rules.
 * Allows duplicate product_id rows with independent batch_number and expiry_date.
 */
export const validatePharmacistPurchaseDraft = ({
  supplierId,
  purchaseDate,
  items,
  todayStr = getTodayDateStr(),
}) => {
  const errors = {};

  if (!supplierId) {
    errors.supplier_id = "supplierRequired";
  }
  if (!purchaseDate) {
    errors.purchase_date = "purchaseDateRequired";
  }

  if (!Array.isArray(items) || items.length === 0) {
    errors.items = "itemsRequired";
    return errors;
  }

  items.forEach((item, idx) => {
    const pid = Number(item?.product_id);
    if (!item?.product_id || !Number.isInteger(pid) || pid <= 0) {
      errors[`items.${idx}.product_id`] = "productRequired";
    }

    const qty = Number(item?.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      errors[`items.${idx}.quantity`] = "quantityRequired";
    }

    const batchNo = String(item?.batch_number || "").trim();
    if (batchNo.length > 100) {
      errors[`items.${idx}.batch_number`] = "batchNumberTooLong";
    }

    const expiry = String(item?.expiry_date || "").trim();
    if (expiry) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || expiry <= todayStr) {
        errors[`items.${idx}.expiry_date`] = "expiryDateFuture";
      }
    }
  });

  return errors;
};

/**
 * Builds POST /api/pharmacist/purchases payload.
 * Never includes unit_cost, totals, or batches; allows duplicate products across rows.
 */
export const buildPharmacistPurchasePayload = ({
  supplierId,
  purchaseDate,
  supplierInvoiceNumber,
  notes,
  items,
}) => {
  const trimmedInvoice = String(supplierInvoiceNumber || "").trim();
  const trimmedNotes = String(notes || "").trim();

  return {
    supplier_id: Number(supplierId),
    purchase_date: purchaseDate,
    ...(trimmedInvoice ? { supplier_invoice_number: trimmedInvoice } : {}),
    ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    items: (Array.isArray(items) ? items : []).map((item) => {
      const trimmedBatch = String(item?.batch_number || "").trim();
      const trimmedExpiry = String(item?.expiry_date || "").trim();
      return {
        product_id: Number(item.product_id),
        quantity: Number(item.quantity),
        batch_number: trimmedBatch || null,
        expiry_date: trimmedExpiry || null,
      };
    }),
  };
};
