import api from "./api";

/**
 * Normalizes backend category object to the structure expected by the UI.
 * @param {Object} cat - Raw category object from backend
 * @returns {Object} Normalized category
 */
export const normalizeCategory = (cat) => {
  if (!cat) return null;
  return {
    id: cat.id,
    nameAr: cat.name || "",
    nameEn: cat.name_en || "",
    image: cat.image || cat.image_path || "",
    status: cat.status ?? true,
    productsCount: cat.products_count || 0,
    createdAt: cat.created_at || ""
  };
};

export const categoryService = {
  /**
   * Fetch paginated categories for the admin dashboard.
   * @param {number} page - Page number
   * @param {string} token - Admin token
   * @returns {Promise<Object>} Categories list and pagination details
   */
  async getCategories(page = 1, token) {
    const response = await api.get(`/admin/categories?page=${page}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    if (response.data && Array.isArray(response.data.data)) {
      return {
        categories: response.data.data.map(normalizeCategory),
        pagination: response.data.pagination || {
          current_page: page,
          last_page: 1,
          total: response.data.data.length,
          per_page: 10
        }
      };
    }
    return { categories: [], pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 } };
  },

  /**
   * Create a new category using multipart/form-data.
   * @param {FormData} formData - Category details (name_ar, name_en, image file)
   * @param {string} token - Admin Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async createCategory(formData, token) {
    const response = await api.post("/admin/create/category", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json"
      }
    });
    return response.data;
  },

  /**
   * Update an existing category.
   * @param {number|string} id - Category ID to update
   * @param {FormData} formData - Category details (name_ar, name_en, optional image file)
   * @param {string} token - Admin Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async updateCategory(id, formData, token) {
    const response = await api.post(`/admin/update/category/${id}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json"
      }
    });
    return response.data;
  },

  /**
   * Delete a category.
   * @param {number|string} id - Category ID to delete
   * @param {string} token - Admin Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async deleteCategory(id, token) {
    const response = await api.delete(`/admin/delete/category/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  }
};
