import { useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown } from "react-icons/fi";
import useTranslation from "../../../hooks/useTranslation";
import { usePublicCategories } from "../../../context/PublicCategoriesContext";
import "./Category.css";

const INITIAL_VISIBLE_COUNT = 4;

export default function Category() {
  const { t, language } = useTranslation();
  const { categories, loading, error, refetchCategories, getCategoryName } =
    usePublicCategories();
  const [isExpanded, setIsExpanded] = useState(false);
  const isRTL = language === "ar";

  const hasMoreCategories = categories.length > INITIAL_VISIBLE_COUNT;
  const visibleCategories =
    isExpanded || !hasMoreCategories
      ? categories
      : categories.slice(0, INITIAL_VISIBLE_COUNT);

  const toggleLabel = isExpanded
    ? t("categories.viewLess")
    : t("categories.viewAll");

  return (
    <section
      className="category-section"
      dir={isRTL ? "rtl" : "ltr"}
      aria-label={t("categories.title")}
    >
      <div className="category-container">
        {/* Header Row: Title, Subtitle, and Conditional View All / View Less Toggle */}
        <div className="category-header">
          <div className="category-titles">
            <h2 className="category-title">{t("categories.title")}</h2>
            <p className="category-subtitle">{t("categories.subtitle")}</p>
          </div>

          {!loading && !error && hasMoreCategories && (
            <button
              type="button"
              className="category-view-all"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-expanded={isExpanded}
              aria-controls="home-categories-grid"
            >
              <span>{toggleLabel}</span>
              <FiChevronDown
                size={18}
                aria-hidden="true"
                className={`category-view-all-chevron${isExpanded ? " is-expanded" : ""}`}
              />
            </button>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div
            className="category-grid"
            aria-busy="true"
            aria-label={t("categories.loading")}
          >
            {Array.from({ length: INITIAL_VISIBLE_COUNT }).map((_, index) => (
              <div key={index} className="category-card category-card-skeleton">
                <div className="category-skeleton-bar" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="category-state-card category-error-state" role="alert">
            <h3 className="category-state-title">{t("categories.errorTitle")}</h3>
            <p className="category-state-desc">{t("categories.errorDesc")}</p>
            <button
              type="button"
              className="category-retry-btn"
              onClick={() => refetchCategories({ force: true })}
            >
              {t("categories.retry")}
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && categories.length === 0 && (
          <div className="category-state-card category-empty-state">
            <p className="category-state-desc">{t("categories.empty")}</p>
          </div>
        )}

        {/* Grid Layout of Active Categories (Names Only, Backend Order Preserved) */}
        {!loading && !error && categories.length > 0 && (
          <div id="home-categories-grid" className="category-grid">
            {visibleCategories.map((category, index) => {
              const displayName = getCategoryName(category);
              const slugOrId = category.slug || category.id;
              const isExtraCard = index >= INITIAL_VISIBLE_COUNT;
              return (
                <Link
                  key={category.id}
                  to={`/categories/${encodeURIComponent(slugOrId)}`}
                  className={`category-card${isExtraCard ? " category-card-reveal" : ""}`}
                  style={
                    isExtraCard
                      ? {
                          animationDelay: `${Math.min(
                            (index - INITIAL_VISIBLE_COUNT) * 45,
                            270
                          )}ms`,
                        }
                      : undefined
                  }
                  title={displayName}
                  aria-label={displayName}
                >
                  <h3 className="category-name">{displayName}</h3>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
