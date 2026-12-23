import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiEdit2,
  FiTag,
  FiPackage,
  FiCalendar,
  FiClock,
  FiLayers,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { categoryService, resolveLocalizedMessage } from "../../../../services/categoryService";

export default function CategoryDetailsModal({
  category,
  isOpen,
  onClose,
  onEdit,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCategoryDetails = useCallback(async () => {
    if (!category?.id || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    try {
      const data = await categoryService.getCategoryById(
        category.id,
        token,
        language
      );
      if (data) {
        setDetails(data);
      } else {
        throw new Error(t("categoriesPage.detailsLoadError"));
      }
    } catch (err) {
      console.error("Error loading category details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          t("categoriesPage.detailsLoadError"),
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [category?.id, token, language]);

  useEffect(() => {
    if (isOpen) {
      loadCategoryDetails();
    }
  }, [isOpen, loadCategoryDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".category-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !category) return null;

  const currentCategory = details || category;
  const isActive =
    currentCategory.status === "active" || currentCategory.is_active === true;
  const initials = (currentCategory.name_en || currentCategory.name_ar || "CA")
    .slice(0, 2)
    .toUpperCase();

  const formatDate = (dateStr, includeTime = false) => {
    if (!dateStr) return "—";
    try {
      const date = new Date(dateStr);
      const options = {
        year: "numeric",
        month: "short",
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

  return createPortal(
    <div
      className="category-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="category-modal-content category-details-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="category-modal-header">
          <div>
            <h3>{t("categoriesPage.detailsTitle")}</h3>
            <span className="category-modal-subtitle">
              {t("categoriesPage.categoryId")}: #{currentCategory.id}
            </span>
          </div>
          <button
            type="button"
            className="category-modal-close-btn"
            onClick={onClose}
            aria-label={t("categoriesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="category-modal-body">
          {loading ? (
            <div className="admin-details-loading">
              <div className="admin-details-spinner" />
              <p>{t("categoriesPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="category-modal-error">
              <FiAlertTriangle size={42} className="category-error-icon" />
              <p className="category-error-text">{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadCategoryDetails}
              >
                {t("categoriesPage.retry")}
              </button>
            </div>
          ) : (
            <>
              {/* Top Identity Card */}
              <div className="category-details-hero">
                <div className="category-details-identity">
                  {currentCategory.image_url ? (
                    <img
                      src={currentCategory.image_url}
                      alt={currentCategory.name_en || currentCategory.name_ar}
                      className="category-details-img"
                    />
                  ) : (
                    <div className="category-details-img-placeholder">
                      {initials}
                    </div>
                  )}

                  <div className="category-details-titles">
                    <h4>
                      {isRTL
                        ? currentCategory.name_ar
                        : currentCategory.name_en || currentCategory.name_ar}
                    </h4>
                    <div className="category-details-badges">
                      <span
                        className={`status-badge ${
                          isActive ? "active" : "inactive"
                        }`}
                      >
                        {isActive
                          ? t("categoriesPage.active")
                          : t("categoriesPage.inactive")}
                      </span>
                      <span className="products-count-badge">
                        <FiPackage size={12} />
                        <span>
                          {currentCategory.products_count ?? 0}{" "}
                          {t("categoriesPage.productsLabel")}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {onEdit && (
                  <button
                    type="button"
                    className="category-edit-quick-btn"
                    onClick={() => {
                      onClose();
                      onEdit(currentCategory);
                    }}
                  >
                    <FiEdit2 size={14} />
                    <span>{t("categoriesPage.editCategory")}</span>
                  </button>
                )}
              </div>

              {/* Information Grid (Label above Value) */}
              <div className="category-details-grid">
                <div className="category-detail-item">
                  <span className="label">
                    <FiTag size={13} />
                    <span>{t("categoriesPage.nameAr")}</span>
                  </span>
                  <span className="value">{currentCategory.name_ar || "—"}</span>
                </div>

                <div className="category-detail-item">
                  <span className="label">
                    <FiTag size={13} />
                    <span>{t("categoriesPage.nameEn")}</span>
                  </span>
                  <span className="value ltr-cell">
                    {currentCategory.name_en || "—"}
                  </span>
                </div>

                <div className="category-detail-item">
                  <span className="label">
                    <FiLayers size={13} />
                    <span>{t("categoriesPage.sortOrder")}</span>
                  </span>
                  <span className="value">{currentCategory.sort_order ?? 0}</span>
                </div>

                <div className="category-detail-item">
                  <span className="label">
                    <FiPackage size={13} />
                    <span>{t("categoriesPage.productsCount")}</span>
                  </span>
                  <span className="value">
                    {currentCategory.products_count ?? 0}
                  </span>
                </div>

                <div className="category-detail-item">
                  <span className="label">{t("categoriesPage.status")}</span>
                  <span className="value">
                    <span
                      className={`status-badge ${
                        isActive ? "active" : "inactive"
                      }`}
                    >
                      {isActive
                        ? t("categoriesPage.active")
                        : t("categoriesPage.inactive")}
                    </span>
                  </span>
                </div>

                <div className="category-detail-item">
                  <span className="label">
                    <FiCalendar size={13} />
                    <span>{t("categoriesPage.createdAt")}</span>
                  </span>
                  <span className="value">
                    {formatDate(currentCategory.created_at, true)}
                  </span>
                </div>

                <div className="category-detail-item">
                  <span className="label">
                    <FiClock size={13} />
                    <span>{t("categoriesPage.updatedAt")}</span>
                  </span>
                  <span className="value">
                    {formatDate(currentCategory.updated_at, true)}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="category-description-box">
                <span className="label">{t("categoriesPage.description")}</span>
                <p className="value">
                  {currentCategory.description || t("categoriesPage.noDescription")}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="category-modal-footer">
          <button
            type="button"
            className="category-btn-secondary"
            onClick={onClose}
          >
            {t("categoriesPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
