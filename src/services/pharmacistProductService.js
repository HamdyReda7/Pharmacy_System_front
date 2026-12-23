import axios from "axios";
import api from "./api";
import { normalizeCategory } from "./categoryService";

/**
 * Pharmacist Products Management Service
 * Endpoints under /pharmacist/products using the unified Bearer token from AuthContext.
 */
export const pharmacistProductService = {
  /**
   * Get paginated products for pharmacist.
   * GET /pharmacist/products?page={page}
   * @param {number} page
   * @param {string} token
   * @param {string} [language="ar"]
   * @returns {Promise<Object>}
   */
  async getProducts(page = 1, token, language = "ar") {
    const response = await api.get("/pharmacist/products", {
      params: { page },
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });

    const resData = response.data;
    const products = Array.isArray(resData?.data) ? resData.data : [];

    return {
      success: resData?.success !== false,
      message: resData?.message || "",
      products,
      pagination: resData?.pagination || {
        current_page: page,
        last_page: 1,
        per_page: products.length || 5,
        total: products.length,
      },
    };
  },

  /**
   * Get full details of a single product by ID.
   * GET /pharmacist/products/{product_id}
   * @param {number|string} productId
   * @param {string} token
   * @param {string} [language="ar"]
   * @returns {Promise<Object>}
   */
  async getProductById(productId, token, language = "ar") {
    const response = await api.get(`/pharmacist/products/${productId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });

    const resData = response.data;
    return {
      success: resData?.success !== false,
      message: resData?.message || "",
      product: resData?.data || resData,
    };
  },

  /**
   * Create a new product (multipart/form-data).
   * POST /pharmacist/products
   * Leaves Content-Type unset so Axios sets the multipart boundary automatically.
   * @param {FormData} formData
   * @param {string} token
   * @param {string} [language="ar"]
   * @returns {Promise<Object>}
   */
  async createProduct(formData, token, language = "ar") {
    const response = await api.post("/pharmacist/products", formData, {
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
   * Update an existing product (multipart/form-data).
   * POST /pharmacist/products/{product_id}
   * Leaves Content-Type unset so Axios sets the multipart boundary automatically.
   * @param {number|string} productId
   * @param {FormData} formData
   * @param {string} token
   * @param {string} [language="ar"]
   * @returns {Promise<Object>}
   */
  async updateProduct(productId, formData, token, language = "ar") {
    const response = await api.post(`/pharmacist/products/${productId}`, formData, {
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
   * Fetch all categories available to the pharmacist for product creation.
   * Tries /pharmacist/categories then public /categories (with pagination support),
   * using an isolated request so an unsupported 403/404 route does not clear the session.
   * @param {string} token
   * @param {string} [language="ar"]
   * @returns {Promise<Array>}
   */
  async getCategories(token, language = "ar") {
    const baseURL = import.meta.env.VITE_API_URL;
    if (!baseURL) return [];

    const headers = {
      Accept: "application/json",
      "Accept-Language": language,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const fetchAllFromEndpoint = async (endpoint) => {
      const firstRes = await axios.get(`${baseURL}${endpoint}`, {
        params: { page: 1, per_page: 100 },
        headers,
      });
      const firstData = firstRes.data;
      const list = Array.isArray(firstData?.data)
        ? firstData.data
        : Array.isArray(firstData)
        ? firstData
        : [];
      const lastPage = Math.max(
        1,
        Number(firstData?.pagination?.last_page || firstData?.meta?.last_page) || 1
      );

      let all = [...list];
      if (lastPage > 1) {
        const restPromises = [];
        for (let p = 2; p <= lastPage; p += 1) {
          restPromises.push(
            axios.get(`${baseURL}${endpoint}`, {
              params: { page: p, per_page: 100 },
              headers,
            })
          );
        }
        const restResults = await Promise.all(restPromises);
        restResults.forEach((r) => {
          const items = Array.isArray(r.data?.data) ? r.data.data : [];
          all = all.concat(items);
        });
      }

      return all.map(normalizeCategory).filter(Boolean);
    };

    for (const endpoint of ["/pharmacist/categories", "/categories"]) {
      try {
        const categories = await fetchAllFromEndpoint(endpoint);
        if (categories.length > 0) {
          return categories;
        }
      } catch {
        // Try next available endpoint
      }
    }

    return [];
  },

  /**
   * Fetch pharmacist categories list directly using the shared api client.
   * GET /pharmacist/categories
   * @param {string} token
   * @param {string} [language="ar"]
   * @param {number} [page=1]
   * @returns {Promise<Object>}
   */
  async getPharmacistCategories(token, language = "ar", page = 1) {
    const response = await api.get("/pharmacist/categories", {
      params: { page },
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    const resData = response.data;
    const list = Array.isArray(resData?.data) ? resData.data : [];
    return {
      categories: list.map(normalizeCategory).filter(Boolean),
      pagination: resData?.pagination || null,
    };
  },
};
