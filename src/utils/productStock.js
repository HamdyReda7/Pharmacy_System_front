/**
 * Shared Product Stock Availability helpers for Public Storefront.
 * Reads ONLY real backend stock fields — NEVER treats `min_stock_level` as stock
 * and NEVER invents mock quantities when the API omits stock fields.
 *
 * Supported real API field priority (matching existing project conventions):
 * `available_quantity` -> `stock_quantity` -> `quantity` -> `stock`
 */

const isProductActiveFlag = (product) => {
  if (!product || typeof product !== "object") return false;
  if (product.is_active === false) return false;
  if (
    typeof product.status === "string" &&
    product.status.trim().toLowerCase() === "inactive"
  ) {
    return false;
  }
  return true;
};

const extractRawStockValue = (product) => {
  if (!product || typeof product !== "object") return undefined;
  const candidates = [
    product.available_quantity,
    product.stock_quantity,
    product.quantity,
    product.stock,
  ];
  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== null && candidate !== "") {
      return candidate;
    }
  }
  return undefined;
};

/**
 * Returns normalized stock info for a product or cart item.
 */
export function getProductStockInfo(product) {
  const active = isProductActiveFlag(product);
  const rawStock = extractRawStockValue(product);
  const hasExplicitOutOfStock = product?.in_stock === false;

  // When a numeric stock count exists from API
  if (rawStock !== undefined) {
    const parsed = Number(rawStock);
    if (Number.isFinite(parsed)) {
      const stock = Math.max(0, Math.floor(parsed));
      const inStock = active && !hasExplicitOutOfStock && stock > 0;
      return {
        active,
        hasStockCount: true,
        stock,
        inStock,
        isOutOfStock: !inStock,
      };
    }
  }

  // Fallback when API omits stock count (respects explicit `in_stock: false` and `is_active`)
  const inStock = active && !hasExplicitOutOfStock;
  return {
    active,
    hasStockCount: false,
    stock: hasExplicitOutOfStock ? 0 : null,
    inStock,
    isOutOfStock: !inStock,
  };
}

/**
 * Returns stock issue metadata for a single cart item, or `null` when valid.
 * Note: uses the item's `available_quantity` / `stock` (NOT `item.quantity`, which is cart qty!).
 */
export function getCartItemStockIssue(item) {
  if (!item || typeof item !== "object") return null;

  // Important: in Cart items, `item.quantity` is the REQUESTED cart quantity, NOT stock!
  const stockSource = {
    available_quantity: item.available_quantity,
    stock_quantity: item.stock_quantity,
    stock: item.stock,
    in_stock: item.in_stock,
    is_active: item.is_active,
    status: item.status,
  };

  const info = getProductStockInfo(stockSource);
  const cartQty = Math.max(0, Math.floor(Number(item.quantity) || 0));

  if (info.isOutOfStock) {
    return {
      type: "out_of_stock",
      available: 0,
      requested: cartQty,
    };
  }

  if (info.hasStockCount && cartQty > info.stock) {
    return {
      type: "insufficient",
      available: info.stock,
      requested: cartQty,
    };
  }

  return null;
}

/**
 * Evaluates all cart items against a fresh products array from GET /api/products.
 * Returns `{ itemsIssues, hasIssues, firstMessage }`.
 */
export function evaluateCartAgainstProducts(cartItems = [], latestProducts = []) {
  const byId = new Map();
  (Array.isArray(latestProducts) ? latestProducts : []).forEach((p) => {
    if (p && p.id !== undefined && p.id !== null) {
      byId.set(String(p.id), p);
    }
  });

  const issuesById = {};
  let hasIssues = false;

  (Array.isArray(cartItems) ? cartItems : []).forEach((item) => {
    const idKey = String(item.id);
    const fresh = byId.get(idKey);

    // If we have a fresh products response and this product disappeared, treat as unavailable
    if (Array.isArray(latestProducts) && latestProducts.length > 0 && !fresh) {
      issuesById[idKey] = {
        type: "out_of_stock",
        available: 0,
        requested: Math.max(0, Math.floor(Number(item.quantity) || 0)),
      };
      hasIssues = true;
      return;
    }

    const merged = fresh
      ? {
          ...item,
          available_quantity: fresh.available_quantity ?? fresh.stock,
          stock_quantity: fresh.stock_quantity,
          stock: fresh.stock,
          in_stock: fresh.in_stock,
          is_active: fresh.is_active,
          status: fresh.status,
        }
      : item;

    const issue = getCartItemStockIssue(merged);
    if (issue) {
      issuesById[idKey] = issue;
      hasIssues = true;
    }
  });

  return { issuesById, hasIssues };
}
