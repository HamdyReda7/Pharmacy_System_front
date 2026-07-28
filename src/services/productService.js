import api from "./api";

// In-memory cache for product details
const productCache = {};

// Default fallback image if API has no images
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=600&h=600&fit=crop&q=80";

/**
 * Normalizes backend product object to the structure expected by the frontend UI.
 * This decouples components from the API response format.
 * @param {Object} apiProduct - Raw product from the backend
 * @returns {Object} Normalised product for UI
 */
export const mapApiProductToUI = (apiProduct) => {
  if (!apiProduct) return null;

  const priceAfter = parseFloat(apiProduct.price_after) || 0;
  const priceBefore = apiProduct.price_before ? parseFloat(apiProduct.price_before) : null;
  
  // Calculate discount percentage
  let discountPercentage = 0;
  if (priceBefore && priceBefore > priceAfter) {
    discountPercentage = Math.round(((priceBefore - priceAfter) / priceBefore) * 100);
  }

  // Determine if it is an offer
  const isOffer = priceBefore !== null && priceBefore > priceAfter;

  // Resolve category format
  const categorySlug = apiProduct.category?.name_en?.toLowerCase().replace(/\s+/g, "-") || "general";
  const categoryName = {
    en: apiProduct.category?.name_en || "General",
    ar: apiProduct.category?.name_ar || "عام"
  };

  // Resolve thumbnail and images
  const apiImages = Array.isArray(apiProduct.images) ? apiProduct.images.filter(Boolean) : [];
  const thumbnail = apiImages.length > 0 ? apiImages[0] : FALLBACK_IMAGE;
  const images = apiImages.length > 0 ? apiImages : [thumbnail];

  return {
    id: apiProduct.id,
    sku: `PH-${apiProduct.category?.id || "00"}-${String(apiProduct.id).padStart(4, "0")}`,
    barcode: apiProduct.barcode || `BAR-${apiProduct.id}`,
    name: {
      en: apiProduct.title_en || "",
      ar: apiProduct.title_ar || ""
    },
    brand: apiProduct.brand || "Pharmacy",
    category: {
      id: apiProduct.category?.id || 1,
      slug: categorySlug,
      name: categoryName
    },
    subcategory: {
      en: apiProduct.subcategory_en || "Wellness",
      ar: apiProduct.subcategory_ar || "العناية والصحة"
    },
    description: {
      en: apiProduct.description_en || "",
      ar: apiProduct.description_ar || ""
    },
    short_description: {
      en: apiProduct.description_en ? (apiProduct.description_en.slice(0, 80) + "...") : "",
      ar: apiProduct.description_ar ? (apiProduct.description_ar.slice(0, 80) + "...") : ""
    },
    price: priceAfter,
    old_price: priceBefore,
    discount_percentage: discountPercentage,
    currency: "EGP",
    rating: apiProduct.rating || 4.5,
    reviews_count: apiProduct.reviews_count || 10,
    stock: apiProduct.quantity || 0,
    in_stock: (apiProduct.quantity || 0) > 0,
    is_offer: isOffer,
    is_featured: apiProduct.is_featured || false,
    thumbnail: thumbnail,
    images: images,
    sizes: apiProduct.sizes || ["Standard"],
    country: apiProduct.country || "Egypt",
    usage: {
      en: apiProduct.usage_en || "Apply/take as directed by your physician or label directions.",
      ar: apiProduct.usage_ar || "يستخدم أو يؤخذ حسب توجيهات الطبيب أو النشرة المرفقة."
    },
    benefits: {
      en: apiProduct.benefits_en || ["Premium health formula", "Certified ingredients"],
      ar: apiProduct.benefits_ar || ["تركيبة صحية ممتازة", "مكونات معتمدة"]
    },
    warnings: {
      en: apiProduct.warnings_en || "For external use or standard precaution. Keep out of reach of children.",
      ar: apiProduct.warnings_ar || "للاستعمال الخارجي أو الاحتياط القياسي. يُحفظ بعيداً عن متناول الأطفال."
    },
    storage: {
      en: apiProduct.storage_en || "Store below 25°C in a dry place.",
      ar: apiProduct.storage_ar || "يُحفظ في مكان جاف أقل من 25 درجة مئوية."
    },
    specifications: {
      "Form": apiProduct.form || "Tablets",
      "Active Ingredient": apiProduct.active_ingredient || "Pharmaceutical formula",
      "Prescription": apiProduct.prescription_required ? "Required" : "Not Required"
    },
    status: apiProduct.status ?? true,
    created_at: apiProduct.created_at || ""
  };
};

