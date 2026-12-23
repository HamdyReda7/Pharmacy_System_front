import api from "./api";
import { extractPharmacyBrand } from "./pharmacistPharmacyService";

const normalizeLangKey = (language = "ar") =>
  String(language || "ar").trim().toLowerCase().startsWith("ar") ? "ar" : "en";

// Cache per (token, language) so navigating across Cashier pages avoids repeat calls
// while switching language fetches the matching Accept-Language response cleanly.
let cachedToken = null;
let cachedByLang = new Map();
let inFlightByLang = new Map();

export const resetCashierPharmacyCache = () => {
  cachedToken = null;
  cachedByLang = new Map();
  inFlightByLang = new Map();
};

export const cashierPharmacyService = {
  /**
   * GET /api/cashier/pharmacy
   * Returns { pharmacyName, pharmacy_name, pharmacy_name_ar, pharmacy_name_en, logoPath, raw }
   * and caches by (Bearer token, language).
   */
  async getPharmacy(token, language = "ar") {
    if (!token) return null;
    const langKey = normalizeLangKey(language);

    if (cachedToken !== token) {
      cachedToken = token;
      cachedByLang = new Map();
      inFlightByLang = new Map();
    }

    if (cachedByLang.has(langKey)) {
      return cachedByLang.get(langKey);
    }

    if (inFlightByLang.has(langKey)) {
      return inFlightByLang.get(langKey);
    }

    const request = api
      .get("/cashier/pharmacy", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Accept-Language": langKey,
        },
      })
      .then((response) => {
        const parsed = extractPharmacyBrand(response.data, langKey);
        if (cachedToken === token) {
          cachedByLang.set(langKey, parsed);
        }
        return parsed;
      })
      .finally(() => {
        if (cachedToken === token) {
          inFlightByLang.delete(langKey);
        }
      });

    inFlightByLang.set(langKey, request);
    return request;
  },
};

export default cashierPharmacyService;
