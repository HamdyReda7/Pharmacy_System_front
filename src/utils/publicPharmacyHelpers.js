/**
 * Pure helpers for Public Storefront Pharmacy Settings
 * (GET /api/public/pharmacy-settings).
 */

const toCleanString = (value) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") return "";
  return String(value).trim();
};

/**
 * Resolves a logo_path into a usable URL (supports full URLs, data/blob URLs,
 * and relative storage paths resolved against VITE_API_URL origin).
 */
export const resolvePublicPharmacyLogoUrl = (logoPath, apiBaseUrl = "") => {
  const trimmed = toCleanString(logoPath);
  if (!trimmed) return null;
  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
  const base = toCleanString(apiBaseUrl);
  const origin = base.replace(/\/api\/?$/i, "");
  if (!origin) return trimmed;
  return trimmed.startsWith("/") ? `${origin}${trimmed}` : `${origin}/${trimmed}`;
};

/**
 * Normalizes a WhatsApp number into a valid `https://wa.me/<digits>` link
 * without duplicating the country code when already present.
 * - `"+20 100 123 4567"` -> `"https://wa.me/201001234567"`
 * - `"00201001234567"`   -> `"https://wa.me/201001234567"`
 * - `"201001234567"`     -> `"https://wa.me/201001234567"`
 * - `"01001234567"`      -> `"https://wa.me/201001234567"` (Egyptian local mobile)
 * - `"+966 50 123 4567"` -> `"https://wa.me/966501234567"`
 */
export const normalizeWhatsAppHref = (rawPhone) => {
  const cleaned = toCleanString(rawPhone);
  if (!cleaned) return "";

  let digits = cleaned.replace(/\D/g, "");
  if (!digits) return "";

  // Strip international `00` prefix (e.g. 002010... -> 2010...)
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // Convert local Egyptian mobile format (01XXXXXXXXX -> 201XXXXXXXXX)
  // without duplicating `20` if country code is already present.
  if (digits.length === 11 && digits.startsWith("01")) {
    digits = `20${digits.slice(1)}`;
  }

  if (digits.length < 7) return "";
  return `https://wa.me/${digits}`;
};

/**
 * Normalizes a phone / landline number into a safe `tel:` URI.
 */
export const normalizeTelHref = (rawPhone) => {
  const cleaned = toCleanString(rawPhone);
  if (!cleaned) return "";
  const hasLeadingPlus = cleaned.startsWith("+");
  const digits = cleaned.replace(/\D/g, "");
  if (!digits) return "";
  return `tel:${hasLeadingPlus ? "+" : ""}${digits}`;
};

/**
 * Normalizes an external social media URL safely.
 * Returns "" for empty or unsafe values (e.g. javascript: URLs).
 */
export const normalizeExternalUrl = (rawUrl) => {
  const trimmed = toCleanString(rawUrl);
  if (!trimmed) return "";
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed)) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return "";
};

const toCleanNumberOrNull = (value) => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value === "boolean" || typeof value === "object") return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
};

/**
 * Extracts and normalizes GET /api/public/pharmacy-settings response payload.
 * Never throws; returns null-safe empty strings for absent fields and `null` for absent/invalid shipping_fee.
 */
export const extractPublicPharmacySettings = (resData, apiBaseUrl = "") => {
  const raw = resData?.data?.data || resData?.data || resData || {};
  if (!raw || typeof raw !== "object") {
    return {
      pharmacy_name: "",
      pharmacy_name_ar: "",
      pharmacy_name_en: "",
      logo_path: null,
      whatsapp: "",
      landline: "",
      facebook: "",
      instagram: "",
      tiktok: "",
      shipping_fee: null,
    };
  }

  return {
    pharmacy_name: toCleanString(raw.pharmacy_name),
    pharmacy_name_ar: toCleanString(raw.pharmacy_name_ar),
    pharmacy_name_en: toCleanString(raw.pharmacy_name_en),
    logo_path: resolvePublicPharmacyLogoUrl(
      raw.logo_path ?? raw.logo_url,
      apiBaseUrl
    ),
    whatsapp: toCleanString(raw.whatsapp ?? raw.whatsapp_number),
    landline: toCleanString(raw.landline ?? raw.landline_number),
    facebook: toCleanString(raw.facebook ?? raw.facebook_url),
    instagram: toCleanString(raw.instagram ?? raw.instagram_url),
    tiktok: toCleanString(raw.tiktok ?? raw.tiktok_url),
    shipping_fee: toCleanNumberOrNull(raw.shipping_fee),
  };
};