export const productService = {
  /**
   * Fetches all products from the backend.
   * Runs once for listings.
   * @returns {Promise<Array>} List of mapped products
   */
  async getProducts() {
    const response = await api.get("/products");
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data.map(mapApiProductToUI);
    }
    return [];
  },

  /**
   * Fetches detailed single product by ID.
   * Utilizes in-memory session cache.
   * @param {number|string} id - Product ID
   * @returns {Promise<Object>} Mapped product details
   */
  async getProductById(id) {
    const productId = String(id);
    if (productCache[productId]) {
      return productCache[productId];
    }
    const response = await api.get(`/show/product/${productId}`);
    if (response.data && response.data.data) {
      const mapped = mapApiProductToUI(response.data.data);
      productCache[productId] = mapped;
      return mapped;
    }
    throw new Error("Product details not found.");
  },

  /* ==========================================================================
     Future Ready Methods (Placeholders)
     ========================================================================== */
  async searchProducts(query) {
    // Placeholder for future query search
    const products = await this.getProducts();
    const q = String(query).toLowerCase().trim();
    if (!q) return products;
    return products.filter(p => 
      p.name.en.toLowerCase().includes(q) || 
      p.name.ar.includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.name.en.toLowerCase().includes(q)
    );
  },

  async getProductsByCategory(categorySlug) {
    const products = await this.getProducts();
    if (!categorySlug || categorySlug === "all") return products;
    return products.filter(p => p.category.slug === categorySlug);
  },

  async getOffers() {
    const response = await api.get("/product/offers");
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data.map(mapApiProductToUI);
    }
    return [];
  },

  async getFeaturedProducts() {
    const products = await this.getProducts();
    return products.filter(p => p.is_featured);
  },

  /**
   * Fetches paginated products for the admin dashboard.
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @returns {Promise<Object>} Mapped products list and pagination
   */
  async getAdminProducts(page = 1, token) {
    const response = await api.get(`/admin/products?page=${page}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    if (response.data && Array.isArray(response.data.data)) {
      return {
        products: response.data.data.map(mapApiProductToUI),
        pagination: response.data.pagination || {
          current_page: page,
          last_page: 1,
          total: response.data.data.length,
          per_page: 10
        }
      };
    }
    return { products: [], pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 } };
  },

  /**
   * Deletes a product from backend (for admins/managers).
   * @param {number|string} id - Product ID to delete
   * @param {string} token - Admin Bearer authorization token
   * @returns {Promise<Object>} API response data
   */
  async deleteProduct(id, token) {
    const response = await api.delete(`/admin/delete/product/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  },

  /**
   * Create a new product.
   * @param {FormData} formData - Product details (category_id, title_ar, title_en, description_ar, description_en, price_before, price_after, quantity, images[])
   * @param {string} token - Admin Bearer authorization token
   * @returns {Promise<Object>} API response data
   */
  async createProduct(formData, token) {
    const response = await api.post("/admin/create/product", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json"
      }
    });
    return response.data;
  },

  /**
   * Update an existing product.
   * @param {number|string} id - Product ID to update
   * @param {FormData} formData - Product details (category_id, title_ar, title_en, description_ar, description_en, price_before, price_after, quantity, images[], delete_images[])
   * @param {string} token - Admin Bearer authorization token
   * @returns {Promise<Object>} API response data
   */
  async updateProduct(id, formData, token) {
    const response = await api.post(`/admin/update/product/${id}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json"
      }
    });
    return response.data;
  }
};
