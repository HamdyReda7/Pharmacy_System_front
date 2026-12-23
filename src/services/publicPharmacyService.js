import api from "./api";
import { extractPublicPharmacySettings } from "../utils/publicPharmacyHelpers";

let cachedSettings = null;
let inFlightRequest = null;

export const resetPublicPharmacyCache = () => {
  cachedSettings = null;
  inFlightRequest = null;
};

export const publicPharmacyService = {
  /**
   * Public endpoint — NO Authentication Token required.
   * GET /api/public/pharmacy-settings
   * Deduplicates concurrent & repeated storefront requests via in-memory cache.
   */
  async getSettings({ force = false } = {}) {
    if (!force && cachedSettings) {
      return cachedSettings;
    }

    if (!force && inFlightRequest) {
      return inFlightRequest;
    }

    const request = api
      .get("/public/pharmacy-settings", {
        headers: {
          Accept: "application/json",
        },
      })
      .then((response) => {
        const parsed = extractPublicPharmacySettings(
          response.data,
          import.meta.env.VITE_API_URL || ""
        );
        cachedSettings = parsed;
        return parsed;
      })
      .finally(() => {
        inFlightRequest = null;
      });

    inFlightRequest = request;
    return request;
  },
};

export default publicPharmacyService;
