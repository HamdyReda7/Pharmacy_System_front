import { useState, useEffect, useRef, useCallback } from "react";
import {
  FiSettings,
  FiSave,
  FiAlertCircle,
  FiAlertTriangle,
  FiCheckCircle,
  FiImage,
  FiPhone,
  FiGlobe,
  FiInstagram,
  FiRefreshCw,
  FiTruck,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import { useSettings } from "../../../../context/SettingsContext";
import { usePublicPharmacy } from "../../../../context/PublicPharmacyContext";
import useTranslation from "../../../../hooks/useTranslation";
import { settingsService } from "../../../../services/settingsService";
import { resetPharmacistPharmacyCache } from "../../../../services/pharmacistPharmacyService";
import { resetCashierPharmacyCache } from "../../../../services/cashierPharmacyService";
import { resetPublicPharmacyCache } from "../../../../services/publicPharmacyService";
import { buildPharmacyNameUpdateFields } from "../../../../utils/pharmacyName";
import "./Settings.css";

// ── Facebook icon (not in react-icons/fi) ──────────────────────────────────
function FbIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

// ── TikTok icon ─────────────────────────────────────────────────────────────
function TikTokIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V9.07a8.16 8.16 0 0 0 4.77 1.52V7.14a4.85 4.85 0 0 1-1-.45z" />
    </svg>
  );
}

function formatShippingFeeForInput(val) {
  if (val === undefined || val === null || val === "") return "";
  return String(val);
}

const NUMERIC_PATTERN = /^-?\d+(\.\d+)?$/;

