import { useState, useRef } from "react";
import {
  FiMoreVertical,
  FiEye,
  FiEdit2,
  FiCheckCircle,
  FiSlash,
  FiShoppingBag,
} from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";

function SupplierTableRow({
  supplier,
  onViewDetails,
  onEdit,
  onToggleStatus,
  language,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const toggleDropdown = (e) => {
    e.stopPropagation();
    setShowDropdown(!showDropdown);
  };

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
    <tr>
      {/* 1. Supplier: Avatar & Name */}
      <td>
        <div className="supplier-cell">
          <div className="supplier-avatar-placeholder">{initials}</div>
          <div className="supplier-name-col">
            <span className="supplier-full-name">{supplier.name || "—"}</span>
          </div>
        </div>
      </td>

      {/* 2. Phone */}
      <td dir="ltr" style={{ textAlign: isRTL ? "right" : "left" }}>
        {supplier.phone || "—"}
      </td>

      {/* 3. Email */}
      <td>{supplier.email || "—"}</td>

      {/* 4. Address */}
      {/* <td style={{ maxWidth: "200px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={supplier.address}>
        {supplier.address || "—"}
      </td> */}

      {/* 5. Tax Number */}
      <td style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>
        {supplier.tax_number || "—"}
      </td>

      {/* 6. Purchases Count */}
      <td>
        <span className="purchases-badge">
          <FiShoppingBag size={13} />
          <span>{supplier.purchases_count ?? 0}</span>
        </span>
      </td>

      {/* 7. Status */}
      <td>
        <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
          {isActive
            ? isRTL
              ? "نشط"
              : "Active"
            : isRTL
            ? "غير نشط"
            : "Inactive"}
        </span>
      </td>

      {/* 8. Created Date */}
      <td>{formatDate(supplier.created_at)}</td>

      {/* 9. Actions Menu */}
      <td>
        <div className="actions-menu-container" style={{ position: "relative" }}>
          <button
            type="button"
            className="actions-trigger-btn"
            ref={triggerRef}
            onClick={toggleDropdown}
            aria-label="Actions"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-secondary, #64748b)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "4px",
            }}
          >
            <FiMoreVertical size={16} />
          </button>

          <FloatingDropdown
            triggerRef={triggerRef}
            isOpen={showDropdown}
            onClose={() => setShowDropdown(false)}
            dir={isRTL ? "rtl" : "ltr"}
          >
            {/* View Details */}
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                if (onViewDetails) onViewDetails(supplier);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                padding: "0.5rem 1rem",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: "0.85rem",
                color: "var(--text-primary, #0f172a)",
              }}
            >
              <FiEye size={14} />
              <span>{isRTL ? "عرض التفاصيل" : "View Details"}</span>
            </button>

            {/* Edit Supplier */}
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                if (onEdit) onEdit(supplier);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                padding: "0.5rem 1rem",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: "0.85rem",
                color: "var(--text-primary, #0f172a)",
              }}
            >
              <FiEdit2 size={14} />
              <span>{isRTL ? "تعديل المورد" : "Edit Supplier"}</span>
            </button>

            {/* Toggle Status */}
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                if (onToggleStatus) onToggleStatus(supplier);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                padding: "0.5rem 1rem",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: "0.85rem",
                color: isActive ? "#dc2626" : "#059669",
              }}
            >
              {isActive ? <FiSlash size={14} /> : <FiCheckCircle size={14} />}
              <span>
                {isActive
                  ? isRTL
                    ? "تعطيل المورد"
                    : "Deactivate"
                  : isRTL
                  ? "تفعيل المورد"
                  : "Activate"}
              </span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function SuppliersTable({
  suppliers = [],
  onViewDetails,
  onEdit,
  onToggleStatus,
  language,
}) {
  const isRTL = language === "ar";

  return (
    <div className="suppliers-table-wrapper">
      <table className="suppliers-table" dir={isRTL ? "rtl" : "ltr"}>
        <thead>
          <tr>
            <th>{isRTL ? "اسم المورد" : "Supplier Name"}</th>
            <th>{isRTL ? "الهاتف" : "Phone"}</th>
            <th>{isRTL ? "البريد الإلكتروني" : "Email"}</th>
            {/* <th>{isRTL ? "العنوان" : "Address"}</th> */}
            <th>{isRTL ? "الرقم الضريبي" : "Tax Number"}</th>
            <th>{isRTL ? "المشتريات" : "Purchases"}</th>
            <th>{isRTL ? "الحالة" : "Status"}</th>
            <th>{isRTL ? "تاريخ الإنشاء" : "Created At"}</th>
            <th style={{ width: "50px", textAlign: "center" }}>
              {isRTL ? "الإجراءات" : "Actions"}
            </th>
          </tr>
        </thead>
        <tbody>
          {suppliers.map((supplier) => (
            <SupplierTableRow
              key={supplier.id}
              supplier={supplier}
              onViewDetails={onViewDetails}
              onEdit={onEdit}
              onToggleStatus={onToggleStatus}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

