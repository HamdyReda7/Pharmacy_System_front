import api from "./api";

/**
 * Service for Admin Batches management.
 * Available endpoints:
 * - GET /admin/batches?page={page}
 * - GET /admin/batches/{batch_id}
 */
export const batchService = {
  /**
   * Fetch paginated batches for the admin dashboard.
   * GET /admin/batches?page={page}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Batches list, pagination, and message
   */
  async getAdminBatches(page = 1, token, language = "ar") {
    const response = await api.get("/admin/batches", {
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
        batches: resData.data,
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
      batches: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
      message: resData?.message,
    };
  },

  /**
   * Fetch full details of a single batch.
   * GET /admin/batches/{batch_id}
   * @param {number|string} batchId - Batch ID
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Batch details API response
   */
  async getAdminBatchById(batchId, token, language = "ar") {
    const response = await api.get(`/admin/batches/${batchId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },
};

export default batchService;
