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

export const extractPrescriptionsList = (resData) => {
  if (!resData) return [];
  if (Array.isArray(resData)) return resData;
  if (Array.isArray(resData.data)) return resData.data;
  if (Array.isArray(resData.data?.data)) return resData.data.data;
  if (Array.isArray(resData.prescriptions)) return resData.prescriptions;
  if (Array.isArray(resData.prescriptions?.data)) {
    return resData.prescriptions.data;
  }
  if (Array.isArray(resData.data?.prescriptions)) {
    return resData.data.prescriptions;
  }
  if (Array.isArray(resData.data?.prescriptions?.data)) {
    return resData.data.prescriptions.data;
  }
  return extractListFromResponse(resData);
};

export const extractPrescriptionsPagination = (
  resData,
  fallbackPage = 1,
  listLength = 0
) => {
  const pag =
    resData?.pagination ||
    resData?.meta ||
    resData?.data?.pagination ||
    resData?.data?.meta ||
    resData?.prescriptions?.pagination ||
    resData?.prescriptions?.meta ||
    (resData?.prescriptions?.current_page !== undefined
      ? resData.prescriptions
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

export const pharmacistPrescriptionService = {
  /**
   * GET /api/pharmacist/prescriptions?page={page}
   */
  getPrescriptions: async (page = 1, token, language = "ar") => {
    const response = await api.get("/pharmacist/prescriptions", {
      params: { page },
      headers: buildHeaders(token, language),
    });
    return response.data;
  },

  /**
   * Fetch all prescription pages (1..last_page) when client-side search/filter is active
   * so search never gives partial results limited to the current page only.
   */
  getAllPrescriptions: async (token, language = "ar") => {
    const firstRes = await pharmacistPrescriptionService.getPrescriptions(
      1,
      token,
      language
    );
    const firstItems = extractPrescriptionsList(firstRes);
    const firstPag = extractPrescriptionsPagination(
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
        pharmacistPrescriptionService.getPrescriptions(pageNum, token, language)
      )
    );

    const combined = [...firstItems];
    restResponses.forEach((res) => {
      combined.push(...extractPrescriptionsList(res));
    });
    return combined;
  },

  /**
   * GET /api/pharmacist/prescriptions/{prescription_id}
   */
  getPrescriptionById: async (prescriptionId, token, language = "ar") => {
    const response = await api.get(
      `/pharmacist/prescriptions/${prescriptionId}`,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },

  /**
   * PATCH /api/pharmacist/prescriptions/{prescription_id}/status
   */
  updatePrescriptionStatus: async (
    prescriptionId,
    payload,
    token,
    language = "ar"
  ) => {
    const response = await api.patch(
      `/pharmacist/prescriptions/${prescriptionId}/status`,
      payload,
      {
        headers: buildHeaders(token, language),
      }
    );
    return response.data;
  },
};
