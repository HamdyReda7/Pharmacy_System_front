import api from "./api";

const buildHeaders = (token, language = "ar") => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/json",
  "Accept-Language": language,
});

export const extractListFromResponse = (resData) => {
  if (Array.isArray(resData)) return resData;
  if (Array.isArray(resData?.data)) return resData.data;
  if (Array.isArray(resData?.data?.data)) return resData.data.data;
  if (Array.isArray(resData?.purchases?.data)) return resData.purchases.data;
  if (Array.isArray(resData?.purchases)) return resData.purchases;
  return [];
};

export const extractPaginationFromResponse = (resData, fallbackPage = 1, listLength = 0) => {
  const pag =
    resData?.pagination ||
    resData?.meta ||
    resData?.data?.pagination ||
    resData?.data?.meta ||
    (resData?.current_page !== undefined
      ? resData
      : resData?.data?.current_page !== undefined
      ? resData.data
      : null);

  if (pag) {
    return {
      current_page: Number(pag.current_page) || fallbackPage,
      last_page: Number(pag.last_page) || 1,
      per_page: Number(pag.per_page) || listLength || 15,
      total: Number(pag.total) ?? listLength,
    };
  }

  return {
    current_page: fallbackPage,
    last_page: 1,
    per_page: listLength || 15,
    total: listLength,
  };
};

const extractPaginated = (resData) => {
  const list = extractListFromResponse(resData);
  return {
    items: list,
    pagination: extractPaginationFromResponse(resData, 1, list.length),
    raw: resData,
  };
};

export const pharmacistPurchaseService = {
  /**
   * GET /api/pharmacist/suppliers?page=1
   */
  getSuppliers: async (page = 1, token, language = "ar") => {
    const response = await api.get(`/pharmacist/suppliers`, {
      params: { page },
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all supplier pages so the Create Purchase supplier selector
   * and cross-page search have the complete verified supplier list.
   */
  getAllSuppliers: async (token, language = "ar") => {
    const firstRes = await api.get(`/pharmacist/suppliers`, {
      params: { page: 1 },
      headers: buildHeaders(token, language),
    });
    const first = extractPaginated(firstRes.data);
    if (first.pagination.last_page <= 1) {
      return first.items;
    }

    const pageNumbers = Array.from(
      { length: first.pagination.last_page - 1 },
      (_, idx) => idx + 2
    );
    const restResponses = await Promise.all(
      pageNumbers.map((pageNum) =>
        api.get(`/pharmacist/suppliers`, {
          params: { page: pageNum },
          headers: buildHeaders(token, language),
        })
      )
    );

    const combined = [...first.items];
    restResponses.forEach((res) => {
      const parsed = extractPaginated(res.data);
      combined.push(...parsed.items);
    });
    return combined;
  },

  /**
   * GET /api/pharmacist/purchases?page=1
   */
  getPurchases: async (page = 1, token, language = "ar") => {
    const response = await api.get(`/pharmacist/purchases`, {
      params: { page },
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all purchase pages when searching/filtering across pages.
   */
  getAllPurchases: async (token, language = "ar") => {
    const firstRes = await api.get(`/pharmacist/purchases`, {
      params: { page: 1 },
      headers: buildHeaders(token, language),
    });
    const first = extractPaginated(firstRes.data);
    if (first.pagination.last_page <= 1) {
      return first.items;
    }

    const pageNumbers = Array.from(
      { length: first.pagination.last_page - 1 },
      (_, idx) => idx + 2
    );
    const restResponses = await Promise.all(
      pageNumbers.map((pageNum) =>
        api.get(`/pharmacist/purchases`, {
          params: { page: pageNum },
          headers: buildHeaders(token, language),
        })
      )
    );

    const combined = [...first.items];
    restResponses.forEach((res) => {
      const parsed = extractPaginated(res.data);
      combined.push(...parsed.items);
    });
    return combined;
  },

  /**
   * GET /api/pharmacist/purchases/{purchase_id}
   */
  getPurchaseById: async (purchaseId, token, language = "ar") => {
    const response = await api.get(`/pharmacist/purchases/${purchaseId}`, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * POST /api/pharmacist/purchases
   */
  createPurchase: async (payload, token, language = "ar") => {
    const response = await api.post(`/pharmacist/purchases`, payload, {
      headers: buildHeaders(token, language),
    });
    return response.data;
  },
};
