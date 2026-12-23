import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCalendar,
  FiClock,
  FiFileText,
  FiMail,
  FiMapPin,
  FiPhone,
  FiShoppingBag,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";

const formatDateTime = (dateStr, language, includeTime = true) => {
  if (!dateStr) return "—";
  try {
    const options = {
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    if (includeTime) {
      options.hour = "2-digit";
      options.minute = "2-digit";
    }
    return new Date(dateStr).toLocaleDateString(
      language === "ar" ? "ar-EG" : "en-US",
      options
    );
  } catch {
    return "—";
  }
};

export default function SupplierDetailsModal({
  supplier,
  isOpen,
  onClose,
  onReloadSupplier,
  language,
}) {
  const { t } = useTranslation();
  const modalRef = useRef(null);
  const requestIdRef = useRef(0);
  const onReloadRef = useRef(onReloadSupplier);
  const languageRef = useRef(language);
  const isRTL = language === "ar";

  useEffect(() => {
    onReloadRef.current = onReloadSupplier;
  }, [onReloadSupplier]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [freshSupplier, setFreshSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const supplierId = supplier?.id;

  const loadSupplierDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!supplierId) {
      setError(
        languageRef.current === "ar"
          ? "بيانات المورد غير متوفرة."
          : "Supplier data is unavailable."
      );
      setLoading(false);
      return;
    }

    const reloadFn = onReloadRef.current;
    if (!reloadFn) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const updated = await reloadFn(supplierId);
      if (reqId !== requestIdRef.current) return;

      if (updated) {
        setFreshSupplier(updated);
      } else {
        setError(
          languageRef.current === "ar"
            ? "تعذر العثور على بيانات هذا المورد."
            : "Could not find this supplier's data."
        );
      }
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading supplier details:", err);
      setError(
        err.response?.data?.message ||
          (languageRef.current === "ar"
            ? "تعذر تحميل تفاصيل المورد. يرجى المحاولة مرة أخرى."
            : "Failed to load supplier details. Please try again.")
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [supplierId]);

  // Automatically trigger loading when View Details opens for a supplier
  useEffect(() => {
    if (!isOpen) {
      requestIdRef.current += 1;
      setFreshSupplier(null);
      setError("");
      setLoading(false);
      return undefined;
    }

    setFreshSupplier(null);
    setError("");
    loadSupplierDetails();

    return () => {
      requestIdRef.current += 1;
    };
  }, [isOpen, loadSupplierDetails]);

  // Escape key & initial focus handling
  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".admin-modal-close-btn")?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !supplier) return null;

  const currentSupplier = freshSupplier || supplier;
  const hasValidSupplierId = Boolean(currentSupplier?.id);

  const isActive = Boolean(
    currentSupplier.is_active === true ||
      currentSupplier.is_active === 1 ||
      currentSupplier.is_active === "1" ||
      currentSupplier.is_active === "active" ||
      currentSupplier.status === true ||
      currentSupplier.status === 1 ||
      currentSupplier.status === "1" ||
      currentSupplier.status === "active"
  );

  const initials = currentSupplier.name
    ? currentSupplier.name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "SP";

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div
        className="admin-modal-content supplier-details-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header (Title/ID on start side, Close X button alone on end side) */}
        <div className="admin-modal-header">
          <div>
            <h3>{t("pharmacistSuppliersPage.detailsTitle")}</h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary, #64748b)",
              }}
            >
              {t("pharmacistSuppliersPage.supplierCode")}:{" "}
              {hasValidSupplierId ? `#${currentSupplier.id}` : "—"}
            </span>
          </div>

          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            aria-label={t("pharmacistSuppliersPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        {loading ? (
          <div className="admin-details-loading">
            <div className="admin-details-spinner" />
            <p>{t("pharmacistSuppliersPage.loadingDetails")}</p>
          </div>
        ) : error || !hasValidSupplierId ? (
          <div style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
            <FiAlertTriangle
              size={44}
              style={{ color: "var(--danger, #ef4444)", marginBottom: "0.75rem" }}
            />
            <p
              style={{
                color: "var(--danger, #ef4444)",
                fontWeight: 600,
                marginBottom: "1rem",
              }}
            >
              {error ||
                (language === "ar"
                  ? "بيانات المورد غير متوفرة."
                  : "Supplier data is unavailable.")}
            </p>
            {hasValidSupplierId && (
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadSupplierDetails}
                style={{ padding: "0.5rem 1.5rem", borderRadius: "8px" }}
              >
                {t("pharmacistSuppliersPage.retry")}
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "1.5rem",
            }}
          >
            {/* Top Identity Card */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "1rem",
                padding: "1.25rem",
                backgroundColor: "var(--background, #f8fafc)",
                borderRadius: "10px",
                border: "1px solid var(--border-light, #e2e8f0)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                <div
                  className="supplier-avatar-placeholder"
                  style={{
                    width: "56px",
                    height: "56px",
                    fontSize: "1.3rem",
                    borderRadius: "10px",
                  }}
                >
                  {initials}
                </div>
                <div style={{ textAlign: "start" }}>
                  <h4
                    style={{
                      margin: 0,
                      fontSize: "1.15rem",
                      fontWeight: 700,
                      color: "var(--text-primary, #0f172a)",
                    }}
                  >
                    {currentSupplier.name || "—"}
                  </h4>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      marginTop: "0.35rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      className={`status-badge ${
                        isActive ? "active" : "inactive"
                      }`}
                    >
                      {isActive
                        ? t("pharmacistSuppliersPage.active")
                        : t("pharmacistSuppliersPage.inactive")}
                    </span>
                    <span className="purchases-badge">
                      <FiShoppingBag size={12} />
                      <span>
                        {currentSupplier.purchases_count ?? 0}{" "}
                        {t("pharmacistSuppliersPage.purchasesCountCol")}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Information Grid */}
            <div className="supplier-detail-grid">
              <div className="supplier-detail-item">
                <span
                  className="label"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <FiPhone size={13} />
                  <span>{t("pharmacistSuppliersPage.phoneCol")}</span>
                </span>
                <span
                  className="value"
                  dir="ltr"
                  style={{ textAlign: isRTL ? "right" : "left" }}
                >
                  {currentSupplier.phone || "—"}
                </span>
              </div>

              <div className="supplier-detail-item">
                <span
                  className="label"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <FiMail size={13} />
                  <span>{t("pharmacistSuppliersPage.emailCol")}</span>
                </span>
                <span className="value">{currentSupplier.email || "—"}</span>
              </div>

              <div className="supplier-detail-item">
                <span
                  className="label"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <FiFileText size={13} />
                  <span>{t("pharmacistSuppliersPage.taxNumberCol")}</span>
                </span>
                <span className="value" style={{ fontFamily: "monospace" }}>
                  {currentSupplier.tax_number || "—"}
                </span>
              </div>

              <div className="supplier-detail-item">
                <span
                  className="label"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <FiMapPin size={13} />
                  <span>{t("pharmacistSuppliersPage.addressCol")}</span>
                </span>
                <span className="value">{currentSupplier.address || "—"}</span>
              </div>

              <div className="supplier-detail-item">
                <span
                  className="label"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <FiShoppingBag size={13} />
                  <span>{t("pharmacistSuppliersPage.purchasesCountCol")}</span>
                </span>
                <span className="value">
                  {currentSupplier.purchases_count ?? 0}
                </span>
              </div>

              <div className="supplier-detail-item">
                <span className="label">
                  {t("pharmacistSuppliersPage.statusCol")}
                </span>
                <span className="value">
                  {isActive
                    ? t("pharmacistSuppliersPage.active")
                    : t("pharmacistSuppliersPage.inactive")}
                </span>
              </div>

              <div className="supplier-detail-item">
                <span
                  className="label"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <FiCalendar size={13} />
                  <span>{t("pharmacistSuppliersPage.createdAtCol")}</span>
                </span>
                <span className="value">
                  {formatDateTime(currentSupplier.created_at, language, true)}
                </span>
              </div>

              <div className="supplier-detail-item">
                <span
                  className="label"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <FiClock size={13} />
                  <span>{t("pharmacistSuppliersPage.updatedAt")}</span>
                </span>
                <span className="value">
                  {formatDateTime(currentSupplier.updated_at, language, true)}
                </span>
              </div>
            </div>

            {/* Notes Box */}
            <div className="pharmacist-supplier-notes-box">
              <span className="pharmacist-supplier-notes-label">
                {t("pharmacistSuppliersPage.notes")}
              </span>
              <p className="pharmacist-supplier-notes-text">
                {currentSupplier.notes || t("pharmacistSuppliersPage.noNotes")}
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="admin-modal-footer">
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={onClose}
          >
            {t("pharmacistSuppliersPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