export default function Settings() {
  const { token } = useAuth();
  const {
    settings,
    loading: pageLoading,
    error: contextError,
    fetchSettings,
    updateSettingsState,
  } = useSettings();
  const { refetchSettings: refetchPublicPharmacy } = usePublicPharmacy();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // ── State ──────────────────────────────────────────────────────────────────
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    pharmacy_name: "",
    pharmacy_name_ar: "",
    pharmacy_name_en: "",
    whatsapp_number: "",
    landline_number: "",
    facebook_url: "",
    instagram_url: "",
    tiktok_url: "",
    shipping_fee: "",
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  const fileInputRef = useRef(null);
  const shippingFeeInputRef = useRef(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  const pageError = contextError
    ? isRTL
      ? "فشل تحميل إعدادات الصيدلية. يرجى المحاولة مرة أخرى."
      : "Failed to load pharmacy settings. Please try again."
    : "";

  // Sync form fields whenever shared settings update
  useEffect(() => {
    if (settings) {
      setForm({
        pharmacy_name: settings.pharmacy_name || "",
        pharmacy_name_ar: settings.pharmacy_name_ar || "",
        pharmacy_name_en: settings.pharmacy_name_en || "",
        whatsapp_number: settings.whatsapp_number || "",
        landline_number: settings.landline_number || "",
        facebook_url: settings.facebook_url || "",
        instagram_url: settings.instagram_url || "",
        tiktok_url: settings.tiktok_url || "",
        shipping_fee: formatShippingFeeForInput(settings.shipping_fee),
      });
    }
  }, [settings]);

  const loadSettings = () => {
    fetchSettings();
  };

  // ── Handle Logo Selection ──────────────────────────────────────────────────
  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const allowedExtensions = ["jpg", "jpeg", "png", "webp"];
    const maxSizeBytes = 5 * 1024 * 1024; // 5MB

    const fileExtension = file.name.split(".").pop()?.toLowerCase() || "";
    const isValidMime = allowedMimeTypes.includes(file.type.toLowerCase());
    const isValidExt = allowedExtensions.includes(fileExtension);

    if (!isValidMime && !isValidExt) {
      showToast(
        isRTL
          ? "ملف الشعار يجب أن يكون صورة صالحة (jpg, jpeg, png, webp) بحجم لا يتجاوز 5 ميجابايت."
          : "Logo must be a valid image (jpg, jpeg, png, webp) up to 5MB.",
        "error"
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.type && !isValidMime) {
      showToast(
        isRTL
          ? "ملف الشعار يجب أن يكون صورة صالحة (jpg, jpeg, png, webp) بحجم لا يتجاوز 5 ميجابايت."
          : "Logo must be a valid image (jpg, jpeg, png, webp) up to 5MB.",
        "error"
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > maxSizeBytes) {
      showToast(
        isRTL
          ? "حجم الشعار يجب ألا يتجاوز 5 ميجابايت."
          : "Logo size must not exceed 5MB.",
        "error"
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setLogoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setLogoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Handle Form Change ─────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // ── Validation ─────────────────────────────────────────────────────────────
  const validateForm = () => {
    const nextErrors = {};
    const trimmedAr = String(form.pharmacy_name_ar || "").trim();
    const trimmedEn = String(form.pharmacy_name_en || "").trim();
    const prevAr = String(settings?.pharmacy_name_ar || "").trim();
    const prevEn = String(settings?.pharmacy_name_en || "").trim();
    const legacyName = String(
      form.pharmacy_name || settings?.pharmacy_name || ""
    ).trim();

    if (!trimmedAr && !trimmedEn && !legacyName) {
      const msg = isRTL
        ? "يرجى إدخال اسم الصيدلية بالعربي أو بالإنجليزي على الأقل."
        : "Please enter the pharmacy name in Arabic or English.";
      nextErrors.pharmacy_name_ar = msg;
      nextErrors.pharmacy_name_en = msg;
    } else {
      if (prevAr && !trimmedAr) {
        nextErrors.pharmacy_name_ar = isRTL
          ? "لا يمكن ترك اسم الصيدلية بالعربي فارغًا."
          : "Arabic pharmacy name cannot be empty.";
      }
      if (prevEn && !trimmedEn) {
        nextErrors.pharmacy_name_en = isRTL
          ? "لا يمكن ترك اسم الصيدلية بالإنجليزي فارغًا."
          : "English pharmacy name cannot be empty.";
      }
    }

    if (trimmedAr.length > 255) {
      nextErrors.pharmacy_name_ar = isRTL
        ? "اسم الصيدلية بالعربي يجب ألا يتجاوز 255 حرفًا."
        : "Arabic pharmacy name must not exceed 255 characters.";
    }
    if (trimmedEn.length > 255) {
      nextErrors.pharmacy_name_en = isRTL
        ? "اسم الصيدلية بالإنجليزي يجب ألا يتجاوز 255 حرفًا."
        : "English pharmacy name must not exceed 255 characters.";
    }

    const rawShipping = String(form.shipping_fee ?? "").trim();
    const isBadNumberInput = Boolean(shippingFeeInputRef.current?.validity?.badInput);

    if (isBadNumberInput) {
      nextErrors.shipping_fee = t("settingsPage.shippingFeeInvalid");
    } else if (rawShipping === "") {
      nextErrors.shipping_fee = t("settingsPage.shippingFeeRequired");
    } else if (!NUMERIC_PATTERN.test(rawShipping)) {
      nextErrors.shipping_fee = t("settingsPage.shippingFeeInvalid");
    } else {
      const parsedShipping = Number(rawShipping);
      if (!Number.isFinite(parsedShipping)) {
        nextErrors.shipping_fee = t("settingsPage.shippingFeeInvalid");
      } else if (parsedShipping < 0) {
        nextErrors.shipping_fee = t("settingsPage.shippingFeeNegative");
      }
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // ── Handle Save ────────────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (!validateForm()) {
      showToast(
        isRTL
          ? "يرجى مراجعة الحقول المطلوبة وإصلاح الأخطاء."
          : "Please review the required fields and fix validation errors.",
        "error"
      );
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...buildPharmacyNameUpdateFields({
          form,
          currentSettings: settings,
        }),
        whatsapp_number: form.whatsapp_number,
        landline_number: form.landline_number,
        facebook_url: form.facebook_url,
        instagram_url: form.instagram_url,
        tiktok_url: form.tiktok_url,
        shipping_fee: Number(String(form.shipping_fee ?? "").trim()),
      };

      const response = await settingsService.updateSettings(
        payload,
        logoFile,
        token
      );
      const updated = response?.data?.data || response?.data || response;

      if (updated) {
        updateSettingsState(updated);
        resetPharmacistPharmacyCache();
        resetCashierPharmacyCache();
        resetPublicPharmacyCache();
        refetchPublicPharmacy({ force: true });
        setForm({
          pharmacy_name: updated.pharmacy_name || "",
          pharmacy_name_ar: updated.pharmacy_name_ar || "",
          pharmacy_name_en: updated.pharmacy_name_en || "",
          whatsapp_number: updated.whatsapp_number || "",
          landline_number: updated.landline_number || "",
          facebook_url: updated.facebook_url || "",
          instagram_url: updated.instagram_url || "",
          tiktok_url: updated.tiktok_url || "",
          shipping_fee:
            updated.shipping_fee !== undefined && updated.shipping_fee !== null
              ? formatShippingFeeForInput(updated.shipping_fee)
              : formatShippingFeeForInput(form.shipping_fee),
        });
        setFieldErrors({});
        // Clear logo selection — the new logo is now the saved one
        setLogoFile(null);
        setLogoPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }

      showToast(
        isRTL ? "تم حفظ الإعدادات بنجاح." : "Settings saved successfully.",
        "success"
      );
    } catch (err) {
      console.error("Error saving settings:", err);
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        });
        setFieldErrors(mapped);
      }
      const msg =
        err?.response?.data?.message ||
        (isRTL
          ? "فشل حفظ الإعدادات. يرجى المحاولة مرة أخرى."
          : "Failed to save settings. Please try again.");
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  // ── Cleanup ────────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => clearTimeout(toastTimeoutRef.current);
  }, []);

  // ── Render: Loading Skeleton ───────────────────────────────────────────────
  if (pageLoading) {
    return (
      <div className="settings-management-container" dir={isRTL ? "rtl" : "ltr"}>
        <div className="settings-page-header">
          <div>
            <div className="skeleton-pulse" style={{ width: 220, height: 28, borderRadius: 6, marginBottom: 8 }} />
            <div className="skeleton-pulse" style={{ width: 320, height: 16, borderRadius: 4 }} />
          </div>
        </div>
        <div className="settings-cards-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="settings-card">
              <div className="skeleton-pulse" style={{ width: 160, height: 20, borderRadius: 4, marginBottom: "1.25rem" }} />
              {[1, 2].map((j) => (
                <div key={j} style={{ marginBottom: "1rem" }}>
                  <div className="skeleton-pulse" style={{ width: 100, height: 14, borderRadius: 4, marginBottom: 6 }} />
                  <div className="skeleton-pulse" style={{ width: "100%", height: 44, borderRadius: 8 }} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Render: Error ──────────────────────────────────────────────────────────
  if (pageError) {
    return (
      <div className="settings-management-container" dir={isRTL ? "rtl" : "ltr"}>
        <div className="settings-error-wrapper">
          <FiAlertTriangle size={48} className="settings-error-icon" />
          <p className="settings-error-text">{pageError}</p>
          <button type="button" className="settings-retry-btn" onClick={loadSettings}>
            <FiRefreshCw size={16} />
            <span>{isRTL ? "إعادة المحاولة" : "Retry"}</span>
          </button>
        </div>
      </div>
    );
  }

  // ── Current Logo URL ───────────────────────────────────────────────────────
  const currentLogoUrl = logoPreview || settings?.logo_url || settings?.logo_path || null;

  // ── Render: Main ──────────────────────────────────────────────────────────
  return (
    <div className="settings-management-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Page Header */}
      <div className="settings-page-header">
        <div>
          <h1 className="dashboard-page-title">
            <FiSettings size={22} style={{ verticalAlign: "middle", marginInlineEnd: "0.5rem" }} />
            {t("dashboard.settings")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("dashboard.settingsSubtitle")}
          </p>
        </div>
      </div>

      {/* Global Toast Notification (matching Admin Dashboard pages) */}
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" />
            ) : (
              <FiAlertCircle className="toast-icon" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSave} noValidate>
        <div className="settings-cards-grid">

          {/* ── Card 1: Pharmacy Identity ──────────────────────────────────── */}
          <div className="settings-card">
            <div className="settings-card-header">
              <span className="settings-card-icon"><FiSettings size={18} /></span>
              <h2 className="settings-card-title">
                {isRTL ? "بيانات الصيدلية" : "Pharmacy Identity"}
              </h2>
            </div>

            {/* Pharmacy Name (Arabic & English) */}
            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="pharmacy_name_ar">
                {isRTL ? "اسم الصيدلية بالعربي" : "Pharmacy Name (Arabic)"}
              </label>
              <input
                id="pharmacy_name_ar"
                name="pharmacy_name_ar"
                type="text"
                dir="rtl"
                className={`settings-form-input ${
                  fieldErrors.pharmacy_name_ar ? "has-error" : ""
                }`}
                value={form.pharmacy_name_ar}
                onChange={handleChange}
                placeholder={
                  isRTL
                    ? "أدخل اسم الصيدلية بالعربي"
                    : "Enter pharmacy name in Arabic"
                }
                disabled={saving}
              />
              {fieldErrors.pharmacy_name_ar && (
                <span className="settings-field-error">
                  {fieldErrors.pharmacy_name_ar}
                </span>
              )}
            </div>

            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="pharmacy_name_en">
                {isRTL ? "اسم الصيدلية بالإنجليزي" : "Pharmacy Name (English)"}
              </label>
              <input
                id="pharmacy_name_en"
                name="pharmacy_name_en"
                type="text"
                dir="ltr"
                className={`settings-form-input ${
                  fieldErrors.pharmacy_name_en ? "has-error" : ""
                }`}
                value={form.pharmacy_name_en}
                onChange={handleChange}
                placeholder={
                  isRTL
                    ? "أدخل اسم الصيدلية بالإنجليزي"
                    : "Enter pharmacy name in English"
                }
                disabled={saving}
              />
              {fieldErrors.pharmacy_name_en && (
                <span className="settings-field-error">
                  {fieldErrors.pharmacy_name_en}
                </span>
              )}
            </div>

            {/* Phone Numbers */}
            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="whatsapp_number">
                <FiPhone size={13} style={{ marginInlineEnd: "0.3rem", verticalAlign: "middle" }} />
                {isRTL ? "رقم واتساب" : "WhatsApp Number"}
              </label>
              <input
                id="whatsapp_number"
                name="whatsapp_number"
                type="tel"
                className="settings-form-input"
                value={form.whatsapp_number}
                onChange={handleChange}
                placeholder="+20 1XX XXX XXXX"
                dir="ltr"
                disabled={saving}
              />
            </div>

            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="landline_number">
                <FiPhone size={13} style={{ marginInlineEnd: "0.3rem", verticalAlign: "middle" }} />
                {isRTL ? "رقم الهاتف الأرضي" : "Landline Number"}
              </label>
              <input
                id="landline_number"
                name="landline_number"
                type="tel"
                className="settings-form-input"
                value={form.landline_number}
                onChange={handleChange}
                placeholder="+20 2 XXXX XXXX"
                dir="ltr"
                disabled={saving}
              />
            </div>

            {/* Shipping Fee */}
            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="shipping_fee">
                <FiTruck size={13} style={{ marginInlineEnd: "0.3rem", verticalAlign: "middle" }} />
                {t("settingsPage.shippingFee")}
              </label>
              <div className="settings-input-with-unit">
                <input
                  ref={shippingFeeInputRef}
                  id="shipping_fee"
                  name="shipping_fee"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  dir="ltr"
                  className={`settings-form-input settings-input-currency ${
                    fieldErrors.shipping_fee ? "has-error" : ""
                  }`}
                  value={form.shipping_fee}
                  onChange={handleChange}
                  placeholder={t("settingsPage.shippingFeePlaceholder")}
                  disabled={saving}
                  aria-invalid={Boolean(fieldErrors.shipping_fee)}
                  aria-describedby="shipping_fee_hint"
                />
                <span className="settings-input-unit">{t("orders.currency")}</span>
              </div>
              <span id="shipping_fee_hint" className="settings-field-hint">
                {t("settingsPage.shippingFeeHint")}
              </span>
              {fieldErrors.shipping_fee && (
                <span className="settings-field-error" role="alert">
                  {fieldErrors.shipping_fee}
                </span>
              )}
            </div>
          </div>

          {/* ── Card 2: Logo ───────────────────────────────────────────────── */}
          <div className="settings-card">
            <div className="settings-card-header">
              <span className="settings-card-icon"><FiImage size={18} /></span>
              <h2 className="settings-card-title">
                {isRTL ? "لوجو الصيدلية" : "Pharmacy Logo"}
              </h2>
            </div>

            {/* Logo Preview */}
            <div className="settings-logo-preview-wrapper">
              {currentLogoUrl ? (
                <div className="settings-logo-preview">
                  <img
                    src={currentLogoUrl}
                    alt={isRTL ? "لوجو الصيدلية" : "Pharmacy logo"}
                    className="settings-logo-img"
                  />
                  {logoFile && (
                    <button
                      type="button"
                      className="settings-logo-remove-btn"
                      onClick={handleRemoveLogo}
                      title={isRTL ? "إزالة الصورة المختارة" : "Remove selected image"}
                    >
                      <FiX size={14} />
                    </button>
                  )}
                  {logoFile && (
                    <span className="settings-logo-new-badge">
                      {isRTL ? "جديد" : "New"}
                    </span>
                  )}
                </div>
              ) : (
                <div className="settings-logo-placeholder">
                  <FiImage size={40} />
                  <span>{isRTL ? "لا يوجد لوجو" : "No logo yet"}</span>
                </div>
              )}
            </div>

            {/* Upload Button */}
            <input
              ref={fileInputRef}
              id="logo-upload"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={handleLogoChange}
              disabled={saving}
            />
            <button
              type="button"
              className="settings-logo-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={saving}
            >
              <FiImage size={15} />
              <span>{isRTL ? "اختيار لوجو جديد" : "Choose New Logo"}</span>
            </button>

            {logoFile && (
              <p className="settings-logo-filename">
                <FiCheckCircle size={13} />
                <span>{logoFile.name}</span>
              </p>
            )}

            <p className="settings-logo-hint">
              {isRTL
                ? "يُفضَّل صورة مربعة بجودة عالية (PNG أو JPG)."
                : "Preferred: square image, high quality (PNG or JPG)."}
            </p>
          </div>

          {/* ── Card 3: Social Media ───────────────────────────────────────── */}
          <div className="settings-card">
            <div className="settings-card-header">
              <span className="settings-card-icon"><FiGlobe size={18} /></span>
              <h2 className="settings-card-title">
                {isRTL ? "روابط التواصل الاجتماعي" : "Social Media Links"}
              </h2>
            </div>

            {/* Facebook */}
            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="facebook_url">
                <FbIcon size={13} />
                <span style={{ marginInlineStart: "0.3rem" }}>Facebook</span>
              </label>
              <input
                id="facebook_url"
                name="facebook_url"
                type="url"
                className="settings-form-input"
                value={form.facebook_url}
                onChange={handleChange}
                placeholder="https://facebook.com/yourpage"
                dir="ltr"
                disabled={saving}
              />
            </div>

            {/* Instagram */}
            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="instagram_url">
                <FiInstagram size={13} />
                <span style={{ marginInlineStart: "0.3rem" }}>Instagram</span>
              </label>
              <input
                id="instagram_url"
                name="instagram_url"
                type="url"
                className="settings-form-input"
                value={form.instagram_url}
                onChange={handleChange}
                placeholder="https://instagram.com/yourprofile"
                dir="ltr"
                disabled={saving}
              />
            </div>

            {/* TikTok */}
            <div className="settings-form-group">
              <label className="settings-form-label" htmlFor="tiktok_url">
                <TikTokIcon size={13} />
                <span style={{ marginInlineStart: "0.3rem" }}>TikTok</span>
              </label>
              <input
                id="tiktok_url"
                name="tiktok_url"
                type="url"
                className="settings-form-input"
                value={form.tiktok_url}
                onChange={handleChange}
                placeholder="https://tiktok.com/@yourprofile"
                dir="ltr"
                disabled={saving}
              />
            </div>
          </div>
        </div>

        {/* Save Button Row */}
        <div className="settings-save-row">
          <button
            type="submit"
            className="settings-save-btn"
            disabled={saving}
          >
            {saving ? (
              <>
                <FiRefreshCw size={16} className="settings-spin-icon" />
                <span>{isRTL ? "جارٍ الحفظ..." : "Saving..."}</span>
              </>
            ) : (
              <>
                <FiSave size={16} />
                <span>{isRTL ? "حفظ الإعدادات" : "Save Settings"}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

