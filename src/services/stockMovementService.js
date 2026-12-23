import api from "./api";

/**
 * Service for Admin Stock Movements.
 * Available endpoint:
 * - GET /admin/stock-movements?page={page}
 */
export const stockMovementService = {
  /**
   * Fetch paginated stock movements for the admin dashboard.
   * GET /admin/stock-movements?page={page}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Stock movements list, pagination, and message
   */
  async getAdminStockMovements(page = 1, token, language = "ar") {
    const response = await api.get("/admin/stock-movements", {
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
        movements: resData.data,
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
      movements: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
      message: resData?.message,
    };
  },
};

export default stockMovementService;
