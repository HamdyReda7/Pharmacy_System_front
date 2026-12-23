import api from "./api";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
} from "./pharmacistPurchaseService";
import { pharmacistProductService } from "./pharmacistProductService";

const buildHeaders = (token, language = "ar") => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/json",
  "Accept-Language": language,
});

const fetchAllPages = async (fetchPageFn, token, language = "ar") => {
  const firstRes = await fetchPageFn(1, token, language);
  const firstItems = extractListFromResponse(firstRes);
  const firstPag = extractPaginationFromResponse(firstRes, 1, firstItems.length);
  const lastPage = Math.max(1, Number(firstPag.last_page) || 1);

  if (lastPage <= 1) {
    return firstItems;
  }

  const pageNumbers = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
  const restResponses = await Promise.all(
    pageNumbers.map((pageNum) => fetchPageFn(pageNum, token, language))
  );

  const combined = [...firstItems];
  restResponses.forEach((res) => {
    combined.push(...extractListFromResponse(res));
  });
  return combined;
};

export const pharmacistBatchesService = {
  /**
   * GET /api/pharmacist/batches?page={page}
   */
  getBatches: async (page = 1, token, language = "ar") => {
    const response = await api.get("/pharmacist/batches", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all batch pages when filtering or searching across pages.
   */
  getAllBatches: async (token, language = "ar") => {
    return fetchAllPages(
      pharmacistBatchesService.getBatches,
      token,
      language
    );
  },

  /**
   * GET /api/pharmacist/batches/{id}
   */
  getBatchById: async (batchId, token, language = "ar") => {
    const response = await api.get(`/pharmacist/batches/${batchId}`, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * GET /api/pharmacist/stock-movements?page={page}
   */
  getStockMovements: async (page = 1, token, language = "ar") => {
    const response = await api.get("/pharmacist/stock-movements", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all stock movement pages when searching or filtering across pages.
   */
  getAllStockMovements: async (token, language = "ar") => {
    return fetchAllPages(
      pharmacistBatchesService.getStockMovements,
      token,
      language
    );
  },

  /**
   * GET /api/pharmacist/stock-movements/{id}
   */
  getStockMovementById: async (movementId, token, language = "ar") => {
    const response = await api.get(`/pharmacist/stock-movements/${movementId}`, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all available pharmacist products using pharmacistProductService.
   */
  getAllProducts: async (token, language = "ar") => {
    const first = await pharmacistProductService.getProducts(1, token, language);
    const combined = Array.isArray(first?.products) ? [...first.products] : [];
    const lastPage = Math.max(1, Number(first?.pagination?.last_page) || 1);

    if (lastPage > 1) {
      const pageNumbers = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
      const rest = await Promise.all(
        pageNumbers.map((p) =>
          pharmacistProductService.getProducts(p, token, language)
        )
      );
      rest.forEach((res) => {
        if (Array.isArray(res?.products)) {
          combined.push(...res.products);
        }
      });
    }

    return combined;
  },
};
