import api from "./api";
import { mapApiProductToUI } from "./productService";

const buildAuthHeaders = (token, language = "ar") => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/json",
  "Accept-Language": language,
});

export const favoriteService = {
  /**
   * Fetches all favorite products for the authenticated user.
   * GET /api/favorites (no pagination)
   */
  async getFavorites(token, language = "ar") {
    const response = await api.get("/favorites", {
      headers: buildAuthHeaders(token, language),
    });
    const list = Array.isArray(response?.data?.data) ? response.data.data : [];
    const mapped = list.map(mapApiProductToUI).filter(Boolean);
    return {
      items: mapped,
      message: response?.data?.message || "",
    };
  },

  /**
   * Adds a product to the authenticated user's favorites.
   * POST /api/favorites  { product_id }
   */
  async addFavorite(productId, token, language = "ar") {
    const response = await api.post(
      "/favorites",
      { product_id: Number(productId) },
      { headers: buildAuthHeaders(token, language) }
    );
    return response.data;
  },

  /**
   * Removes a product from the authenticated user's favorites.
   * DELETE /api/favorites/{product_id}
   */
  async removeFavorite(productId, token, language = "ar") {
    const response = await api.delete(`/favorites/${productId}`, {
      headers: buildAuthHeaders(token, language),
    });
    return response.data;
  },
};

export default favoriteService;
