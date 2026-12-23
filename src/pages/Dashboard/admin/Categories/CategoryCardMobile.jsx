import { useState, useRef } from "react";
import { FiEye, FiEdit2, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";

export default function CategoryCardMobile({
  category,
  onViewDetails,
  onEdit,
  onToggleStatus,
  isToggling = false,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    try {
      const options = { year: "numeric", month: "short", day: "numeric" };
      return new Date(dateString).toLocaleDateString(
        isRTL ? "ar-EG" : "en-US",
        options
      );
    } catch {
      return dateString;
    }
  };

  const displayName = isRTL
    ? category.name_ar || category.name_en || "—"
    : category.name_en || category.name_ar || "—";

  const initials = (displayName !== "—" ? displayName : "CA")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const isActive = category.status === "active" || category.is_active === true;

  return (
    <div className="category-mobile-card">
      <div className="category-card-top-row">
        <div className="category-card-image-info">
          {category.image_url ? (
            <img
              src={category.image_url}
              alt={displayName}
              className="category-image-preview-circle"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="category-image-placeholder">{initials}</div>
          )}
          <div className="category-card-names">
            <span className="category-card-title">{displayName}</span>
          </div>
        </div>

        <div className="category-card-top-actions">
          <div className="actions-menu-container">
            <button
              ref={triggerRef}
              type="button"
              className="actions-trigger-btn"
              onClick={(e) => {
                e.stopPropagation();
                setShowDropdown((prev) => !prev);
              }}
              aria-label={t("categoriesPage.actions")}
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
                  onViewDetails(category);
                }}
              >
                <FiEye size={15} />
                <span>{t("categoriesPage.viewDetails")}</span>
              </button>

              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  onEdit(category);
                }}
              >
                <FiEdit2 size={15} />
                <span>{t("categoriesPage.editCategory")}</span>
              </button>
            </FloatingDropdown>
          </div>
        </div>
      </div>

      <div className="category-card-body">
        <div className="category-mobile-row">
          <span className="label">{t("categoriesPage.productsCount")}</span>
          <span className="value">
            <span className="products-count-badge">
              {category.products_count ?? 0}
            </span>
          </span>
        </div>
        <div className="category-mobile-row">
          <span className="label">{t("categoriesPage.sortOrder")}</span>
          <span className="value">{category.sort_order ?? 0}</span>
        </div>
        <div className="category-mobile-row">
          <span className="label">{t("categoriesPage.status")}</span>
          <span className="value">
            <div className="category-toggle-wrap">
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                aria-label={
                  isActive
                    ? t("categoriesPage.active")
                    : t("categoriesPage.inactive")
                }
                className={`category-toggle-switch ${
                  isActive ? "is-on" : "is-off"
                } ${isToggling ? "is-loading" : ""}`}
                disabled={isToggling}
                onClick={() => onToggleStatus && onToggleStatus(category)}
              >
                <span className="category-toggle-thumb" />
              </button>
              <span
                className={`category-toggle-label ${
                  isActive ? "active" : "inactive"
                }`}
              >
                {isToggling
                  ? "..."
                  : isActive
                  ? t("categoriesPage.active")
                  : t("categoriesPage.inactive")}
              </span>
            </div>
          </span>
        </div>
        <div className="category-mobile-row">
          <span className="label">{t("categoriesPage.createdAt")}</span>
          <span className="value">{formatDate(category.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
