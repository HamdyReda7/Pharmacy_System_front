import api from "./api";

// Shared in-memory cache & in-flight deduplication for public storefront products
let cachedProducts = null;
let inFlightProductsRequest = null;
const productCache = {};
const inFlightProductRequests = {};

// Default clean pharmacy placeholder (inline SVG data URI — never fails offline)
export const PRODUCT_FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23F5F6F8'/%3E%3Crect x='220' y='220' width='160' height='160' rx='32' fill='%23F1F0FF' stroke='%23E5E7EB' stroke-width='4'/%3E%3Cg transform='translate(260,260)' fill='none' stroke='%236558D3' stroke-width='6' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='8' y='26' width='64' height='28' rx='14' transform='rotate(-45 40 40)'/%3E%3Cline x1='28' y1='28' x2='52' y2='52'/%3E%3C/g%3E%3C/svg%3E";

const toCleanString = (value) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") return "";
  return String(value).trim();
};

const toNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const extractImageUrl = (entry) => {
  if (!entry) return "";
  if (typeof entry === "string") return entry.trim();
  if (typeof entry === "object") {
    return toCleanString(entry.image_url || entry.url);
  }
  return "";
};

/**
 * Resolves thumbnail and gallery images strictly from API `image_url` values:
 * 1. `primary_image.image_url`
 * 2. First available valid image in `images`
 * 3. `PRODUCT_FALLBACK_IMAGE` placeholder
 */
const resolveProductImages = (apiProduct) => {
  const primaryUrl = extractImageUrl(apiProduct?.primary_image);
  const rawList = Array.isArray(apiProduct?.images) ? apiProduct.images : [];
  const galleryUrls = [];

  if (primaryUrl) {
    galleryUrls.push(primaryUrl);
  }

  for (const img of rawList) {
    const url = extractImageUrl(img);
    if (url && !galleryUrls.includes(url)) {
      galleryUrls.push(url);
    }
  }

  const thumbnail = galleryUrls[0] || PRODUCT_FALLBACK_IMAGE;
  const images = galleryUrls.length > 0 ? galleryUrls : [thumbnail];
  return { thumbnail, images };
};

/**
 * Determines whether a product is active for public storefront display.
 */
export const isProductActive = (apiProduct) => {
  if (!apiProduct || typeof apiProduct !== "object") return false;
  if (apiProduct.is_active === false) return false;
  if (
    typeof apiProduct.status === "string" &&
    apiProduct.status.trim().toLowerCase() === "inactive"
  ) {
    return false;
  }
  return true;
};

/**
 * Clears public storefront product caches (useful for tests or manual refresh).
 */
export const resetPublicProductsCache = () => {
  cachedProducts = null;
  inFlightProductsRequest = null;
  Object.keys(productCache).forEach((key) => delete productCache[key]);
  Object.keys(inFlightProductRequests).forEach(
    (key) => delete inFlightProductRequests[key]
  );
};

/**
 * Normalizes a Public Products API object (`GET /api/products`, `GET /api/products/{id}`)
 * into the structure expected by storefront UI components and react-use-cart.
 * Does NOT recalculate discounts — uses backend `final_price`, `selling_price`,
 * `discount_percentage`, and `has_discount` directly.
 */
