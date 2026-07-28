import api from "./api";

export const adminService = {
  /**
   * Get all admins (only accessible to managers)
   * @param {number} page - Page number
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} Mapped response data
   */
  async getAdmins(page = 1, token) {
    const response = await api.get(`/manager/all-admin?page=${page}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  },

  /**
   * Add a new admin (only accessible to managers)
   * @param {FormData} formData - Form data containing name, email, phone, password, password_confirmation, role, and optional image
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} The API response data
   */
  async addAdmin(formData, token) {
    const response = await api.post("/manager/add-admin", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data"
      }
    });
    return response.data;
  },

  /**
   * Update an existing admin (only accessible to managers)
   * @param {number|string} id - Admin user ID
   * @param {FormData} formData - Form data containing name, email, phone, optional password, role, status, and optional image
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} The API response data
   */
  async updateAdmin(id, formData, token) {
    const response = await api.post(`/manager/update-admin/${id}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data"
      }
    });
    return response.data;
  },

  /**
   * Delete an existing admin (only accessible to managers)
   * @param {number|string} id - Admin user ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} The API response data
   */
  async deleteAdmin(id, token) {
    const response = await api.delete(`/manager/delete-admin/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  },

  /**
   * Get details of a single admin (only accessible to managers)
   * @param {number|string} id - Admin user ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} The API response data
   */
  async getAdminById(id, token) {
    const response = await api.get(`/manager/show-admin/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  }
};
