import api from "./api";

export const userService = {
  /**
   * Get all users (customers)
   * @param {number} page - Page number
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} Mapped response data
   */
  async getUsers(page = 1, token) {
    const response = await api.get(`/admin/users?page=${page}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  },

  /**
   * Get details of a single user
   * @param {number|string} id - User ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} The API response data
   */
  async getUserById(id, token) {
    const response = await api.get(`/admin/show/user/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  }
};