export const mapApiProductToUI = (apiProduct) => {
  if (!apiProduct) return null;

  const sellingPrice = toNumber(apiProduct.selling_price, 0);
  const finalPrice =
    apiProduct.final_price !== undefined && apiProduct.final_price !== null
      ? toNumber(apiProduct.final_price, sellingPrice)
      : sellingPrice;

  const hasDiscount = Boolean(apiProduct.has_discount);
  const discountPercentage = hasDiscount
    ? toNumber(apiProduct.discount_percentage, 0)
    : 0;

  const nameAr =
    toCleanString(apiProduct.name_ar) ||
    toCleanString(apiProduct.name) ||
    toCleanString(apiProduct.name_en);
  const nameEn =
    toCleanString(apiProduct.name_en) ||
    toCleanString(apiProduct.name) ||
    toCleanString(apiProduct.name_ar);

  const descAr =
    toCleanString(apiProduct.description_ar) ||
    toCleanString(apiProduct.description) ||
    toCleanString(apiProduct.description_en);
  const descEn =
    toCleanString(apiProduct.description_en) ||
    toCleanString(apiProduct.description) ||
    toCleanString(apiProduct.description_ar);

  const catObj =
    apiProduct.category && typeof apiProduct.category === "object"
      ? apiProduct.category
      : null;
  const catNameAr =
    toCleanString(catObj?.name_ar) ||
    toCleanString(catObj?.name) ||
    toCleanString(catObj?.name_en);
  const catNameEn =
    toCleanString(catObj?.name_en) ||
    toCleanString(catObj?.name) ||
    toCleanString(catObj?.name_ar);
  const catId = catObj?.id ?? apiProduct.category_id ?? null;
  const catSlug =
    toCleanString(catObj?.slug) ||
    (catNameEn || catNameAr || String(catId ?? "general"))
      .toLowerCase()
      .replace(/\s+/g, "-");

  const { thumbnail, images } = resolveProductImages(apiProduct);
  const active = isProductActive(apiProduct);

  // Public API may omit stock quantity; only treat stock as finite when provided
  const rawStock =
    apiProduct.available_quantity ?? apiProduct.quantity ?? apiProduct.stock;
  const hasStockField =
    rawStock !== undefined && rawStock !== null && rawStock !== "";
  const stock = hasStockField ? toNumber(rawStock, 0) : null;
  const inStock = hasStockField ? active && stock > 0 : active;

  const manufacturer = toCleanString(apiProduct.manufacturer);
  const dosageForm = toCleanString(apiProduct.dosage_form);
  const strength = toCleanString(apiProduct.strength);
  const barcode = toCleanString(apiProduct.barcode);
  const sku = toCleanString(apiProduct.sku);
  const requiresPrescription = Boolean(apiProduct.requires_prescription);

  const toShort = (text) =>
    text.length > 80 ? `${text.slice(0, 80).trim()}...` : text;

  const specifications = {
    Prescription: requiresPrescription ? "Required" : "Not Required",
  };
  if (dosageForm) specifications.Form = dosageForm;
  if (strength) specifications.Strength = strength;
  if (manufacturer) specifications.Manufacturer = manufacturer;
  if (barcode) specifications.Barcode = barcode;

  return {
    id: apiProduct.id,
    sku,
    barcode,
    name: {
      en: nameEn,
      ar: nameAr,
    },
    brand: manufacturer,
    manufacturer,
    dosage_form: dosageForm,
    strength,
    requires_prescription: requiresPrescription,
    category: {
      id: catId,
      slug: catSlug,
      name: {
        en: catNameEn,
        ar: catNameAr,
      },
    },
    description: {
      en: descEn,
      ar: descAr,
    },
    short_description: {
      en: toShort(descEn),
      ar: toShort(descAr),
    },
    selling_price: sellingPrice,
    final_price: finalPrice,
    has_discount: hasDiscount,
    discount_percentage: discountPercentage,
    // Compatibility fields for react-use-cart, Card, and Checkout
    price: finalPrice,
    old_price: hasDiscount ? sellingPrice : null,
    currency: "EGP",
    rating:
      apiProduct.rating !== undefined && apiProduct.rating !== null
        ? toNumber(apiProduct.rating, 0)
        : null,
    reviews_count:
      apiProduct.reviews_count !== undefined &&
      apiProduct.reviews_count !== null
        ? toNumber(apiProduct.reviews_count, 0)
        : null,
    stock,
    in_stock: inStock,
    is_offer: hasDiscount,
    is_featured: Boolean(apiProduct.is_featured),
    is_active: active,
    raw_status: toCleanString(apiProduct.status) || (active ? "active" : "inactive"),
    status: active,
    thumbnail,
    images,
    sizes: Array.isArray(apiProduct.sizes) ? apiProduct.sizes.filter(Boolean) : [],
    specifications,
    created_at: toCleanString(apiProduct.created_at),
    updated_at: toCleanString(apiProduct.updated_at),
  };
};

