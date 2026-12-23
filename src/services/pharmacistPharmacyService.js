import api from "./api";
import { getLocalizedPharmacyName } from "../utils/pharmacyName";

/**
 * Resolve logo_path returned by GET /api/pharmacist/pharmacy.
 * Supports full URLs as well as relative storage paths.
 */
export const resolvePharmacyLogoUrl = (logoPath) => {
  if (!logoPath) return null;
  const trimmed = String(logoPath).trim();
  if (!trimmed) return null;
  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
  const apiUrl = import.meta.env.VITE_API_URL || "";
  const origin = apiUrl.replace(/\/api\/?$/i, "");
  if (!origin) return trimmed;
  return trimmed.startsWith("/") ? `${origin}${trimmed}` : `${origin}/${trimmed}`;
};

export const extractPharmacyBrand = (resData, language = "ar") => {
  const data = resData?.data?.data || resData?.data || resData || {};
  const rawNameAr =
    data?.pharmacy_name_ar !== undefined && data?.pharmacy_name_ar !== null
      ? String(data.pharmacy_name_ar).trim()
      : "";
  const rawNameEn =
    data?.pharmacy_name_en !== undefined && data?.pharmacy_name_en !== null
      ? String(data.pharmacy_name_en).trim()
      : "";
  const rawLegacyName =
    data?.pharmacy_name !== undefined && data?.pharmacy_name !== null
      ? String(data.pharmacy_name).trim()
      : "";
  const pharmacyName = getLocalizedPharmacyName(data, language);
  const rawLogo = data?.logo_path;
  const logoPath = resolvePharmacyLogoUrl(rawLogo);

  return {
    pharmacyName,
    pharmacy_name: rawLegacyName,
    pharmacy_name_ar: rawNameAr,
    pharmacy_name_en: rawNameEn,
    logoPath,
    raw: data,
  };
};

const normalizeLangKey = (language = "ar") =>
  String(language || "ar").trim().toLowerCase().startsWith("ar") ? "ar" : "en";

// Cache per (token, language) so navigating across Pharmacist pages avoids repeat calls
// while switching language fetches the matching Accept-Language response cleanly.
let cachedToken = null;
let cachedByLang = new Map();
let inFlightByLang = new Map();

export const resetPharmacistPharmacyCache = () => {
  cachedToken = null;
  cachedByLang = new Map();
  inFlightByLang = new Map();
};

export const pharmacistPharmacyService = {
  /**
   * GET /api/pharmacist/pharmacy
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
      .get("/pharmacist/pharmacy", {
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
