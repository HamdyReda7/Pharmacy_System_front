import api from "./api";

export const userService = {
  /**
   * Get all users (customers)
   * @param {number} page - Page number
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} Mapped response data
   */
  async getUsers(page = 1, token, search = "", language = "ar") {
    const response = await api.get("/admin/users", {
      params: {
        page,
        search,
      },
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });

    return response.data;
  },

  /**
   * Get details of a single user
   * @param {number|string} id - User ID
   * @param {string} token - Bearer authentication token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} The API response data
   */
  async getUserById(id, token, language = "ar") {
    const response = await api.get(`/admin/users/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });

    return response.data;
  },

  /**
   * Update user status (Active / Inactive)
   * @param {number|string} userId - User ID
   * @param {boolean} status - New status
   * @param {string} token - Bearer authentication token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} The API response data
   */
  async updateUserStatus(userId, status, token, language = "ar") {
    const response = await api.patch(
      `/admin/users/${userId}/status`,
      { status },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Accept-Language": language,
        },
      }
    );

    return response.data;
  },

  /**
   * Get paginated direct (walk-in) pharmacy customers
   * GET /admin/customers?page={page}
   * @param {number} page - Page number
   * @param {string} token - Bearer authentication token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} The API response data
   */
  async getDirectCustomers(page = 1, token, language = "ar") {
    const response = await api.get("/admin/customers", {
      params: { page },
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });

    return response.data;
  },

  /**
   * Get details and invoices history of a direct pharmacy customer
   * GET /admin/customers/{customer_id}
   * @param {number|string} customerId - Customer ID
   * @param {string} token - Bearer authentication token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} The API response data
   */
  async getDirectCustomerById(customerId, token, language = "ar") {
    const response = await api.get(`/admin/customers/${customerId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });

    return response.data;
  },
};
