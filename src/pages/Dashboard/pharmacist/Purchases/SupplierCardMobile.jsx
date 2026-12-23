import { FiEye, FiShoppingBag } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";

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

export default function SupplierCardMobile({
  suppliers,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();

  return (
    <div className="suppliers-mobile-view">
      {suppliers.map((supplier) => {
        const active = isSupplierActive(supplier);
        return (
          <div key={supplier.id} className="supplier-mobile-card">
            <div className="supplier-mobile-header">
              <div className="supplier-cell">
                <div className="supplier-avatar-placeholder">
                  {getInitials(supplier.name)}
                </div>
                <div className="supplier-name-col">
                  <span className="supplier-full-name">
                    {supplier.name || "—"}
                  </span>
                </div>
              </div>
              <span
                className={`status-badge ${active ? "active" : "inactive"}`}
              >
                {active
                  ? t("pharmacistSuppliersPage.active")
                  : t("pharmacistSuppliersPage.inactive")}
              </span>
            </div>

            <div className="supplier-mobile-body">
              <div className="supplier-mobile-row">
                <span className="label">
                  {t("pharmacistSuppliersPage.phoneCol")}
                </span>
                <span className="value">
                  <span dir="ltr" className="supplier-phone-text">
                    {supplier.phone || "—"}
                  </span>
                </span>
              </div>

              <div className="supplier-mobile-row">
                <span className="label">
                  {t("pharmacistSuppliersPage.purchasesCountCol")}
                </span>
                <span className="value">
                  <span className="purchases-badge">
                    <FiShoppingBag size={13} />
                    <span>{supplier.purchases_count ?? 0}</span>
                  </span>
                </span>
              </div>

              <div className="supplier-mobile-row">
                <span className="label">
                  {t("pharmacistSuppliersPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatDate(supplier.created_at, language)}
                </span>
              </div>
            </div>

            <div className="supplier-mobile-actions">
              <button
                type="button"
                className="mobile-action-btn"
                onClick={() => onViewDetails(supplier)}
              >
                <FiEye size={15} />
                <span>{t("pharmacistSuppliersPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
