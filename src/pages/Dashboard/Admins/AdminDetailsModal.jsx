import React, { useState, useEffect, useRef } from "react";
import { FiX, FiAlertTriangle, FiLoader } from "react-icons/fi";
import { adminService } from "../../../services/adminService";

export default function AdminDetailsModal({ admin, isOpen, onClose, token, language, t }) {
  const modalRef = useRef(null);
  const [fetchedAdmin, setFetchedAdmin] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lastFetchedIdRef = useRef(null);

  const isRTL = language === "ar";

  const loadAdminDetails = async () => {
    if (!admin?.id || !token) return;
    setLoading(true);
    setError("");
    try {
      const response = await adminService.getAdminById(admin.id, token);
      if (response && response.success) {
        setFetchedAdmin(response.data);
        lastFetchedIdRef.current = admin.id;
      } else {
        throw new Error(response.message || "Failed to load admin details.");
      }
    } catch (err) {
      console.error("Error loading admin details:", err);
      setError(
        language === "ar" 
          ? "فشل تحميل تفاصيل المشرف. يرجى المحاولة مرة أخرى." 
          : "Failed to load admin details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Cache management & trigger fetch when open
  useEffect(() => {
    if (isOpen) {
      if (lastFetchedIdRef.current !== admin?.id) {
        setFetchedAdmin(null);
        setError("");
        loadAdminDetails();
      }
    } else {
      // Clear cache when modal closes
      lastFetchedIdRef.current = null;
      setFetchedAdmin(null);
      setError("");
    }
  }, [isOpen, admin?.id]);

  // Accessibility: Focus trap & Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    // Automatically focus the close button on mount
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
        const focusableElements = modalRef.current.querySelectorAll("button:not([disabled])");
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

  if (!isOpen) return null;

  // Show row name initially to avoid blank header before loading
  const displayName = fetchedAdmin?.name || admin?.name || "";
  const initials = displayName
    ? displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "AD";

  const formatDate = (dateString) => {
    if (!dateString) return "";
    try {
      const options = { year: "numeric", month: "long", day: "numeric" };
      return new Date(dateString).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", options);
    } catch {
      return dateString;
    }
  };

  // Loading Skeletons
  const renderSkeletons = () => (
    <div className="admin-modal-body">
      <div className="modal-avatar-wrapper">
        <div className="skeleton-avatar skeleton-pulse" />
        <div className="skeleton-text-heading skeleton-pulse" style={{ margin: "0.5rem auto 0 auto" }} />
      </div>
      <div className="modal-details-grid" style={{ marginTop: "1rem" }}>
        {[...Array(6)].map((_, i) => (
          <div className="modal-detail-item" key={i}>
            <div className="skeleton-label skeleton-pulse" />
            <div className="skeleton-value skeleton-pulse" />
          </div>
        ))}
      </div>
    </div>
  );

  // Error State Layout
  const renderError = () => (
    <div className="admin-modal-body">
      <div className="retry-modal-wrapper">
        <FiAlertTriangle className="retry-modal-icon" size={48} />
        <p style={{ color: "var(--danger)", fontWeight: "600" }}>{error}</p>
        <button type="button" className="retry-modal-btn" onClick={loadAdminDetails}>
          {language === "ar" ? "إعادة المحاولة" : "Retry"}
        </button>
      </div>
    </div>
  );

  const displayAdmin = fetchedAdmin || admin;
  const isActive = displayAdmin.status === 1 || displayAdmin.status === "active" || displayAdmin.status === true;

  return (
    <div 
      className="admin-modal-overlay" 
      onClick={onClose} 
      role="dialog" 
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div 
        className="admin-modal-content" 
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className="admin-modal-header">
          <h3>{language === "ar" ? "تفاصيل المدير" : "Admin Details"}</h3>
          <button 
            className="admin-modal-close-btn" 
            onClick={onClose} 
            aria-label="Close modal"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Body */}
        {loading ? (
          renderSkeletons()
        ) : error ? (
          renderError()
        ) : (
          <div className="admin-modal-body">
            
            {/* Avatar and Name */}
            <div className="modal-avatar-wrapper">
              {displayAdmin.image ? (
                <img src={displayAdmin.image} alt={displayAdmin.name} className="modal-avatar" />
              ) : (
                <div className="modal-avatar-placeholder">{initials}</div>
              )}
            </div>

            {/* Details List */}
            <div className="modal-details-grid">
              
              {/* Full Name */}
              <div className="modal-detail-item">
                <span className="modal-detail-label">{language === "ar" ? "الاسم الكامل" : "Full Name"}</span>
                <span className="modal-detail-value">{displayAdmin.name}</span>
              </div>

              {/* Email Address */}
              <div className="modal-detail-item">
                <span className="modal-detail-label">{language === "ar" ? "البريد الإلكتروني" : "Email Address"}</span>
                <span className="modal-detail-value">{displayAdmin.email}</span>
              </div>

              {/* Phone Number */}
              <div className="modal-detail-item">
                <span className="modal-detail-label">{language === "ar" ? "رقم الهاتف" : "Phone Number"}</span>
                <span className="modal-detail-value">{displayAdmin.phone || "—"}</span>
              </div>

              {/* Role */}
              <div className="modal-detail-item">
                <span className="modal-detail-label">{language === "ar" ? "الدور" : "Role"}</span>
                <span className="modal-detail-value" style={{ textTransform: "capitalize" }}>
                  {displayAdmin.role === "manager" ? (language === "ar" ? "مدير عام" : "Manager") : (language === "ar" ? "مشرف" : "Admin")}
                </span>
              </div>

              {/* Status */}
              <div className="modal-detail-item">
                <span className="modal-detail-label">{language === "ar" ? "الحالة" : "Status"}</span>
                <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
                  {isActive 
                    ? (language === "ar" ? "نشط" : "Active") 
                    : (language === "ar" ? "غير نشط" : "Inactive")}
                </span>
              </div>

              {/* Created Date */}
              <div className="modal-detail-item">
                <span className="modal-detail-label">{language === "ar" ? "تاريخ الإنشاء" : "Created Date"}</span>
                <span className="modal-detail-value">{formatDate(displayAdmin.created_at || displayAdmin.createdAt)}</span>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
