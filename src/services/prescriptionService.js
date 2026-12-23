import api from "./api";

/**
 * Service for Admin Prescriptions.
 * Available endpoints:
 * - GET /admin/prescriptions?page={page}&per_page={perPage}
 * - GET /admin/prescriptions/{id}
 */
export const prescriptionService = {
  /**
   * Fetch paginated prescriptions for the admin dashboard.
   * GET /admin/prescriptions?page={page}&per_page={perPage}
   * @param {number} page - Page number
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @param {number} [perPage=5] - Items per page
   * @returns {Promise<Object>} Prescriptions list, pagination, and message
   */
  async getAdminPrescriptions(page = 1, token, language = "ar", perPage = 5) {
    const response = await api.get("/admin/prescriptions", {
      params: { page, per_page: perPage },
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    const resData = response.data;
    if (resData && Array.isArray(resData.data)) {
      return {
        prescriptions: resData.data,
        pagination: resData.pagination || {
          current_page: page,
          last_page: 1,
          total: resData.data.length,
          per_page: perPage,
        },
        message: resData.message,
      };
    }
    return {
      prescriptions: [],
      pagination: { current_page: page, last_page: 1, total: 0, per_page: perPage },
      message: resData?.message,
    };
  },

  /**
   * Fetch full details of a single prescription.
   * GET /admin/prescriptions/{id}
   * @param {number|string} prescriptionId - Prescription ID
   * @param {string} token - Admin Bearer authorization token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Prescription details API response
   */
  async getAdminPrescriptionById(prescriptionId, token, language = "ar") {
    const response = await api.get(`/admin/prescriptions/${prescriptionId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },
  /**
   * Submit a new prescription (public endpoint — supports both guest & authenticated users).
   * POST /api/prescriptions (multipart/form-data)
   * Never sends `user_id`; backend resolves user from Authorization token when present.
   * Leaves Content-Type undefined so Axios/browser emits the multipart boundary automatically.
   * @param {FormData} formData - customer_name, customer_phone, customer_address, optional customer_notes, prescription_file
   * @param {string|null} [token=null] - Optional Bearer token when user is logged in
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} API response containing `data.prescription_number`
   */
  async submitPrescription(formData, token = null, language = "ar") {
    const headers = {
      Accept: "application/json",
      "Accept-Language": language,
      "Content-Type": undefined,
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const response = await api.post("/prescriptions", formData, { headers });
    return response.data;
  },
};

export default prescriptionService;
