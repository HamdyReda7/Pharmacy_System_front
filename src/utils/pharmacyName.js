const toTrimmedString = (value) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") return "";
  return String(value).trim();
};

/**
 * Resolves the localized pharmacy name for the selected language ("ar" | "en").
 *
 * Fallback order:
 * 1. Selected language field (`pharmacy_name_ar` for Arabic, `pharmacy_name_en` for English)
 * 2. Legacy `pharmacy_name` field
 * 3. Other language field (`pharmacy_name_en` for Arabic, `pharmacy_name_ar` for English)
 * 4. Optional fallback string (defaults to "", never null/undefined)
 */
export const getLocalizedPharmacyName = (
  source,
  language = "ar",
  fallback = ""
) => {
  if (!source || typeof source !== "object") {
    return toTrimmedString(fallback);
  }

  const data =
    source.raw && typeof source.raw === "object" ? source.raw : source;
  const isArabic = String(language || "ar")
    .trim()
    .toLowerCase()
    .startsWith("ar");

  const nestedLegacy =
    data.pharmacy_name && typeof data.pharmacy_name === "object"
      ? data.pharmacy_name
      : null;

  const nameAr =
    toTrimmedString(source.pharmacy_name_ar) ||
    toTrimmedString(data.pharmacy_name_ar) ||
    toTrimmedString(nestedLegacy?.ar);
  const nameEn =
    toTrimmedString(source.pharmacy_name_en) ||
    toTrimmedString(data.pharmacy_name_en) ||
    toTrimmedString(nestedLegacy?.en);
  const legacyName =
    toTrimmedString(data.pharmacy_name) ||
    toTrimmedString(source.pharmacy_name) ||
    toTrimmedString(source.pharmacyName);

  const primary = isArabic ? nameAr : nameEn;
  const secondary = isArabic ? nameEn : nameAr;

  return primary || legacyName || secondary || toTrimmedString(fallback);
};

/**
 * Builds the name portion of the Admin Settings update payload without
 * accidentally wiping an existing translation when only one name is changed.
 */
export const buildPharmacyNameUpdateFields = ({
  form = {},
  currentSettings = null,
} = {}) => {
  const fields = {};

  const trimmedAr = toTrimmedString(form.pharmacy_name_ar);
  const trimmedEn = toTrimmedString(form.pharmacy_name_en);
  const prevAr = toTrimmedString(currentSettings?.pharmacy_name_ar);
  const prevEn = toTrimmedString(currentSettings?.pharmacy_name_en);
  const legacyName = toTrimmedString(
    form.pharmacy_name ?? currentSettings?.pharmacy_name
  );

  // Preserve legacy pharmacy_name if present
  if (legacyName) {
    fields.pharmacy_name = legacyName;
  }

  // Send Arabic name when provided, or preserve existing saved Arabic name
  if (trimmedAr) {
    fields.pharmacy_name_ar = trimmedAr;
  } else if (prevAr) {
    fields.pharmacy_name_ar = prevAr;
  }

  // Send English name when provided, or preserve existing saved English name
  if (trimmedEn) {
    fields.pharmacy_name_en = trimmedEn;
  } else if (prevEn) {
    fields.pharmacy_name_en = prevEn;
  }

  return fields;
};
