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
 * Service for Cashier Sales Returns.
 * Verified endpoints:
 * - GET /api/cashier/sales-returns?page={page}
 * - GET /api/cashier/sales-returns/{sales_return_id}
 * - POST /api/cashier/sales-returns
 */
export const cashierSalesReturnService = {
  /**
   * GET /api/cashier/sales-returns?page={page}
   */
  async getSalesReturns(page = 1, token, language = "ar") {
    const response = await api.get("/cashier/sales-returns", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    const resData = response.data;
    const returns = extractListFromResponse(resData);
    const pagination = extractPaginationFromResponse(
      resData,
      page,
      returns.length
    );

    return {
      success: resData?.success !== false,
      message: resData?.message || "",
      returns,
      pagination,
    };
  },

  /**
   * Fetch all documented pages (?page= only, without inventing unsupported search query params).
   */
  async getAllSalesReturns(token, language = "ar") {
    const firstRes = await cashierSalesReturnService.getSalesReturns(
      1,
      token,
      language
    );
    const firstItems = Array.isArray(firstRes.returns) ? firstRes.returns : [];
    const pag = firstRes.pagination || {
      current_page: 1,
      last_page: 1,
      per_page: firstItems.length || 10,
      total: firstItems.length,
    };

    const lastPage = Math.max(1, Number(pag.last_page) || 1);
    if (lastPage <= 1) {
      return {
        returns: firstItems,
        pagination: pag,
      };
    }

    const pageNumbers = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
    const restResponses = await Promise.all(
      pageNumbers.map((pageNum) =>
        cashierSalesReturnService.getSalesReturns(pageNum, token, language)
      )
    );

    const combined = [...firstItems];
    restResponses.forEach((res) => {
      if (Array.isArray(res?.returns)) {
        combined.push(...res.returns);
      }
    });

    return {
      returns: combined,
      pagination: pag,
    };
  },

  /**
   * GET /api/cashier/sales-returns/{sales_return_id}
   */
  async getSalesReturnById(salesReturnId, token, language = "ar") {
    const response = await api.get(`/cashier/sales-returns/${salesReturnId}`, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * POST /api/cashier/sales-returns
   * Sends ONLY documented fields: { notes, items: [{ product_id, quantity }] }
   */
  async createSalesReturn(payload, token, language = "ar") {
    const response = await api.post("/cashier/sales-returns", payload, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },
};

export default cashierSalesReturnService;
