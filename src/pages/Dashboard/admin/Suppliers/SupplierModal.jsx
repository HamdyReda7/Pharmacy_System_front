import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiLoader, FiAlertTriangle, FiPlus, FiCheck } from "react-icons/fi";
import { supplierService } from "../../../../services/supplierService";

export default function SupplierModal({
  isOpen,
  onClose,
  mode = "create", // "create" | "edit"
  supplier = null,
  onSupplierSaved,
  token,
  language,
}) {
  const modalRef = useRef(null);
  const isEdit = mode === "edit";
  const isRTL = language === "ar";

  // Form Fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("active"); // "active" | "inactive"

  // UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // Reset or initialize fields when modal opens or supplier changes
  useEffect(() => {
    if (!isOpen) return;

    if (isEdit && supplier) {
      setName(supplier.name || "");
      setPhone(supplier.phone || "");
      setEmail(supplier.email || "");
      setAddress(supplier.address || "");
      setTaxNumber(supplier.tax_number || "");
      setNotes(supplier.notes || "");

      const isActive = Boolean(
        supplier.is_active === true ||
        supplier.is_active === 1 ||
        supplier.is_active === "1" ||
        supplier.is_active === "active" ||
        supplier.status === true ||
        supplier.status === 1 ||
        supplier.status === "1" ||
        supplier.status === "active"
      );
      setStatus(isActive ? "active" : "inactive");
    } else {
      // Create mode defaults
      setName("");
      setPhone("");
      setEmail("");
      setAddress("");
      setTaxNumber("");
      setNotes("");
      setStatus("active");
    }

    setError("");
    setFieldErrors({});
  }, [isOpen, isEdit, supplier]);

  // Focus trap and Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const firstInput = modalRef.current?.querySelector("input:not([disabled])");
      if (firstInput) firstInput.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (!isSubmitting) onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusableElements = modalRef.current.querySelectorAll(
          "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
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
  }, [isOpen, isSubmitting, onClose]);

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = isRTL ? "اسم المورد مطلوب." : "Supplier name is required.";
    }
    if (!phone.trim()) {
      errors.phone = isRTL ? "رقم الهاتف مطلوب." : "Phone number is required.";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = isRTL ? "البريد الإلكتروني غير صالح." : "Invalid email address.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setError("");
    setFieldErrors({});

    try {
      if (isEdit) {
        // Construct partial payload with modified fields
        const payload = {};
        if (name.trim() !== (supplier?.name || "")) payload.name = name.trim();
        if (phone.trim() !== (supplier?.phone || "")) payload.phone = phone.trim();
        if (email.trim() !== (supplier?.email || "")) payload.email = email.trim();
        if (address.trim() !== (supplier?.address || "")) payload.address = address.trim();
        if (taxNumber.trim() !== (supplier?.tax_number || "")) payload.tax_number = taxNumber.trim();
        if (notes.trim() !== (supplier?.notes || "")) payload.notes = notes.trim() || null;

        const currentIsActive = Boolean(
          supplier?.is_active === true ||
          supplier?.is_active === 1 ||
          supplier?.is_active === "1" ||
          supplier?.is_active === "active" ||
          supplier?.status === true ||
          supplier?.status === 1 ||
          supplier?.status === "1" ||
          supplier?.status === "active"
        );
        const newIsActive = status === "active";
        if (newIsActive !== currentIsActive) {
          payload.status = newIsActive; // sends true / false as in Postman: { "status": false }
        }

        // If no fields changed specifically, send at least name & phone
        if (Object.keys(payload).length === 0) {
          payload.name = name.trim();
          payload.phone = phone.trim();
        }

        const res = await supplierService.updateSupplier(supplier.id, payload, token);
        if (res && res.success !== false) {
          const successMsg = isRTL
            ? "تم تحديث بيانات المورد بنجاح!"
            : "Supplier updated successfully!";
          if (onSupplierSaved) {
            onSupplierSaved(res.data || { ...supplier, ...payload }, successMsg);
          }
          onClose();
        } else {
          throw new Error(
            res?.message ||
              (isRTL ? "فشل تحديث بيانات المورد." : "Failed to update supplier.")
          );
        }
      } else {
        // Create Mode
        const payload = {
          name: name.trim(),
          phone: phone.trim(),
          status: status === "active" ? "active" : "inactive",
        };

        if (email.trim()) payload.email = email.trim();
        if (address.trim()) payload.address = address.trim();
        if (taxNumber.trim()) payload.tax_number = taxNumber.trim();
        if (notes.trim()) payload.notes = notes.trim();

        const res = await supplierService.createSupplier(payload, token);
        if (res && res.success !== false) {
          const successMsg = isRTL
            ? "تمت إضافة المورد الجديد بنجاح!"
            : "Supplier added successfully!";
          if (onSupplierSaved) {
            onSupplierSaved(res.data || payload, successMsg);
          }
          onClose();
        } else {
          throw new Error(
            res?.message ||
              (isRTL ? "فشل إضافة المورد الجديد." : "Failed to create supplier.")
          );
        }
      }
    } catch (err) {
      console.error("Error saving supplier:", err);
      if (err.response?.data?.errors) {
        setFieldErrors(err.response.data.errors);
      }
      const msg =
        err.response?.data?.message ||
        (isRTL
          ? "حدث خطأ أثناء حفظ بيانات المورد. يرجى مراجعة المدخلات."
          : "An error occurred while saving the supplier. Please check your inputs.");
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div
        className="admin-modal-content supplier-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="admin-modal-header">
          <div>
            <h3>
              {isEdit
                ? isRTL
                  ? "تعديل بيانات المورد"
                  : "Edit Supplier"
                : isRTL
                ? "إضافة مورد جديد"
                : "Add New Supplier"}
            </h3>
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary, #64748b)" }}>
              {isEdit
                ? isRTL
                  ? `تعديل بيانات المورد #${supplier?.id}`
                  : `Update details for supplier #${supplier?.id}`
                : isRTL
                ? "أدخل بيانات المورد لاعتماده في النظام"
                : "Enter supplier details to register in the system"}
            </span>
          </div>

          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* General Error Banner */}
            {error && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.75rem 1rem",
                  backgroundColor: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  borderRadius: "8px",
                  color: "#dc2626",
                  fontSize: "0.85rem",
                }}
              >
                <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <div className="supplier-form-grid">
              {/* Name */}
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="supplier-name">
                  {isRTL ? "اسم المورد" : "Supplier Name"}{" "}
                  <span style={{ color: "var(--danger, #ef4444)" }}>*</span>
                </label>
                <input
                  id="supplier-name"
                  type="text"
                  className={`admin-form-input ${fieldErrors.name ? "is-invalid" : ""}`}
                  placeholder={isRTL ? "مثال: شركة الأمل للمستلزمات الطبية" : "e.g. Al-Amal Medical Supplies"}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: null }));
                  }}
                  disabled={isSubmitting}
                />
                {fieldErrors.name && (
                  <span style={{ fontSize: "0.75rem", color: "#dc2626", marginTop: "2px", display: "block" }}>
                    {Array.isArray(fieldErrors.name) ? fieldErrors.name[0] : fieldErrors.name}
                  </span>
                )}
              </div>

              {/* Phone */}
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="supplier-phone">
                  {isRTL ? "رقم الهاتف" : "Phone Number"}{" "}
                  <span style={{ color: "var(--danger, #ef4444)" }}>*</span>
                </label>
                <input
                  id="supplier-phone"
                  type="tel"
                  dir="ltr"
                  className={`admin-form-input ${fieldErrors.phone ? "is-invalid" : ""}`}
                  placeholder={isRTL ? "مثال: +966501234567" : "e.g. +966501234567"}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: null }));
                  }}
                  disabled={isSubmitting}
                  style={{ textAlign: isRTL ? "right" : "left" }}
                />
                {fieldErrors.phone && (
                  <span style={{ fontSize: "0.75rem", color: "#dc2626", marginTop: "2px", display: "block" }}>
                    {Array.isArray(fieldErrors.phone) ? fieldErrors.phone[0] : fieldErrors.phone}
                  </span>
                )}
              </div>

              {/* Email */}
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="supplier-email">
                  {isRTL ? "البريد الإلكتروني (اختياري)" : "Email Address (Optional)"}
                </label>
                <input
                  id="supplier-email"
                  type="email"
                  className={`admin-form-input ${fieldErrors.email ? "is-invalid" : ""}`}
                  placeholder="contact@alamal-pharma.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: null }));
                  }}
                  disabled={isSubmitting}
                />
                {fieldErrors.email && (
                  <span style={{ fontSize: "0.75rem", color: "#dc2626", marginTop: "2px", display: "block" }}>
                    {Array.isArray(fieldErrors.email) ? fieldErrors.email[0] : fieldErrors.email}
                  </span>
                )}
              </div>

              {/* Tax Number */}
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="supplier-tax">
                  {isRTL ? "الرقم الضريبي (اختياري)" : "Tax Number (Optional)"}
                </label>
                <input
                  id="supplier-tax"
                  type="text"
                  className={`admin-form-input ${fieldErrors.tax_number ? "is-invalid" : ""}`}
                  placeholder="TAX-300123456700003"
                  value={taxNumber}
                  onChange={(e) => setTaxNumber(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              {/* Status */}
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="supplier-status">
                  {isRTL ? "حالة المورد" : "Supplier Status"}
                </label>
                <select
                  id="supplier-status"
                  className="admin-form-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={isSubmitting}
                  style={{ cursor: "pointer" }}
                >
                  <option value="active">{isRTL ? "نشط (متاح للشراء)" : "Active"}</option>
                  <option value="inactive">{isRTL ? "غير نشط (معطّل)" : "Inactive"}</option>
                </select>
              </div>

              {/* Address */}
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="supplier-address">
                  {isRTL ? "العنوان (اختياري)" : "Address (Optional)"}
                </label>
                <input
                  id="supplier-address"
                  type="text"
                  className="admin-form-input"
                  placeholder={isRTL ? "الرياض، المنطقة الصناعية الثانية" : "Riyadh, Industrial Area 2"}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              {/* Notes */}
              <div className="admin-form-group full-width">
                <label className="admin-form-label" htmlFor="supplier-notes">
                  {isRTL ? "ملاحظات إضافية (اختياري)" : "Notes (Optional)"}
                </label>
                <textarea
                  id="supplier-notes"
                  className="admin-form-input"
                  rows="3"
                  placeholder={isRTL ? "اكتب أي ملاحظات خاصة بالتعامل أو الشروط..." : "Write any remarks or terms..."}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={isSubmitting}
                  style={{ resize: "vertical" }}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="admin-modal-footer">
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {isRTL ? "إلغاء" : "Cancel"}
            </button>

            <button
              type="submit"
              className="admin-btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FiLoader className="animate-spin" size={16} />
                  <span>{isRTL ? "جاري الحفظ..." : "Saving..."}</span>
                </>
              ) : isEdit ? (
                <>
                  <FiCheck size={16} />
                  <span>{isRTL ? "تحديث المورد" : "Update Supplier"}</span>
                </>
              ) : (
                <>
                  <FiPlus size={16} />
                  <span>{isRTL ? "إضافة المورد" : "Add Supplier"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

