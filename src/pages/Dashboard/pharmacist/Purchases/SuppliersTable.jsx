import { useRef, useState } from "react";
import { FiEye, FiMoreVertical, FiShoppingBag } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";

const formatDate = (dateStr, language) => {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString(
      language === "ar" ? "ar-EG" : "en-US",
      {
        year: "numeric",
        month: "short",
        day: "numeric",
      }
    );
  } catch {
    return "—";
  }
};

const isSupplierActive = (supplier) =>
  Boolean(
    supplier?.is_active === true ||
      supplier?.is_active === 1 ||
      supplier?.is_active === "1" ||
      supplier?.is_active === "active" ||
      supplier?.status === true ||
      supplier?.status === 1 ||
      supplier?.status === "1" ||
      supplier?.status === "active"
  );

const getInitials = (name) => {
  if (!name) return "SP";
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

function SupplierTableRow({ supplier, onViewDetails, language }) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);
  const active = isSupplierActive(supplier);

  return (
    <tr>
      <td>
        <div className="supplier-cell">
          <div className="supplier-avatar-placeholder">
            {getInitials(supplier.name)}
          </div>
          <div className="supplier-name-col">
            <span className="supplier-full-name">{supplier.name || "—"}</span>
          </div>
        </div>
      </td>
      <td className="supplier-phone-cell">
        <span dir="ltr" className="supplier-phone-text">
          {supplier.phone || "—"}
        </span>
      </td>
      <td>
        <span className="purchases-badge">
          <FiShoppingBag size={13} />
          <span>{supplier.purchases_count ?? 0}</span>
        </span>
      </td>
      <td>
        <span className={`status-badge ${active ? "active" : "inactive"}`}>
          {active
            ? t("pharmacistSuppliersPage.active")
            : t("pharmacistSuppliersPage.inactive")}
        </span>
      </td>
      <td>{formatDate(supplier.created_at, language)}</td>
      <td>
        <div className="actions-menu-container">
          <button
            ref={triggerRef}
            type="button"
            className={`actions-trigger-btn ${showDropdown ? "active" : ""}`}
            onClick={() => setShowDropdown((prev) => !prev)}
            aria-label={t("pharmacistSuppliersPage.actionsCol")}
            aria-expanded={showDropdown}
            aria-haspopup="menu"
          >
            <FiMoreVertical size={17} />
          </button>

          <FloatingDropdown
            triggerRef={triggerRef}
            isOpen={showDropdown}
            onClose={() => setShowDropdown(false)}
            dir={isRTL ? "rtl" : "ltr"}
          >
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                if (onViewDetails) onViewDetails(supplier);
              }}
            >
              <FiEye size={15} />
              <span>{t("pharmacistSuppliersPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function SuppliersTable({ suppliers, onViewDetails, language }) {
  const { t } = useTranslation();

  return (
    <div className="suppliers-table-wrapper">
      <table className="suppliers-table">
        <thead>
          <tr>
            <th>{t("pharmacistSuppliersPage.supplierCol")}</th>
            <th className="supplier-phone-col">
              {t("pharmacistSuppliersPage.phoneCol")}
            </th>
            <th>{t("pharmacistSuppliersPage.purchasesCountCol")}</th>
            <th>{t("pharmacistSuppliersPage.statusCol")}</th>
            <th>{t("pharmacistSuppliersPage.createdAtCol")}</th>
            <th>{t("pharmacistSuppliersPage.actionsCol")}</th>
          </tr>
        </thead>
        <tbody>
          {suppliers.map((supplier) => (
            <SupplierTableRow
              key={supplier.id}
              supplier={supplier}
              onViewDetails={onViewDetails}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
