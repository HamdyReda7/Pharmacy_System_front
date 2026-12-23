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

/**
 * Cashier Invoices, Delivery Orders & Payments Service
 * Documented endpoints under /cashier (via Axios Client VITE_API_URL):
 * - GET /api/cashier/invoices?page={page}
 * - GET /api/cashier/invoices/{invoice_id}
 * - POST /api/cashier/invoices (Direct / Offline Sale)
 * - POST /api/cashier/invoices/{invoice_id}/payments
 * - GET /api/cashier/delivery-orders?page={page}
 * - GET /api/cashier/delivery-orders/{delivery_order_id}
 * - POST /api/cashier/delivery-orders/{delivery_order_id}/invoice
 * - GET /api/cashier/products
 */
export const cashierInvoiceService = {
  /**
   * GET /api/cashier/invoices?page={page}
   */
  async getInvoices(page = 1, token, language = "ar") {
    const response = await api.get("/cashier/invoices", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    const resData = response.data;
    const invoices = extractListFromResponse(resData);
    const pagination = extractPaginationFromResponse(
      resData,
      page,
      invoices.length
    );

    return {
      success: resData?.success !== false,
      message: resData?.message || "",
      invoices,
      pagination,
    };
  },

  /**
   * Fetch all paginated pages (using documented ?page= only) when client-side search or filters are active.
   */
  async getAllInvoices(token, language = "ar") {
    const firstRes = await cashierInvoiceService.getInvoices(1, token, language);
    const firstItems = Array.isArray(firstRes.invoices) ? firstRes.invoices : [];
    const pag = firstRes.pagination || {
      current_page: 1,
      last_page: 1,
      per_page: firstItems.length || 10,
      total: firstItems.length,
    };

    const lastPage = Math.max(1, Number(pag.last_page) || 1);
    if (lastPage <= 1) {
      return {
        invoices: firstItems,
        pagination: pag,
      };
    }

    const pageNumbers = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
    const restResponses = await Promise.all(
      pageNumbers.map((pageNum) =>
        cashierInvoiceService.getInvoices(pageNum, token, language)
      )
    );

    const combined = [...firstItems];
    restResponses.forEach((res) => {
      if (Array.isArray(res?.invoices)) {
        combined.push(...res.invoices);
      }
    });

    return {
      invoices: combined,
      pagination: pag,
    };
  },

  /**
   * GET /api/cashier/invoices/{invoice_id}
   */
  async getInvoiceById(invoiceId, token, language = "ar") {
    const response = await api.get(`/cashier/invoices/${invoiceId}`, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * POST /api/cashier/invoices (Direct / Offline Sale ONLY)
   */
  async createInvoice(payload, token, language = "ar") {
    const response = await api.post("/cashier/invoices", payload, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * GET /api/cashier/delivery-orders?page={page}
   */
  async getDeliveryOrders(page = 1, token, language = "ar") {
    const response = await api.get("/cashier/delivery-orders", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    const resData = response.data;
    const orders = extractListFromResponse(resData);
    const pagination = extractPaginationFromResponse(
      resData,
      page,
      orders.length
    );

    return {
      success: resData?.success !== false,
      message: resData?.message || "",
      orders,
      pagination,
    };
  },

  /**
   * Fetch all delivery order pages (using documented ?page= only) when client-side search or filters are active.
   */
  async getAllDeliveryOrders(token, language = "ar") {
    const firstRes = await cashierInvoiceService.getDeliveryOrders(
      1,
      token,
      language
    );
    const firstItems = Array.isArray(firstRes.orders) ? firstRes.orders : [];
    const pag = firstRes.pagination || {
      current_page: 1,
      last_page: 1,
      per_page: firstItems.length || 10,
      total: firstItems.length,
    };

    const lastPage = Math.max(1, Number(pag.last_page) || 1);
    if (lastPage <= 1) {
      return {
        orders: firstItems,
        pagination: pag,
      };
    }

    const pageNumbers = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
    const restResponses = await Promise.all(
      pageNumbers.map((pageNum) =>
        cashierInvoiceService.getDeliveryOrders(pageNum, token, language)
      )
    );

    const combined = [...firstItems];
    restResponses.forEach((res) => {
      if (Array.isArray(res?.orders)) {
        combined.push(...res.orders);
      }
    });

    return {
      orders: combined,
      pagination: pag,
    };
  },

  /**
   * GET /api/cashier/delivery-orders/{delivery_order_id}
   */
  async getDeliveryOrderById(deliveryOrderId, token, language = "ar") {
    const response = await api.get(
      `/cashier/delivery-orders/${deliveryOrderId}`,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },

  /**
   * POST /api/cashier/delivery-orders/{delivery_order_id}/invoice
   * Postman specifies no request body for issuing an invoice from a pending delivery order.
   */
  async issueDeliveryOrderInvoice(deliveryOrderId, token, language = "ar") {
    const response = await api.post(
      `/cashier/delivery-orders/${deliveryOrderId}/invoice`,
      undefined,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },

  /**
   * POST /api/cashier/invoices/{invoice_id}/payments (Full Collection on Unpaid Delivery Invoice)
   */
  async recordPayment(invoiceId, payload, token, language = "ar") {
    const response = await api.post(
      `/cashier/invoices/${invoiceId}/payments`,
      payload,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },

  /**
   * GET /api/cashier/products
   * Fetches all products and their FEFO available quantities in a single response (no pagination):
   * id, name, barcode, selling_price, available_quantity, in_stock
   */
  async getCashierProducts(token, language = "ar") {
    const response = await api.get("/cashier/products", {
      headers: buildHeaders(token, language),
    });
    const resData = response.data;
    const products = extractListFromResponse(resData);

    return {
      success: resData?.success !== false,
      message: resData?.message || "",
      products,
    };
  },
};

export default cashierInvoiceService;
