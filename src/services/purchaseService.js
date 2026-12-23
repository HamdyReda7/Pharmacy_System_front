import api from "./api";

export const purchaseService = {
  /**
   * Get paginated list of purchase invoices
   * GET /admin/purchases?page=1
   * @param {Object} params - Query params (e.g. page)
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async getPurchases(params = {}, token) {
    const queryParams = {
      page: params.page || 1,
    };

    const response = await api.get("/admin/purchases", {
      params: queryParams,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * Get full details of a specific purchase invoice
   * GET /admin/purchases/{purchase_id}
   * @param {number|string} purchaseId - Purchase ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async getPurchaseById(purchaseId, token) {
    const response = await api.get(`/admin/purchases/${purchaseId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * Submit unit costs for purchase items and confirm the purchase invoice
   * POST /admin/purchases/{purchase_id}/costs
   * @param {number|string} purchaseId - Purchase ID
   * @param {Array<{purchase_item_id: number|string, unit_cost: number}>} items - Item costs payload
   * @param {string} token - Bearer authentication token
   * @param {number} [discountAmount=0] - Global invoice discount amount (root-level)
   * @returns {Promise<Object>} API response data
   */
  async submitPurchaseCosts(purchaseId, items, token, discountAmount = 0) {
    const payload = {
      items,
      discount_amount: Number(Number(discountAmount || 0).toFixed(2)),
    };

    const response = await api.post(
      `/admin/purchases/${purchaseId}/costs`,
      payload,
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