export const productService = {
  /**
   * Fetches all active public products from GET /api/products without pagination.
   * Deduplicates concurrent & repeated storefront requests via in-memory cache.
   * Pass `{ force: true }` to bypass cache (e.g. Retry button).
   */
  async getProducts({ force = false } = {}) {
    if (!force && cachedProducts !== null) {
      return cachedProducts;
    }

    if (!force && inFlightProductsRequest) {
      return inFlightProductsRequest;
    }

    const request = api
      .get("/products", {
        headers: {
          Accept: "application/json",
        },
      })
      .then((response) => {
        const list = Array.isArray(response?.data?.data)
          ? response.data.data
          : [];
        const mapped = list
          .filter(isProductActive)
          .map(mapApiProductToUI)
          .filter(Boolean);

        cachedProducts = mapped;
        mapped.forEach((item) => {
          productCache[String(item.id)] = item;
        });
        return mapped;
      })
      .finally(() => {
        inFlightProductsRequest = null;
      });

    inFlightProductsRequest = request;
    return request;
  },

  /**
   * Fetches single product details by real ID using GET /api/products/{id}.
   * Reuses cached product when available unless `{ force: true }`.
   */
  async getProductById(id, { force = false } = {}) {
    const productId = String(id);
    if (!force && productCache[productId]) {
      return productCache[productId];
    }

    if (!force && inFlightProductRequests[productId]) {
      return inFlightProductRequests[productId];
    }

    const request = api
      .get(`/products/${productId}`, {
        headers: {
          Accept: "application/json",
        },
      })
      .then((response) => {
        const raw = response?.data?.data;
        if (!raw) {
          throw new Error("Product details not found.");
        }
        const mapped = mapApiProductToUI(raw);
        if (!mapped) {
          throw new Error("Product details not found.");
        }
        productCache[productId] = mapped;
        return mapped;
      })
      .finally(() => {
        delete inFlightProductRequests[productId];
      });

    inFlightProductRequests[productId] = request;
    return request;
  },

  async searchProducts(query) {
    const products = await this.getProducts();
    const q = String(query || "").toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        (p.name?.en || "").toLowerCase().includes(q) ||
        (p.name?.ar || "").toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        (p.barcode || "").toLowerCase().includes(q) ||
        (p.category?.name?.en || "").toLowerCase().includes(q) ||
        (p.category?.name?.ar || "").toLowerCase().includes(q)
    );
  },

  async getProductsByCategory(categorySlug) {
    const products = await this.getProducts();
    if (!categorySlug || categorySlug === "all") return products;
    return products.filter((p) => p.category?.slug === categorySlug);
  },

  /**
   * Offers are derived from the shared GET /api/products cache using backend `has_discount`.
   */
  async getOffers({ force = false } = {}) {
    const products = await this.getProducts({ force });
    return products.filter((p) => p.has_discount === true);
  },

  async getFeaturedProducts({ force = false } = {}) {
    const products = await this.getProducts({ force });
    return products.filter((p) => p.is_featured);
  },

  /**
   * Fetch admin product statistics.
   * GET /admin/products/statistics
   */
  async getAdminProductStatistics(token, language = "ar") {
    const response = await api.get("/admin/products/statistics", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Fetches paginated products for the admin dashboard.
   * GET /admin/products?page={page}
   */
  async getAdminProducts(page = 1, token, language = "ar") {
    const response = await api.get("/admin/products", {
      params: { page },
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    const resData = response.data;
    if (resData && Array.isArray(resData.data)) {
      return {
        products: resData.data,
        pagination: resData.pagination || {
          current_page: page,
          last_page: 1,
          total: resData.data.length,
          per_page: 10,
        },
        message: resData.message,
      };
    }
    return {
      products: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
      message: resData?.message,
    };
  },

  /**
   * Fetch full details of a single product for the admin dashboard.
   * GET /admin/products/{product_id}
   */
  async getAdminProductById(productId, token, language = "ar") {
    const response = await api.get(`/admin/products/${productId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Deletes a product from backend (for admins/managers).
   */
  async deleteProduct(id, token) {
    const response = await api.delete(`/admin/delete/product/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
    return response.data;
  },

  /**
   * Create a new product.
   */
  async createProduct(formData, token) {
    const response = await api.post("/admin/create/product", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json",
      },
    });
    return response.data;
  },

  /**
   * Update an existing product.
   */
  async updateProduct(id, formData, token) {
    const response = await api.post(`/admin/update/product/${id}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json",
      },
    });
    return response.data;
  },
};
