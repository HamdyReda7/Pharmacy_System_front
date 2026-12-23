const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN_CHAR_REGEX = /[A-Za-z]/;

const toCleanText = (value) => {
  if (typeof value !== "string") return "";
  return value.trim();
};

/**
 * Resolves the localized product description from either raw API fields
 * (`description_ar`, `description_en`, `description`) or normalized productService shape
 * (`description: { ar, en }`).
 *
 * Returns `{ text, dir }` where `text` is "" when no real description exists.
 */
export function resolveProductDescription(product, language = "ar") {
  if (!product || typeof product !== "object") {
    return { text: "", dir: language === "ar" ? "rtl" : "ltr" };
  }

  const descField = product.description;
  const rawAr =
    toCleanText(product.description_ar) ||
    (descField && typeof descField === "object" ? toCleanText(descField.ar) : "");
  const rawEn =
    toCleanText(product.description_en) ||
    (descField && typeof descField === "object" ? toCleanText(descField.en) : "");
  const rawPlain = typeof descField === "string" ? toCleanText(descField) : "";

  const text =
    language === "ar"
      ? rawAr || rawPlain || rawEn
      : rawEn || rawPlain || rawAr;

  if (!text) {
    return { text: "", dir: language === "ar" ? "rtl" : "ltr" };
  }

  let dir = language === "ar" ? "rtl" : "ltr";
  const hasArabic = ARABIC_CHAR_REGEX.test(text);
  const hasLatin = LATIN_CHAR_REGEX.test(text);
  if (hasArabic && !hasLatin) {
    dir = "rtl";
  } else if (hasLatin && !hasArabic) {
    dir = "ltr";
  }

  return { text, dir };
}
