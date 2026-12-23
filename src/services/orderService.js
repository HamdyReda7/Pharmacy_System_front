import api from "./api";

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=600&h=600&fit=crop&q=80";

export const normalizeOrder = (order) => {
  if (!order) return null;

  const items = (order.items || order.products || []).map(item => {
    const productData = item.product || item;
    
    const name = {
      en: productData.title_en || productData.name_en || (productData.name && typeof productData.name === "object" ? productData.name.en : productData.name) || "",
      ar: productData.title_ar || productData.name_ar || (productData.name && typeof productData.name === "object" ? productData.name.ar : productData.name) || ""
    };

    const images = Array.isArray(productData.images) 
      ? productData.images.filter(Boolean) 
      : (productData.images ? [productData.images] : []);
    const thumbnail = productData.thumbnail || images[0] || productData.image || FALLBACK_IMAGE;

    return {
      id: item.id || productData.id,
      name,
      thumbnail,
      quantity: Number(item.quantity || 0),
      price: parseFloat(item.price || productData.price || 0),
      total: parseFloat(item.total || item.item_total || (Number(item.quantity || 0) * parseFloat(item.price || productData.price || 0)))
    };
  });

  return {
    id: order.id,
    orderNumber: order.order_number || order.number || `ORD-${order.id}`,
    createdAt: order.created_at || order.date || "",
    status: order.status || "pending",
    totalPrice: parseFloat(order.total_price || order.total || 0),
    notes: order.notes || "",
    customerName: order.name || (order.customer && typeof order.customer === "object" ? order.customer.name : "") || "",
    customerPhone: order.phone || (order.customer && typeof order.customer === "object" ? order.customer.phone : "") || "",
    governorate: order.governorate || "",
    address: order.address || "",
    items
  };
};

export const orderService = {
  /**
   * Submit checkout order to the backend.
   * POST /api/orders
   * @param {Object} orderData - Order payload matching API contract
   * @param {string} token - User's authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} API response
   */
  async createOrder(orderData, token, language = "ar") {
    const response = await api.post("/orders", orderData, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      }
    });
    return response.data;
  },

  /**
   * Get all orders of the authenticated user (legacy helper preserved).
   * @param {string} token - User's authorization token
   * @returns {Promise<Array>} List of normalized orders
   */
  async getMyOrders(token) {
    const response = await api.get("/my-orders", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    if (response.data && response.data.status && Array.isArray(response.data.data)) {
      return response.data.data.map(normalizeOrder);
    }
    return [];
  },

  /**
   * Get paginated orders for the authenticated customer.
   * GET /api/orders?page={page}
   */
  async getCustomerOrders(page = 1, token, language = "ar") {
    const response = await api.get(`/orders?page=${Number(page) || 1}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Get full details for a single authenticated customer order.
   * GET /api/orders/{order_id}
   */
  async getCustomerOrderById(orderId, token, language = "ar") {
    const response = await api.get(`/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Cancel a pending customer order.
   * POST /api/orders/{order_id}/cancel
   */
  async cancelCustomerOrder(orderId, token, language = "ar") {
    const response = await api.post(
      `/orders/${orderId}/cancel`,
      {},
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
   * Get all orders in a paginated way (for admins/managers).
   * @param {number} page - Page number
   * @param {string} token - User's authorization token
   * @returns {Promise<Object>} Mapped orders list and pagination
   */
  async getAllOrders(page = 1, token) {
    const response = await api.get(`/admin/all/orders?page=${page}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    if (response.data && Array.isArray(response.data.data)) {
      return {
        orders: response.data.data.map(normalizeOrder),
        pagination: response.data.pagination || {
          current_page: 1,
          last_page: 1,
          total: response.data.data.length,
          per_page: response.data.data.length
        }
      };
    }
    return { orders: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } };
  },

  /**
   * Update the status of a specific order (for admins/managers).
   * @param {number|string} orderId - Order ID
   * @param {string} status - New order status (pending, processing, completed, cancelled)
   * @param {string} token - User's authorization token
   * @returns {Promise<Object>} The API response data
   */
  async updateOrderStatus(orderId, status, token) {
    const validStatuses = ["pending", "processing", "completed", "cancelled"];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status: ${status}. Allowed values: ${validStatuses.join(", ")}`);
    }
    const response = await api.post(`/admin/update/order/${orderId}/status`, { status }, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    return response.data;
  }
};

