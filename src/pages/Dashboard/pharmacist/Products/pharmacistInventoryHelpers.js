/**
 * Unified Pharmacist Inventory & Batch Aggregation Helpers
 *
 * Single source of truth for calculating batch-based product stock across:
 * - Pharmacist Products table & mobile cards
 * - Pharmacist Product Details modal (total quantity + product batches table)
 * - Pharmacist Delivery Orders product selector, search results, & pre-submit stock validation
 * - Pharmacist Dashboard home inventory stats & alerts
 *
 * Mirrors Admin Products rule (`admin/Products/Products.jsx`):
 *   Deduplicates batches by `id` and sums `Number(current_quantity) || 0`
 *   across ALL batches belonging to a product.
 */

export const resolveBatchProductId = (batch) =>
  batch?.product_id ?? batch?.product?.id ?? null;

export const toSafeQuantity = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, num);
};

export const indexBatchesByProduct = (batches = []) => {
  const seenBatchIds = new Set();
  const totalsByProductId = {};
  const batchesByProductId = {};

  if (!Array.isArray(batches)) {
    return { totalsByProductId, batchesByProductId };
  }

  batches.forEach((batch) => {
    if (!batch || typeof batch !== "object") return;

    const hasBatchId = batch.id !== undefined && batch.id !== null;
    if (hasBatchId) {
      const batchKey = String(batch.id);
      if (seenBatchIds.has(batchKey)) return;
      seenBatchIds.add(batchKey);
    }

    const pid = resolveBatchProductId(batch);
    if (pid === undefined || pid === null || pid === "") return;

    const pidKey = String(pid);
    if (!totalsByProductId[pidKey]) {
      totalsByProductId[pidKey] = {
        totalQuantity: 0,
        batchesCount: 0,
      };
      batchesByProductId[pidKey] = [];
    }

    totalsByProductId[pidKey].totalQuantity += toSafeQuantity(
      batch.current_quantity
    );
    totalsByProductId[pidKey].batchesCount += 1;
    batchesByProductId[pidKey].push(batch);
  });

  return { totalsByProductId, batchesByProductId };
};

export const getProductBatches = (productId, batchesSource) => {
  if (productId === undefined || productId === null || productId === "") {
    return [];
  }
  const pidKey = String(productId);
  if (Array.isArray(batchesSource)) {
    return indexBatchesByProduct(batchesSource).batchesByProductId[pidKey] || [];
  }
  if (batchesSource?.batchesByProductId) {
    return batchesSource.batchesByProductId[pidKey] || [];
  }
  return [];
};

export const getProductBatchesCount = (productId, batchesSource) => {
  if (productId === undefined || productId === null || productId === "") {
    return 0;
  }
  const pidKey = String(productId);
  if (Array.isArray(batchesSource)) {
    return (
      indexBatchesByProduct(batchesSource).totalsByProductId[pidKey]
        ?.batchesCount ?? 0
    );
  }
  if (batchesSource?.totalsByProductId) {
    return batchesSource.totalsByProductId[pidKey]?.batchesCount ?? 0;
  }
  return 0;
};

export const getProductTotalQuantity = ({
  product = null,
  productId = null,
  batchesIndex = null,
  batches = null,
  batchesLoaded = true,
} = {}) => {
  const pid = productId ?? product?.id;
  if (pid === undefined || pid === null || pid === "") {
    return 0;
  }
  const pidKey = String(pid);

  if (batchesLoaded && (batchesIndex || Array.isArray(batches))) {
    const resolvedIndex =
      batchesIndex && batchesIndex.totalsByProductId
        ? batchesIndex
        : indexBatchesByProduct(batches);
    return resolvedIndex.totalsByProductId[pidKey]?.totalQuantity ?? 0;
  }

  if (Array.isArray(product?.batches)) {
    return (
      indexBatchesByProduct(product.batches).totalsByProductId[pidKey]
        ?.totalQuantity ?? 0
    );
  }

  if (!batchesLoaded) {
    return toSafeQuantity(
      product?.total_quantity ?? product?.stock_quantity ?? 0
    );
  }

  return 0;
};

export const enrichProductsWithBatchStock = (
  products = [],
  batchesSource = [],
  batchesLoaded = true
) => {
  if (!Array.isArray(products)) return [];
  const index = Array.isArray(batchesSource)
    ? indexBatchesByProduct(batchesSource)
    : batchesSource?.totalsByProductId
    ? batchesSource
    : indexBatchesByProduct([]);

  return products.map((product) => {
    const pid = product?.id;
    const totalQty = getProductTotalQuantity({
      product,
      productId: pid,
      batchesIndex: batchesLoaded ? index : null,
      batchesLoaded,
    });
    const batchesCount = batchesLoaded
      ? getProductBatchesCount(pid, index)
      : product?.batches_count ?? 0;

    return {
      ...product,
      total_quantity: totalQty,
      batches_count: batchesCount,
    };
  });
};

export const isProductActiveStatus = (product) => {
  if (!product || typeof product !== "object") return false;
  if (product.status === "inactive" || product.is_active === false) {
    return false;
  }
  if (product.status === "active" || product.is_active === true) {
    return true;
  }
  return true;
};

export const getDeliveryProductAvailability = ({
  product = null,
  productId = null,
  batchesIndex = null,
  batches = null,
  batchesLoaded = true,
  reservedQuantity = 0,
} = {}) => {
  const batchQuantity = getProductTotalQuantity({
    product,
    productId,
    batchesIndex,
    batches,
    batchesLoaded,
  });

  const reserved = Math.max(0, Number(reservedQuantity) || 0);
  const maxOrderableQuantity = batchQuantity + reserved;
  const active = product ? isProductActiveStatus(product) : true;
  const isOutOfStock = maxOrderableQuantity <= 0;
  const isSelectable = active && maxOrderableQuantity > 0;
  const unavailableReason = !active
    ? "inactive"
    : isOutOfStock
    ? "out_of_stock"
    : null;

  return {
    batchQuantity,
    maxOrderableQuantity,
    isActive: active,
    isOutOfStock,
    isSelectable,
    unavailableReason,
  };
};

export const filterDeliveryProducts = (products = [], query = "") => {
  if (!Array.isArray(products)) return [];
  const normalizedQuery = String(query || "")
    .trim()
    .toLowerCase();
  if (!normalizedQuery) return products;

  return products.filter((prod) => {
    const fields = [
      prod?.name_ar,
      prod?.name_en,
      prod?.name,
      prod?.barcode,
      prod?.sku,
    ]
      .filter(Boolean)
      .map((val) => String(val).toLowerCase());
    return fields.some((field) => field.includes(normalizedQuery));
  });
};
