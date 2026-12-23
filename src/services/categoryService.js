import api from "./api";

// Shared in-memory cache & in-flight deduplication for public storefront categories
let cachedPublicCategories = null;
let inFlightPublicCategories = null;

export const resetPublicCategoriesCache = () => {
  cachedPublicCategories = null;
  inFlightPublicCategories = null;
};

/**
 * Resolves the localized display name for a category.
 * Uses `name_ar` for Arabic, `name_en` for English, `name` as primary fallback,
 * then the other language if needed.
 */
export const getLocalizedCategoryName = (category, language = "ar") => {
  if (!category || typeof category !== "object") return "";
  const isArabic = String(language || "ar")
    .trim()
    .toLowerCase()
    .startsWith("ar");
  const nameAr = String(category.name_ar ?? "").trim();
  const nameEn = String(category.name_en ?? "").trim();
  const fallback = String(category.name ?? "").trim();
  const primary = isArabic ? nameAr : nameEn;
  const secondary = isArabic ? nameEn : nameAr;
  return primary || fallback || secondary || "";
};

/**
 * Ensures an API message matches the active dashboard language;
 * falls back to the localized frontend message if the API returned a different language.
 * @param {string|null|undefined} apiMessage
 * @param {string} fallbackText
 * @param {string} language
 * @returns {string}
 */
export const resolveLocalizedMessage = (apiMessage, fallbackText, language) => {
  if (!apiMessage || typeof apiMessage !== "string") return fallbackText;
  const trimmed = apiMessage.trim();
  if (!trimmed) return fallbackText;

  const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
  if (language === "ar" && !hasArabic) return fallbackText;
  if (language === "en" && hasArabic) return fallbackText;
  return trimmed;
};

/**
 * Normalizes backend category object to a consistent structure for the UI.
 * @param {Object} cat - Raw category object from backend
 * @returns {Object|null} Normalized category
 */
export const normalizeCategory = (cat) => {
  if (!cat) return null;

  const isActive =
    cat.is_active === true ||
    cat.is_active === 1 ||
    cat.is_active === "1" ||
    cat.status === "active" ||
    cat.status === true ||
    cat.status === 1;

  const imageUrl = cat.image_url || cat.image || cat.image_path || "";

  return {
    id: cat.id,
    name_ar: cat.name_ar || cat.name || "",
    name_en: cat.name_en || "",
    name: cat.name || cat.name_ar || "",
    slug: cat.slug || "",
    description: cat.description || "",
    image_path: cat.image_path || "",
    image_url: imageUrl,
    sort_order: cat.sort_order ?? 0,
    status:
      typeof cat.status === "string" && (cat.status === "active" || cat.status === "inactive")
        ? cat.status
        : isActive
        ? "active"
        : "inactive",
    is_active: isActive,
    products_count: cat.products_count ?? 0,
    created_at: cat.created_at || "",
    updated_at: cat.updated_at || "",
    // Aliases for backward compatibility across existing modules
    nameAr: cat.name_ar || cat.name || "",
    nameEn: cat.name_en || "",
    image: imageUrl,
    productsCount: cat.products_count ?? 0,
    createdAt: cat.created_at || "",
  };
};

export const categoryService = {
  /**
   * Fetch all active public categories from GET /api/categories without pagination.
   * Preserves exact backend array order (no client-side sorting).
   * Deduplicates concurrent & repeated storefront calls via in-memory cache.
   */
  async getPublicCategories({ force = false } = {}) {
    if (!force && cachedPublicCategories !== null) {
      return cachedPublicCategories;
    }

    if (!force && inFlightPublicCategories) {
      return inFlightPublicCategories;
    }

    const request = api
      .get("/categories", {
        headers: {
          Accept: "application/json",
        },
      })
      .then((response) => {
        const list = Array.isArray(response?.data?.data)
          ? response.data.data
          : [];
        const activeOnly = list
          .map(normalizeCategory)
          .filter((cat) => cat && cat.is_active === true);
        cachedPublicCategories = activeOnly;
        return activeOnly;
      })
      .finally(() => {
        inFlightPublicCategories = null;
      });

    inFlightPublicCategories = request;
    return request;
  },

  /**
   * Fetch paginated categories for the admin dashboard.
   * GET /admin/categories?page={page}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer token
   * @returns {Promise<Object>} Categories list and pagination details
   */
  async getCategories(page = 1, token, language = "ar") {
    const response = await api.get("/admin/categories", {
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
        categories: resData.data.map(normalizeCategory),
        pagination: resData.pagination || {
          current_page: page,
          last_page: 1,
          total: resData.data.length,
          per_page: 10,
        },
      };
    }

    return {
      categories: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
    };
  },

  /**
   * Fetch full details of a single category.
   * GET /admin/categories/{category_id}
   * @param {number|string} categoryId - Category ID
   * @param {string} token - Admin Bearer token
   * @returns {Promise<Object>} Normalized category details
   */
  async getCategoryById(categoryId, token, language = "ar") {
    const response = await api.get(`/admin/categories/${categoryId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });

    const raw = response.data?.data || response.data;
    return normalizeCategory(raw);
  },

  /**
   * Create a new category using multipart/form-data.
   * POST /admin/categories
   * Leaves Content-Type unset so Axios/browser sets multipart boundary automatically.
   * @param {FormData} formData - Category details (name_ar, name_en, description, sort_order, status, optional image)
   * @param {string} token - Admin Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async createCategory(formData, token, language = "ar") {
    const response = await api.post("/admin/categories", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
        "Content-Type": undefined,
      },
    });
    return response.data;
  },

  /**
   * Update an existing category using multipart/form-data.
   * POST /admin/categories/{category_id}
   * Leaves Content-Type unset so Axios/browser sets multipart boundary automatically.
   * @param {number|string} id - Category ID to update
   * @param {FormData} formData - Category details (name_ar, name_en, description, sort_order, status, optional image)
   * @param {string} token - Admin Bearer token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} The API response data
   */
  async updateCategory(id, formData, token, language = "ar") {
    const response = await api.post(`/admin/categories/${id}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
        "Content-Type": undefined,
      },
    });
    return response.data;
  },
};
