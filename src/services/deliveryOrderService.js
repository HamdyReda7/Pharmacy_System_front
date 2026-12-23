import api from "./api";

/**
 * Service for Admin Delivery Orders.
 * Available endpoints:
 * - GET /admin/delivery-orders?page={page}
 * - GET /admin/delivery-orders/{id}
 */
export const deliveryOrderService = {
  /**
   * Fetch paginated delivery orders for the admin dashboard.
   * GET /admin/delivery-orders?page={page}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Delivery orders list, pagination, and message
   */
  async getAdminDeliveryOrders(page = 1, token, language = "ar") {
    const response = await api.get("/admin/delivery-orders", {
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
        orders: resData.data,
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
      orders: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
      message: resData?.message,
    };
  },

  /**
   * Fetch full details of a single delivery order.
   * GET /admin/delivery-orders/{id}
   * @param {number|string} orderId - Delivery order ID
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Delivery order details API response
   */
  async getAdminDeliveryOrderById(orderId, token, language = "ar") {
    const response = await api.get(`/admin/delivery-orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Fetch paginated store orders for the admin dashboard.
   * GET /admin/orders?page={page}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Store orders list, pagination, and message
   */
  async getAdminStoreOrders(page = 1, token, language = "ar") {
    const response = await api.get("/admin/orders", {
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
        orders: resData.data,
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
      orders: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: 10 },
      message: resData?.message,
    };
  },

  /**
   * Fetch full details of a single store order.
   * GET /admin/orders/{order_id}
   * @param {number|string} orderId - Store order ID
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Store order details API response
   */
  async getAdminStoreOrderById(orderId, token, language = "ar") {
    const response = await api.get(`/admin/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },
};

export default deliveryOrderService;
