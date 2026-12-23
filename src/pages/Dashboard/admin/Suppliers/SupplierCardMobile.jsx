import {
  FiEye,
  FiEdit2,
  FiCheckCircle,
  FiSlash,
  FiPhone,
  FiMail,
  FiMapPin,
  FiFileText,
  FiShoppingBag,
} from "react-icons/fi";

export default function SupplierCardMobile({
  supplier,
  onViewDetails,
  onEdit,
  onToggleStatus,
  language,
}) {
  const isRTL = language === "ar";

  const initials = supplier.name
    ? supplier.name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "SP";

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

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="supplier-mobile-card" dir={isRTL ? "rtl" : "ltr"}>
      {/* Header: Avatar, Name & Status */}
      <div className="supplier-mobile-header">
        <div className="supplier-cell">
          <div className="supplier-avatar-placeholder">{initials}</div>
          <div className="supplier-name-col">
            <span className="supplier-full-name">{supplier.name || "—"}</span>
            {supplier.tax_number && (
              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary, #64748b)" }}>
                {isRTL ? `ضريبي: ${supplier.tax_number}` : `Tax: ${supplier.tax_number}`}
              </span>
            )}
          </div>
        </div>

        <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
          {isActive
            ? isRTL
              ? "نشط"
              : "Active"
            : isRTL
            ? "غير نشط"
            : "Inactive"}
        </span>
      </div>

      {/* Body: Key fields */}
      <div className="supplier-mobile-body">
        {supplier.phone && (
          <div className="supplier-mobile-row">
            <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <FiPhone size={13} />
              <span>{isRTL ? "الهاتف:" : "Phone:"}</span>
            </span>
            <span className="value" dir="ltr">
              {supplier.phone}
            </span>
          </div>
        )}

        {supplier.email && (
          <div className="supplier-mobile-row">
            <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <FiMail size={13} />
              <span>{isRTL ? "البريد الإلكتروني:" : "Email:"}</span>
            </span>
            <span className="value">{supplier.email}</span>
          </div>
        )}

        {supplier.address && (
          <div className="supplier-mobile-row">
            <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <FiMapPin size={13} />
              <span>{isRTL ? "العنوان:" : "Address:"}</span>
            </span>
            <span className="value">{supplier.address}</span>
          </div>
        )}

        <div className="supplier-mobile-row">
          <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <FiShoppingBag size={13} />
            <span>{isRTL ? "عدد المشتريات:" : "Purchases:"}</span>
          </span>
          <span className="value">
            <span className="purchases-badge">
              {supplier.purchases_count ?? 0}
            </span>
          </span>
        </div>

        <div className="supplier-mobile-row">
          <span className="label" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <FiFileText size={13} />
            <span>{isRTL ? "تاريخ التسجيل:" : "Registered:"}</span>
          </span>
          <span className="value">{formatDate(supplier.created_at)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="supplier-mobile-actions">
        <button
          type="button"
          className="mobile-action-btn"
          onClick={() => onViewDetails && onViewDetails(supplier)}
        >
          <FiEye size={14} />
          <span>{isRTL ? "التفاصيل" : "Details"}</span>
        </button>

        <button
          type="button"
          className="mobile-action-btn"
          onClick={() => onEdit && onEdit(supplier)}
        >
          <FiEdit2 size={14} />
          <span>{isRTL ? "تعديل" : "Edit"}</span>
        </button>

        <button
          type="button"
          className={`mobile-action-btn toggle-btn ${isActive ? "to-inactive" : "to-active"}`}
          onClick={() => onToggleStatus && onToggleStatus(supplier)}
        >
          {isActive ? <FiSlash size={14} /> : <FiCheckCircle size={14} />}
          <span>
            {isActive
              ? isRTL
                ? "تعطيل"
                : "Deactivate"
              : isRTL
              ? "تفعيل"
              : "Activate"}
          </span>
        </button>
      </div>
    </div>
  );
}

