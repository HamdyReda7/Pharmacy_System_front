import { useState, useRef } from "react";
import { FiEye, FiMoreVertical, FiEdit2 } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";

function CategoryTableRow({
  category,
  onViewDetails,
  onEdit,
  onToggleStatus,
  isToggling,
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

  // Show single name matching current dashboard language
  const displayName = isRTL
    ? category.name_ar || category.name_en || "—"
    : category.name_en || category.name_ar || "—";

  const initials = (displayName !== "—" ? displayName : "CA")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const isActive = category.status === "active" || category.is_active === true;

  return (
    <tr>
      {/* 1. Category (Image/Avatar + Single Language Name) */}
      <td>
        <div className="category-cell">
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
          <span className="category-name-cell">{displayName}</span>
        </div>
      </td>

      {/* 2. Products Count */}
      <td>
        <span className="products-count-badge">
          {category.products_count ?? 0}
        </span>
      </td>

      {/* 3. Sort Order */}
      <td>{category.sort_order ?? 0}</td>

      {/* 4. Status Toggle Switch (ON / OFF) */}
      <td>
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
            className={`category-toggle-switch ${isActive ? "is-on" : "is-off"} ${
              isToggling ? "is-loading" : ""
            }`}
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
      </td>

      {/* 5. Created Date */}
      <td>{formatDate(category.created_at)}</td>

      {/* 6. Actions (View Details & Edit only — No Delete) */}
      <td>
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
      </td>
    </tr>
  );
}

export default function CategoriesTable({
  categories,
  onViewDetails,
  onEdit,
  onToggleStatus,
  togglingIds = {},
  language,
}) {
  const { t } = useTranslation();

  return (
    <div className="categories-table-wrapper">
      <table className="dashboard-categories-table">
        <thead>
          <tr>
            <th>{t("categoriesPage.categoryColumn")}</th>
            <th>{t("categoriesPage.productsCount")}</th>
            <th>{t("categoriesPage.sortOrder")}</th>
            <th>{t("categoriesPage.status")}</th>
            <th>{t("categoriesPage.createdAt")}</th>
            <th>{t("categoriesPage.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => (
            <CategoryTableRow
              key={cat.id}
              category={cat}
              onViewDetails={onViewDetails}
              onEdit={onEdit}
              onToggleStatus={onToggleStatus}
              isToggling={Boolean(togglingIds[cat.id])}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
