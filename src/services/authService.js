import api from "./api";

export const authService = {
  /**
   * Register a new user
   * @param {Object} data - { name, email, phone, password, password_confirmation }
   * @returns {Promise<Object>} The API response data
   */
  async register(data) {
    const response = await api.post("/register", data);
    return response.data;
  },

  /**
   * Log in user
   * @param {Object} credentials - { email, password }
   * @returns {Promise<Object>} The API response data
   */
  async login(credentials) {
    const response = await api.post("/login", credentials);
    return response.data;
  },

  /**
   * Request password reset link/instructions
   * POST /api/forgot-password
   * @param {string} email
   * @param {string} [language="ar"]
   * @returns {Promise<Object>} The API response data
   */
  async forgotPassword(email, language = "ar") {
    const response = await api.post(
      "/forgot-password",
      { email },
      {
        headers: {
          Accept: "application/json",
          "Accept-Language": language,
        },
      }
    );
    return response.data;
  },

  /**
   * Verify 6-digit OTP sent to user email
   * POST /api/verify-otp
   * @param {string} otp
   * @param {string} [language="ar"]
   * @returns {Promise<Object>} { success, message, reset_token }
   */
  async verifyOtp(otp, language = "ar") {
    const response = await api.post(
      "/verify-otp",
      { otp },
      {
        headers: {
          Accept: "application/json",
          "Accept-Language": language,
        },
      }
    );
    return response.data;
  },

  /**
   * Reset user password using reset_token from verify-otp
   * POST /api/reset-password
   * @param {Object} data - { reset_token, password, password_confirmation }
   * @param {string} [language="ar"]
   * @returns {Promise<Object>} { success, message }
   */
  async resetPassword(data, language = "ar") {
    const response = await api.post("/reset-password", data, {
      headers: {
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Log out user
   * @param {string} token - The Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async logout(token) {
    const response = await api.post("/logout", {}, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  },

  /**
   * Get current authenticated user profile
   * GET /profile
   * @param {string} token - The Bearer token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} The API response data
   */
  async getProfile(token, language = "ar") {
    const response = await api.get("/profile", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Update user profile
   * @param {FormData} formData - Multipart form data
   * @param {string} token - The Bearer token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Axios response
   */
  async updateProfile(formData, token, language = "ar") {
    const response = await api.post("/update-profile", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json",
        "Accept-Language": language,
      }
    });
    return response;
  },

  /**
   * Change current user password
   * POST /change-password
   * @param {Object} data - { current_password, password, password_confirmation }
   * @param {string} token - The Bearer token
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} The API response data
   */
  async changePassword(data, token, language = "ar") {
    const response = await api.post("/change-password", data, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Accept-Language": language,
      },
    });
    return response.data;
  },

  /**
   * Delete user account
   * @param {string} token - The Bearer token
   * @returns {Promise<Object>} The API response data
   */
  async deleteAccount(token) {
    const response = await api.delete("/delete-account", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  }
};
