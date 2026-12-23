import api from "./api";

/**
 * Service for Admin Invoices.
 * Available endpoints:
 * - GET /admin/invoices?page={page}
 * - GET /admin/invoices/{invoice_id}
 */
export const invoiceService = {
  /**
   * Fetch paginated invoices for the admin dashboard.
   * GET /admin/invoices?page={page}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Invoices list, pagination, and message
   */
  async getAdminInvoices(page = 1, token, language = "ar") {
    const response = await api.get("/admin/invoices", {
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
        invoices: resData.data,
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
      invoices: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
      message: resData?.message,
    };
  },

  /**
   * Fetch full details of a single invoice.
   * GET /admin/invoices/{invoice_id}
   * @param {number|string} invoiceId - Invoice ID
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Invoice details API response
   */
  async getAdminInvoiceById(invoiceId, token, language = "ar") {
    const response = await api.get(`/admin/invoices/${invoiceId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },
};

export default invoiceService;
