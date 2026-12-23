import api from "./api";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
} from "./pharmacistPurchaseService";
import { sanitizeOrderStatusPatchPayload } from "../pages/Dashboard/pharmacist/Orders/orderStatusHelpers";

const buildHeaders = (token, language = "ar") => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/json",
  "Accept-Language": language,
});

export const pharmacistOrderService = {
  /**
   * GET /api/pharmacist/orders?page={page}
   */
  getOrders: async (page = 1, token, language = "ar") => {
    const response = await api.get("/pharmacist/orders", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all order pages (1..last_page) when client-side search/filtering is active.
   */
  getAllOrders: async (token, language = "ar") => {
    const firstRes = await pharmacistOrderService.getOrders(1, token, language);
    const firstItems = extractListFromResponse(firstRes);
    const firstPag = extractPaginationFromResponse(
      firstRes,
      1,
      firstItems.length
    );
    const lastPage = Math.max(1, Number(firstPag.last_page) || 1);

    if (lastPage <= 1) {
      return firstItems;
    }

    const pageNumbers = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
    const restResponses = await Promise.all(
      pageNumbers.map((pageNum) =>
        pharmacistOrderService.getOrders(pageNum, token, language)
      )
    );

    const combined = [...firstItems];
    restResponses.forEach((res) => {
      combined.push(...extractListFromResponse(res));
    });
    return combined;
  },

  /**
   * GET /api/pharmacist/orders/{order_id}
   */
  getOrderById: async (orderId, token, language = "ar") => {
    const response = await api.get(`/pharmacist/orders/${orderId}`, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * PATCH /api/pharmacist/orders/{order_id}/status
   */
  updateOrderStatus: async (orderId, payload, token, language = "ar") => {
    const cleanPayload = sanitizeOrderStatusPatchPayload(payload);

    const response = await api.patch(
      `/pharmacist/orders/${orderId}/status`,
      cleanPayload,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },
};
