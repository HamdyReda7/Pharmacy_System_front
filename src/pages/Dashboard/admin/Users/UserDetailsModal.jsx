import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { FiX, FiAlertTriangle, FiShoppingBag, FiFileText } from "react-icons/fi";
import { userService } from "../../../../services/userService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import useTranslation from "../../../../hooks/useTranslation";

export default function UserDetailsModal({ user, isOpen, onClose, token, language }) {
  const { t } = useTranslation();
  const modalRef = useRef(null);
  const [fetchedUser, setFetchedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isRTL = language === "ar";

  const loadUserDetails = useCallback(async () => {
    if (!user?.id || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await userService.getUserById(user.id, token, language);
      if (response && response.success) {
        setFetchedUser(response.data);
      } else {
        throw new Error(
          resolveLocalizedMessage(
            response?.message,
            t("customersPage.detailsLoadError"),
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading user details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          t("customersPage.detailsLoadError"),
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [user, token, language]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore && isOpen) {
        loadUserDetails();
      }
    });
    return () => {
      ignore = true;
    };
  }, [isOpen, loadUserDetails]);

  // Accessibility: Focus trap & Escape key handler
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

  const displayName = fetchedUser?.name || user?.name || "";
  const initials = displayName
    ? displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "US";

  const formatDate = (dateString, long = true) => {
    if (!dateString) return "";
    try {
      const options = long 
        ? { year: "numeric", month: "long", day: "numeric" }
        : { year: "numeric", month: "short", day: "numeric" };
      return new Date(dateString).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", options);
    } catch {
      return dateString;
    }
  };

  const getRoleLabel = (role) => {
    if (!role) return "—";
    const rolesMap = {
      admin: language === "ar" ? "مدير" : "Admin",
      pharmacist: language === "ar" ? "صيدلي" : "Pharmacist",
      customer: language === "ar" ? "عميل" : "Customer",
      user: language === "ar" ? "مستخدم" : "User",
    };
    return rolesMap[role.toLowerCase()] || role;
  };

  const renderSkeletons = () => (
    <div className="user-details-layout">
      {/* Sidebar Skeleton */}
      <div className="user-info-sidebar">
        <div className="skeleton-pulse" style={{ width: "80px", height: "80px", borderRadius: "50%" }} />
        <div className="skeleton-text skeleton-pulse" style={{ width: "120px", height: "16px", marginTop: "1rem" }} />
        <div className="skeleton-text skeleton-pulse" style={{ width: "160px", height: "12px" }} />
      </div>
      {/* Main Content Skeleton */}
      <div className="user-main-content">
        <div className="details-section-card">
          <div className="skeleton-text skeleton-pulse" style={{ width: "100px", height: "18px", marginBottom: "1.5rem" }} />
          {[...Array(2)].map((_, i) => (
            <div key={i} className="order-item-card" style={{ marginBottom: "1rem" }}>
              <div className="skeleton-text skeleton-pulse" style={{ width: "150px" }} />
              <div className="skeleton-text skeleton-pulse" style={{ width: "200px" }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderError = () => (
    <div className="user-details-layout" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "200px" }}>
      <div style={{ textAlign: "center", padding: "2rem" }}>
        <FiAlertTriangle size={48} style={{ color: "var(--danger)", marginBottom: "1rem" }} />
        <p style={{ color: "var(--danger)", fontWeight: "600", marginBottom: "1rem" }}>{error}</p>
        <button type="button" className="retry-action-btn" onClick={loadUserDetails} style={{ padding: "0.5rem 1.5rem", borderRadius: "var(--radius-md)" }}>
          {language === "ar" ? "إعادة المحاولة" : "Retry"}
        </button>
      </div>
    </div>
  );

  const rawUser = fetchedUser || user || {};
  const displayUser = {
    ...rawUser,
    name: rawUser.name || "",
    email: rawUser.email || "",
    phone: rawUser.phone || "",
    image: rawUser.image || null,
    role: rawUser.role || "",
    is_active: rawUser.is_active ?? rawUser.status,
    status: rawUser.status ?? rawUser.is_active,
    created_at: rawUser.created_at || rawUser.createdAt || "",
  };
  const isActive = Boolean(
    displayUser.is_active === true ||
    displayUser.is_active === 1 ||
    displayUser.is_active === "active" ||
    displayUser.status === true ||
    displayUser.status === 1 ||
    displayUser.status === "active"
  );

  const orders = fetchedUser?.orders || [];
  const prescriptions = fetchedUser?.prescriptions || [];

  return createPortal(
    <div 
      className="admin-modal-overlay" 
      onClick={onClose} 
      role="dialog" 
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div 
        className="admin-modal-content user-details-modal-content" 
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header */}
        <div className="admin-modal-header">
          <h3>{language === "ar" ? "تفاصيل المستخدم" : "User Details"}</h3>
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
          <div className="admin-details-loading">
            <div className="admin-details-spinner" />
            <p>
              {isRTL
                ? "جاري تحميل تفاصيل العميل..."
                : "Loading customer details..."}
            </p>
          </div>
        ) : error ? (
          renderError()
        ) : (
          <div className="user-details-layout">
            
            {/* Left Sidebar: User Profile Info */}
            <div className="user-info-sidebar">
              {displayUser.image ? (
                <img src={displayUser.image} alt={displayUser.name} className="user-avatar" style={{ width: "80px", height: "80px" }} />
              ) : (
                <div className="user-avatar-placeholder" style={{ width: "80px", height: "80px", fontSize: "2rem" }}>
                  {initials}
                </div>
              )}
              <h4 style={{ margin: "0.5rem 0 0.25rem 0", fontWeight: "700", color: "var(--text-primary)" }}>{displayUser.name}</h4>
              <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
                {isActive ? (language === "ar" ? "نشط" : "Active") : (language === "ar" ? "غير نشط" : "Inactive")}
              </span>

              <div style={{ width: "100%", marginTop: "1rem", borderTop: "1px solid var(--border-light)", paddingTop: "1rem", display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.85rem" }}>
                <div>
                  <span style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                    {language === "ar" ? "الدور" : "Role"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>{displayUser.role ? getRoleLabel(displayUser.role) : "—"}</span>
                </div>
                <div>
                  <span style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                    {language === "ar" ? "البريد الإلكتروني" : "Email"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)", wordBreak: "break-all" }}>{displayUser.email}</span>
                </div>
                <div>
                  <span style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                    {language === "ar" ? "رقم الهاتف" : "Phone"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>{displayUser.phone || "—"}</span>
                </div>
                <div>
                  <span style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                    {language === "ar" ? "تاريخ الإنشاء" : "Created Date"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>{formatDate(displayUser.created_at || displayUser.createdAt)}</span>
                </div>
              </div>
            </div>

            {/* Right Panel: Orders and Prescriptions */}
            <div className="user-main-content">
              
              {/* Orders Section */}
              <div className="details-section-card">
                <h3 className="details-section-title">
                  <FiShoppingBag />
                  {language === "ar" ? "الطلبات" : "Orders"}
                </h3>

                {orders.length === 0 ? (
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", textAlign: "center", padding: "1rem" }}>
                    {language === "ar" ? "لا توجد طلبات." : "No orders found."}
                  </p>
                ) : (
                  <div className="orders-list">
                    {orders.map((order) => {
                      const orderActive = order.status === "completed" || order.status === "delivered";
                      return (
                        <div className="order-item-card" key={order.id}>
                          <div className="order-header">
                            <span style={{ fontWeight: "700", color: "var(--brand-purple, #6558d3)" }}>
                              #{order.order_number}
                            </span>
                            <span className={`status-badge ${orderActive ? "active" : "inactive"}`} style={{ textTransform: "capitalize" }}>
                              {order.status}
                            </span>
                            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                              {formatDate(order.created_at || order.createdAt, false)}
                            </span>
                            <span style={{ fontWeight: "700", fontSize: "0.9rem", color: "var(--text-primary)" }}>
                              {order.total} EGP
                            </span>
                          </div>

                          {/* Customer Info inside Order */}
                          <div className="order-customer-info">
                            <div>
                              <strong style={{ color: "var(--text-secondary)" }}>{language === "ar" ? "الاسم:" : "Name:"}</strong>{" "}
                              <span style={{ color: "var(--text-primary)", fontWeight: "600" }}>{order.customer?.name}</span>
                            </div>
                            <div>
                              <strong style={{ color: "var(--text-secondary)" }}>{language === "ar" ? "الهاتف:" : "Phone:"}</strong>{" "}
                              <span style={{ color: "var(--text-primary)", fontWeight: "600" }}>{order.customer?.phone}</span>
                            </div>
                            <div>
                              <strong style={{ color: "var(--text-secondary)" }}>{language === "ar" ? "المحافظة:" : "Governorate:"}</strong>{" "}
                              <span style={{ color: "var(--text-primary)", fontWeight: "600" }}>{order.customer?.governorate}</span>
                            </div>
                            <div>
                              <strong style={{ color: "var(--text-secondary)" }}>{language === "ar" ? "العنوان:" : "Address:"}</strong>{" "}
                              <span style={{ color: "var(--text-primary)", fontWeight: "600" }}>{order.customer?.address}</span>
                            </div>
                            {order.customer?.notes && (
                              <div style={{ gridColumn: "1 / -1" }}>
                                <strong style={{ color: "var(--text-secondary)" }}>{language === "ar" ? "ملاحظات:" : "Notes:"}</strong>{" "}
                                <span style={{ color: "var(--text-primary)" }}>{order.customer?.notes}</span>
                              </div>
                            )}
                          </div>

                          {/* Order Products */}
                          <div className="order-products-list">
                            {(!order.items || order.items.length === 0) ? (
                              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                                {language === "ar" ? "لا توجد منتجات في هذا الطلب." : "No products in this order."}
                              </span>
                            ) : (
                              order.items.map((item) => (
                                <div className="order-product-row" key={item.id}>
                                  <span style={{ color: "var(--text-primary)" }}>
                                    {language === "ar" 
                                      ? (item.product?.title_ar || item.product?.title_en || "منتج") 
                                      : (item.product?.title_en || item.product?.title_ar || "Product")}
                                  </span>
                                  <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                                    x{item.quantity} - {item.price} EGP
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Prescriptions Section */}
              <div className="details-section-card">
                <h3 className="details-section-title">
                  <FiFileText />
                  {language === "ar" ? "الروشتات" : "Prescriptions"}
                </h3>

                {prescriptions.length === 0 ? (
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", textAlign: "center", padding: "1rem" }}>
                    {language === "ar" ? "لا توجد روشتات." : "No prescriptions found."}
                  </p>
                ) : (
                  <div className="prescriptions-grid">
                    {prescriptions.map((prescription) => {
                      const prescriptionActive = prescription.status === "approved" || prescription.status === "completed";
                      return (
                        <div className="prescription-card" key={prescription.id}>
                          {prescription.image ? (
                            <a href={prescription.image} target="_blank" rel="noopener noreferrer" title="View full image">
                              <img src={prescription.image} alt="Prescription" className="prescription-img" />
                            </a>
                          ) : (
                            <div className="prescription-img" style={{ display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--background)", color: "var(--text-secondary)", fontSize: "0.8rem", fontWeight: "600" }}>
                              {language === "ar" ? "لا توجد صورة" : "No Image"}
                            </div>
                          )}
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "0.75rem" }}>
                            <span className={`status-badge ${prescriptionActive ? "active" : "inactive"}`} style={{ textTransform: "capitalize", margin: "0 auto" }}>
                              {prescription.status}
                            </span>
                            <span style={{ color: "var(--text-secondary)" }}>
                              {formatDate(prescription.created_at || prescription.createdAt, false)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
