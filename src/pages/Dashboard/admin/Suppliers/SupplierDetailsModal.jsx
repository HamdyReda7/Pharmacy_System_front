import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiPhone,
  FiMail,
  FiMapPin,
  FiFileText,
  FiShoppingBag,
  FiCalendar,
  FiClock,
  FiEdit2,
  FiCheckCircle,
  FiSlash,
} from "react-icons/fi";
import { supplierService } from "../../../../services/supplierService";

export default function SupplierDetailsModal({
  supplier,
  isOpen,
  onClose,
  onEdit,
  onToggleStatus,
  token,
  language,
}) {
  const modalRef = useRef(null);
  const [fetchedSupplier, setFetchedSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isRTL = language === "ar";

  const loadSupplierDetails = useCallback(async () => {
    if (!supplier?.id || !token) return;
    setLoading(true);
    setError("");

    try {
      const response = await supplierService.getSupplierById(supplier.id, token);
      if (response && response.success !== false) {
        const data = response.data?.data || response.data || response;
        setFetchedSupplier(data);
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشل تحميل تفاصيل المورد."
              : "Failed to load supplier details.")
        );
      }
    } catch (err) {
      console.error("Error loading supplier details:", err);
      setError(
        language === "ar"
          ? "فشل تحميل تفاصيل المورد. يرجى المحاولة مرة أخرى."
          : "Failed to load supplier details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [supplier, token, language]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore && isOpen) {
        loadSupplierDetails();
      }
    });
    return () => {
      ignore = true;
    };
  }, [isOpen, loadSupplierDetails]);

  // Focus trap and Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".admin-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusableElements = modalRef.current.querySelectorAll(
          "button:not([disabled])"
        );
        if (focusableElements.length === 0) return;
        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            last.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === last) {
            first.focus();
            e.preventDefault();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !supplier) return null;

  const currentSupplier = fetchedSupplier || supplier;

  const displayName = currentSupplier.name || "";
  const initials = displayName
    ? displayName
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "SP";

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

  const formatDate = (dateStr, includeTime = false) => {
    if (!dateStr) return "—";
    try {
      const date = new Date(dateStr);
      const options = {
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      if (includeTime) {
        options.hour = "2-digit";
        options.minute = "2-digit";
      }
      return date.toLocaleDateString(isRTL ? "ar-EG" : "en-US", options);
    } catch {
      return dateStr;
    }
  };

  const renderLoading = () => (
    <div className="supplier-modal-loading">
      <div className="supplier-spinner" />
      <p>
        {isRTL ? "جاري تحميل تفاصيل المورد..." : "Loading supplier details..."}
      </p>
    </div>
  );

  const renderError = () => (
    <div style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
      <FiAlertTriangle size={44} style={{ color: "var(--danger, #ef4444)", marginBottom: "0.75rem" }} />
      <p style={{ color: "var(--danger, #ef4444)", fontWeight: "600", marginBottom: "1rem" }}>{error}</p>
      <button
        type="button"
        className="retry-action-btn"
        onClick={loadSupplierDetails}
        style={{ padding: "0.5rem 1.5rem", borderRadius: "8px" }}
      >
        {isRTL ? "إعادة المحاولة" : "Retry"}
      </button>
    </div>
  );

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
        {/* Header */}
        <div className="admin-modal-header">
          <div>
            <h3>{isRTL ? "تفاصيل المورد" : "Supplier Details"}</h3>
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary, #64748b)" }}>
              {isRTL ? `كود المورد: #${currentSupplier.id}` : `Supplier ID: #${currentSupplier.id}`}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        {loading ? (
          renderLoading()
        ) : error ? (
          renderError()
        ) : (
          <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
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
                  style={{ width: "56px", height: "56px", fontSize: "1.3rem", borderRadius: "10px" }}
                >
                  {initials}
                </div>
                <div style={{ textAlign: "start" }}>
                  <h4 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary, #0f172a)" }}>
                    {currentSupplier.name}
                  </h4>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.35rem" }}>
                    <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
                      {isActive ? (isRTL ? "نشط" : "Active") : (isRTL ? "غير نشط" : "Inactive")}
                    </span>
                    <span className="purchases-badge">
                      <FiShoppingBag size={12} />
                      <span>{currentSupplier.purchases_count ?? 0} {isRTL ? "عملية شراء" : "purchases"}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Action Buttons */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "nowrap", flexShrink: 0 }}>
                <button
                  type="button"
                  className="mobile-action-btn"
                  onClick={() => {
                    onClose();
                    if (onEdit) onEdit(currentSupplier);
                  }}
                  style={{ padding: "0.5rem 1rem" }}
                >
                  <FiEdit2 size={14} />
                  <span>{isRTL ? "تعديل البيانات" : "Edit"}</span>
                </button>

                <button
                  type="button"
                  className={`mobile-action-btn toggle-btn ${isActive ? "to-inactive" : "to-active"}`}
                  onClick={() => {
                    if (onToggleStatus) onToggleStatus(currentSupplier);
                  }}
                  style={{
                    padding: "0.5rem 1rem",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                  }}
                >
                  {isActive ? <FiSlash size={14} /> : <FiCheckCircle size={14} />}
                  <span>
                    {isActive
                      ? isRTL
                        ? "تعطيل الحساب"
                        : "Deactivate"
                      : isRTL
                      ? "تفعيل الحساب"
                      : "Activate"}
                  </span>
                </button>
              </div>
            </div>

            {/* Information Grid */}
            <div className="supplier-detail-grid">
              {/* Phone */}
              <div className="supplier-detail-item">
                <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <FiPhone size={13} />
                  <span>{isRTL ? "رقم الهاتف" : "Phone Number"}</span>
                </span>
                <span className="value" dir="ltr" style={{ textAlign: isRTL ? "right" : "left" }}>
                  {currentSupplier.phone || "—"}
                </span>
              </div>

              {/* Email */}
              <div className="supplier-detail-item">
                <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <FiMail size={13} />
                  <span>{isRTL ? "البريد الإلكتروني" : "Email Address"}</span>
                </span>
                <span className="value">
                  {currentSupplier.email || "—"}
                </span>
              </div>

              {/* Tax Number */}
              <div className="supplier-detail-item">
                <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <FiFileText size={13} />
                  <span>{isRTL ? "الرقم الضريبي" : "Tax Number"}</span>
                </span>
                <span className="value" style={{ fontFamily: "monospace" }}>
                  {currentSupplier.tax_number || "—"}
                </span>
              </div>

              {/* Address */}
              <div className="supplier-detail-item">
                <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <FiMapPin size={13} />
                  <span>{isRTL ? "العنوان" : "Address"}</span>
                </span>
                <span className="value">
                  {currentSupplier.address || "—"}
                </span>
              </div>

              {/* Purchases Count */}
              <div className="supplier-detail-item">
                <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <FiShoppingBag size={13} />
                  <span>{isRTL ? "إجمالي المشتريات" : "Total Purchases"}</span>
                </span>
                <span className="value">
                  {currentSupplier.purchases_count ?? 0}
                </span>
              </div>

              {/* Status */}
              <div className="supplier-detail-item">
                <span className="label">
                  {isRTL ? "حالة التعامل" : "Status"}
                </span>
                <span className="value">
                  {isActive
                    ? isRTL ? "نشط (متاح للشراء)" : "Active"
                    : isRTL ? "غير نشط (معطّل)" : "Inactive"}
                </span>
              </div>

              {/* Created At */}
              <div className="supplier-detail-item">
                <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <FiCalendar size={13} />
                  <span>{isRTL ? "تاريخ الإنشاء" : "Created At"}</span>
                </span>
                <span className="value">
                  {formatDate(currentSupplier.created_at, true)}
                </span>
              </div>

              {/* Updated At */}
              <div className="supplier-detail-item">
                <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <FiClock size={13} />
                  <span>{isRTL ? "آخر تحديث" : "Last Updated"}</span>
                </span>
                <span className="value">
                  {formatDate(currentSupplier.updated_at, true)}
                </span>
              </div>
            </div>

            {/* Notes Section */}
            {currentSupplier.notes && (
              <div
                style={{
                  padding: "1rem",
                  backgroundColor: "var(--background, #f8fafc)",
                  borderRadius: "8px",
                  border: "1px solid var(--border-light, #e2e8f0)",
                  textAlign: "start",
                }}
              >
                <span
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--text-secondary, #64748b)",
                    marginBottom: "0.4rem",
                    textTransform: "uppercase",
                  }}
                >
                  {isRTL ? "الملاحظات" : "Notes"}
                </span>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-primary, #0f172a)", whiteSpace: "pre-wrap" }}>
                  {currentSupplier.notes}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="admin-modal-footer">
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={onClose}
          >
            {isRTL ? "إغلاق" : "Close"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

