import api from "./api";

export const settingsService = {
  /**
   * Get current pharmacy settings
   * GET /admin/settings
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async getSettings(token) {
    const response = await api.get("/admin/settings", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
    return response.data;
  },

  /**
   * Update pharmacy settings
   * PUT /admin/settings
   * Sends multipart/form-data to support logo file upload alongside other fields.
   * @param {Object} data - Settings payload (pharmacy_name, whatsapp_number, etc.)
   * @param {File|null} logoFile - New logo file (optional)
   * @param {string} token - Bearer authentication token
   * @returns {Promise<Object>} API response data
   */
  async updateSettings(data, logoFile, token) {
    const formData = new FormData();

    // Append text fields
    if (data.pharmacy_name !== undefined) formData.append("pharmacy_name", data.pharmacy_name);
    if (data.pharmacy_name_ar !== undefined) formData.append("pharmacy_name_ar", data.pharmacy_name_ar);
    if (data.pharmacy_name_en !== undefined) formData.append("pharmacy_name_en", data.pharmacy_name_en);
    if (data.whatsapp_number !== undefined) formData.append("whatsapp_number", data.whatsapp_number);
    if (data.landline_number !== undefined) formData.append("landline_number", data.landline_number);
    if (data.facebook_url !== undefined) formData.append("facebook_url", data.facebook_url);
    if (data.instagram_url !== undefined) formData.append("instagram_url", data.instagram_url);
    if (data.tiktok_url !== undefined) formData.append("tiktok_url", data.tiktok_url);
    if (data.shipping_fee !== undefined && data.shipping_fee !== null && data.shipping_fee !== "") {
      formData.append("shipping_fee", String(data.shipping_fee));
    }

    // Append logo file only if a new one was selected
    if (logoFile) {
      formData.append("logo", logoFile);
    }

    // Laravel/most backends require _method override for PUT with multipart
    formData.append("_method", "PUT");

    const response = await api.post("/admin/settings", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
        Accept: "application/json",
      },
    });

    return response.data;
  },
};

