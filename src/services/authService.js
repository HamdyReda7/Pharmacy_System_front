import api from "./api";

export const authService = {
  /**
   * Register a new user
   * @param {Object} data - { name, email, phone, password, password_confirmation }
   * @returns {Promise<Object>} The API response data
   */
  async register(data) {
    const response = await api.post("/register", data);
    return response.data;
  },

  /**
   * Log in user
   * @param {Object} credentials - { email, password }
   * @returns {Promise<Object>} The API response data
   */
  async login(credentials) {
    const response = await api.post("/login", credentials);
    return response.data;
  },

  /**
   * Log out user
   * @param {string} token - The Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async logout(token) {
    const response = await api.post("/logout", {}, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  },

  /**
   * Get user profile (placeholder)
   */
  async getProfile() {
    // TODO: Implement getProfile
    throw new Error("getProfile() not implemented yet.");
  },

  /**
   * Update user profile
   * @param {FormData} formData - Multipart form data
   * @param {string} token - The Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async updateProfile(formData, token) {
    const response = await api.post("/update-profile", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data"
      }
    });
    return response;
  },

  /**
   * Delete user account
   * @param {string} token - The Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async deleteAccount(token) {
    const response = await api.delete("/delete-account", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  }
};
