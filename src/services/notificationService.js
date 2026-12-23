import api from "./api";

/**
 * Unified Notifications Service for all roles (Admin, Manager, Pharmacist, Cashier, Customer).
 * Endpoints:
 * - GET    /notifications?page={page}&per_page={per_page}&unread_only={1}
 * - GET    /notifications/unread-count
 * - PATCH  /notifications/{notification_id}/read
 * - PATCH  /notifications/read-all
 * - DELETE /notifications/{notification_id}
 */
export const notificationService = {
  /**
   * API 1: Fetch paginated notifications.
   * @param {Object} params - { page, per_page, unread_only }
   * @param {string} token - Bearer token
   * @param {string} [language="ar"] - Active UI language
   */
  async getNotifications(
    { page = 1, per_page = 15, unread_only = false } = {},
    token,
    language = "ar"
  ) {
    const queryParams = { page, per_page };
    if (unread_only) {
      queryParams.unread_only = 1;
    }

    const response = await api.get("/notifications", {
      params: queryParams,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * API 2: Fetch unread notifications count.
   * @param {string} token - Bearer token
   * @param {string} [language="ar"] - Active UI language
   */
  async getUnreadCount(token, language = "ar") {
    const response = await api.get("/notifications/unread-count", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * API 3: Mark a single notification as read (no request body).
   * @param {string} notificationId - Notification UUID/ID
   * @param {string} token - Bearer token
   * @param {string} [language="ar"] - Active UI language
   */
  async markAsRead(notificationId, token, language = "ar") {
    const response = await api.patch(
      `/notifications/${notificationId}/read`,
      undefined,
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
   * API 4: Mark all notifications as read (no request body).
   * Note: Response has { success, message, unread_count } without `data`.
   * @param {string} token - Bearer token
   * @param {string} [language="ar"] - Active UI language
   */
  async markAllAsRead(token, language = "ar") {
    const response = await api.patch("/notifications/read-all", undefined, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * API 5: Delete a single notification (no request body).
   * @param {string} notificationId - Notification UUID/ID
   * @param {string} token - Bearer token
   * @param {string} [language="ar"] - Active UI language
   */
  async deleteNotification(notificationId, token, language = "ar") {
    const response = await api.delete(`/notifications/${notificationId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },
};

export default notificationService;
