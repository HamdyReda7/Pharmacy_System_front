import api from "./api";

/**
 * Salaries Management API Service
 * Interacts with backend /admin/salaries endpoints
 */
export const salaryService = {
  /**
   * 1. Get all salary records with query parameters & pagination
   * @param {Object} params - Query parameters: { page, employee_id, salary_month, status }
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data { success, message, data, pagination }
   */
  async getSalaries(params = {}, token) {
    const queryParams = { ...params };
    // Remove empty/undefined/all params
    Object.keys(queryParams).forEach((key) => {
      if (
        queryParams[key] === undefined ||
        queryParams[key] === null ||
        queryParams[key] === "" ||
        queryParams[key] === "all"
      ) {
        delete queryParams[key];
      }
    });

    const response = await api.get("/admin/salaries", {
      params: queryParams,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * 2. Get details of a single salary record (including data.payments)
   * @param {number|string} id - Salary record ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data { success, data: { ...record, payments } }
   */
  async getSalaryById(id, token) {
    const response = await api.get(`/admin/salaries/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * 3. Create a new salary record
   * @param {Object} payload - { employee_id, salary_month, base_salary, bonuses, deductions, notes }
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async createSalary(payload, token) {
    const response = await api.post("/admin/salaries", payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * 4. Update an existing salary record (bonuses, deductions, notes ONLY)
   * @param {number|string} id - Salary record ID
   * @param {Object} payload - { bonuses, deductions, notes }
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async updateSalary(id, payload, token) {
    const response = await api.put(`/admin/salaries/${id}`, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * 5. Record a salary payment (supports reference_number)
   * @param {number|string} id - Salary record ID
   * @param {Object} payload - { amount, payment_method, reference_number, notes }
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async recordPayment(id, payload, token) {
    const response = await api.post(
      `/admin/salaries/${id}/payments`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      }
    );

    return response.data;
  },

  /**
   * 6. Get payments history & summary for a salary record
   * @param {number|string} id - Salary record ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data { data: [...payments], summary: { ... } }
   */
  async getSalaryPayments(id, token) {
    const response = await api.get(`/admin/salaries/${id}/payments`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * 7. Direct pay for a salary record (NO reference_number)
   * @param {number|string} id - Salary record ID
   * @param {Object} payload - { amount, payment_method, notes }
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async directPay(id, payload, token) {
    const response = await api.post(`/admin/salaries/${id}/pay`, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },
};

