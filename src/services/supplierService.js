import api from "./api";

export const supplierService = {
  /**
   * Get all suppliers with pagination and optional search & status filter
   * @param {Object} params - Query params: page, search, name, phone, status
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async getSuppliers(params = {}, token) {
    const queryParams = {};
    if (params.page) queryParams.page = params.page;
    if (params.search && params.search.trim()) queryParams.search = params.search.trim();
    if (params.name && params.name.trim()) queryParams.name = params.name.trim();
    if (params.phone && params.phone.trim()) queryParams.phone = params.phone.trim();
    if (params.status && params.status !== "all") queryParams.status = params.status;

    const response = await api.get("/admin/suppliers", {
      params: queryParams,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * Get details of a single supplier
   * @param {number|string} id - Supplier ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async getSupplierById(id, token) {
    const response = await api.get(`/admin/suppliers/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * Create a new supplier
   * @param {Object} data - Supplier payload
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async createSupplier(data, token) {
    const response = await api.post("/admin/suppliers", data, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    return response.data;
  },

  /**
   * Update supplier details or status via PUT /admin/suppliers/{id}
   * @param {number|string} id - Supplier ID
   * @param {Object} data - Update payload
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async updateSupplier(id, data, token) {
    const response = await api.put(`/admin/suppliers/${id}`, data, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    return response.data;
  },

  /**
   * Toggle supplier status via PUT /admin/suppliers/{id}
   * @param {number|string} id - Supplier ID
   * @param {boolean} isActive - New status boolean
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async updateSupplierStatus(id, isActive, token) {
    // Sends { status: false } or { status: true } as required by Postman
    const response = await api.put(
      `/admin/suppliers/${id}`,
      { status: Boolean(isActive) },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  },
};

