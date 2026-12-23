import api from "./api";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
} from "./pharmacistPurchaseService";

const buildHeaders = (token, language = "ar") => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/json",
  "Accept-Language": language,
});

export const extractDeliveryOrdersList = (resData) => {
  if (!resData) return [];
  if (Array.isArray(resData)) return resData;
  if (Array.isArray(resData.data)) return resData.data;
  if (Array.isArray(resData.data?.data)) return resData.data.data;
  if (Array.isArray(resData.delivery_orders)) return resData.delivery_orders;
  if (Array.isArray(resData.delivery_orders?.data)) {
    return resData.delivery_orders.data;
  }
  if (Array.isArray(resData.data?.delivery_orders)) {
    return resData.data.delivery_orders;
  }
  if (Array.isArray(resData.data?.delivery_orders?.data)) {
    return resData.data.delivery_orders.data;
  }
  if (Array.isArray(resData.orders)) return resData.orders;
  if (Array.isArray(resData.data?.orders)) return resData.data.orders;
  return extractListFromResponse(resData);
};

export const extractDeliveryOrdersPagination = (
  resData,
  fallbackPage = 1,
  listLength = 0
) => {
  const pag =
    resData?.pagination ||
    resData?.meta ||
    resData?.data?.pagination ||
    resData?.data?.meta ||
    resData?.delivery_orders?.pagination ||
    resData?.delivery_orders?.meta ||
    resData?.data?.delivery_orders?.pagination ||
    resData?.data?.delivery_orders?.meta ||
    (resData?.delivery_orders?.current_page !== undefined
      ? resData.delivery_orders
      : resData?.data?.delivery_orders?.current_page !== undefined
      ? resData.data.delivery_orders
      : null);

  if (pag) {
    return {
      current_page: Number(pag.current_page) || fallbackPage,
      last_page: Number(pag.last_page) || 1,
      per_page: Number(pag.per_page) || listLength || 10,
      total:
        pag.total !== undefined && pag.total !== null
          ? Number(pag.total)
          : listLength,
    };
  }

  return extractPaginationFromResponse(resData, fallbackPage, listLength);
};

export const pharmacistDeliveryOrderService = {
  /**
   * GET /api/pharmacist/delivery-orders?page={page}
   */
  getDeliveryOrders: async (page = 1, token, language = "ar") => {
    const response = await api.get("/pharmacist/delivery-orders", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all delivery order pages (1..last_page) when client-side search/filter is active.
   */
  getAllDeliveryOrders: async (token, language = "ar") => {
    const firstRes = await pharmacistDeliveryOrderService.getDeliveryOrders(
      1,
      token,
      language
    );
    const firstItems = extractDeliveryOrdersList(firstRes);
    const firstPag = extractDeliveryOrdersPagination(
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
        pharmacistDeliveryOrderService.getDeliveryOrders(
          pageNum,
          token,
          language
        )
      )
    );

    const combined = [...firstItems];
    restResponses.forEach((res) => {
      combined.push(...extractDeliveryOrdersList(res));
    });
    return combined;
  },

  /**
   * GET /api/pharmacist/delivery-orders/{delivery_order_id}
   */
  getDeliveryOrderById: async (deliveryOrderId, token, language = "ar") => {
    const response = await api.get(
      `/pharmacist/delivery-orders/${deliveryOrderId}`,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },

  /**
   * POST /api/pharmacist/delivery-orders
   */
  createDeliveryOrder: async (payload, token, language = "ar") => {
    const response = await api.post("/pharmacist/delivery-orders", payload, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * PUT /api/pharmacist/delivery-orders/{delivery_order_id}
   */
  updateDeliveryOrder: async (
    deliveryOrderId,
    payload,
    token,
    language = "ar"
  ) => {
    const response = await api.put(
      `/pharmacist/delivery-orders/${deliveryOrderId}`,
      payload,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },

  /**
   * POST /api/pharmacist/delivery-orders/{delivery_order_id}/cancel
   */
  cancelDeliveryOrder: async (deliveryOrderId, token, language = "ar") => {
    const response = await api.post(
      `/pharmacist/delivery-orders/${deliveryOrderId}/cancel`,
      {},
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },
};
