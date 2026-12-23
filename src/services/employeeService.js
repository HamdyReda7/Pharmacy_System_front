import api from "./api";

export const employeeService = {
  /**
   * Get all employees with pagination and optional search
   * @param {number} page - Page number
   * @param {string} token - Bearer authentication token
   * @param {string} search - Search query
   * @returns {Promise<Object>} API response data
   */
  async getEmployees(page = 1, token, search = "") {
    const params = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }

    const response = await api.get("/admin/employees", {
      params,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * Get details of a single employee
   * @param {number|string} id - Employee ID
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async getEmployeeById(id, token) {
    const response = await api.get(`/admin/employees/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    return response.data;
  },

  /**
   * Update employee details via PUT
   * @param {number|string} id - Employee ID
   * @param {Object} data - Update payload
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async updateEmployee(id, data, token) {
    const response = await api.put(`/admin/employees/${id}`, data, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    return response.data;
  },

  /**
   * Create a new employee via POST
   * @param {Object} data - Employee data payload
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async createEmployee(data, token) {
    const response = await api.post("/admin/employees", data, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    return response.data;
  },
};
