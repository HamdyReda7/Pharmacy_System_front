import api from "./api";

/**
 * Service for Admin Sales Returns.
 * Available endpoints:
 * - GET /admin/sales-returns?page={page}
 * - GET /admin/sales-returns/{sales_return_id}
 */
export const salesReturnService = {
  /**
   * Fetch paginated sales returns for the admin dashboard.
   * GET /admin/sales-returns?page={page}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Sales returns list, pagination, and message
   */
  async getAdminSalesReturns(page = 1, token, language = "ar") {
    const response = await api.get("/admin/sales-returns", {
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
        returns: resData.data,
        pagination: resData.pagination || {
          current_page: page,
          last_page: 1,
          total: resData.data.length,
          per_page: resData.data.length || 10,
        },
        message: resData.message,
      };
    }
    return {
      returns: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
      message: resData?.message,
    };
  },

  /**
   * Fetch full details of a single sales return.
   * GET /admin/sales-returns/{sales_return_id}
   * @param {number|string} salesReturnId - Sales return ID
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Sales return details API response
   */
  async getAdminSalesReturnById(salesReturnId, token, language = "ar") {
    const response = await api.get(`/admin/sales-returns/${salesReturnId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },
};

export default salesReturnService;
