import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistProductService } from "../../../../services/pharmacistProductService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import CategoriesTable from "./CategoriesTable";
import CategoryCardMobile from "./CategoryCardMobile";
import CategoryDetailsModal from "./CategoryDetailsModal";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiFolder,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import "./Categories.css";

const DEFAULT_PER_PAGE = 5;

export default function PharmacistCategories() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const allCategoriesLoadedRef = useRef(false);
  const [serverPagination, setServerPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const requestSeqRef = useRef(0);

  const trimmedSearch = searchQuery.toLowerCase().trim();
  const hasFilter = trimmedSearch.length > 0 || statusFilter !== "all";

  const fetchCategories = useCallback(
    async (isManualRefresh = false, forceReload = false) => {
      if (!token) {
        setCategories([]);
        setAllCategories([]);
        allCategoriesLoadedRef.current = false;
        setServerPagination(null);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (
        hasFilter &&
        allCategoriesLoadedRef.current &&
        !isManualRefresh &&
        !forceReload
      ) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const seq = ++requestSeqRef.current;

      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        if (hasFilter) {
          const firstRes = await pharmacistProductService.getPharmacistCategories(
            token,
            language,
            1
          );
          if (seq !== requestSeqRef.current) return;

          const firstList = firstRes?.categories || [];
          const firstPag = firstRes?.pagination || null;
          const lastPage = Math.max(1, Number(firstPag?.last_page) || 1);

          let combined = [...firstList];
          if (lastPage > 1) {
            const promises = [];
            for (let p = 2; p <= lastPage; p += 1) {
              promises.push(
                pharmacistProductService.getPharmacistCategories(
                  token,
                  language,
                  p
                )
              );
            }
            const rest = await Promise.all(promises);
            if (seq !== requestSeqRef.current) return;

            rest.forEach((r) => {
              if (Array.isArray(r?.categories)) {
                combined = combined.concat(r.categories);
              }
            });
          }

          setAllCategories(combined);
          allCategoriesLoadedRef.current = true;
          if (firstPag) {
            setServerPagination(firstPag);
          }
          setError(null);
        } else {
          const res = await pharmacistProductService.getPharmacistCategories(
            token,
            language,
            currentPage
          );
          if (seq !== requestSeqRef.current) return;

          const list = res?.categories || [];
          const pag = res?.pagination || null;
          setCategories(list);
          setServerPagination(pag);
          setError(null);

          if (!pag || Number(pag.last_page) <= 1) {
            setAllCategories(list);
            allCategoriesLoadedRef.current = true;
          } else if (isManualRefresh) {
            allCategoriesLoadedRef.current = false;
          }
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        console.error("Error loading pharmacist categories:", err);
        setError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "تعذر تحميل قائمة الفئات."
              : "Failed to load categories.",
            language
          )
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [token, language, currentPage, hasFilter]
  );

  useEffect(() => {
    // Only re-fetch on page change when server pagination is actually active and unfiltered
    if (!hasFilter && !serverPagination && allCategoriesLoadedRef.current) {
      return;
    }
    fetchCategories(false, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchCategories]);

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    allCategoriesLoadedRef.current = false;
    fetchCategories(true, true);
  };

  const sourceCategories =
    hasFilter && allCategoriesLoadedRef.current ? allCategories : categories;

  const filteredCategories = useMemo(() => {
    return sourceCategories.filter((cat) => {
      const isActive = cat.status === "active" || cat.is_active === true;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;

      if (!trimmedSearch) return true;
      const nameAr = String(cat.name_ar || "").toLowerCase();
      const nameEn = String(cat.name_en || "").toLowerCase();
      const name = String(cat.name || "").toLowerCase();
      const slug = String(cat.slug || "").toLowerCase();
      return (
        nameAr.includes(trimmedSearch) ||
        nameEn.includes(trimmedSearch) ||
        name.includes(trimmedSearch) ||
        slug.includes(trimmedSearch)
      );
    });
  }, [sourceCategories, statusFilter, trimmedSearch]);

  // Use backend pagination if provided and unfiltered; otherwise paginate loaded list (5 per page)
  const effectivePagination = useMemo(() => {
    if (serverPagination && !hasFilter) {
      return {
        current_page: Number(serverPagination.current_page) || currentPage,
        last_page: Math.max(1, Number(serverPagination.last_page) || 1),
        per_page: Number(serverPagination.per_page) || DEFAULT_PER_PAGE,
        total: Number(serverPagination.total) || filteredCategories.length,
      };
    }

    const total = filteredCategories.length;
    const perPage = serverPagination?.per_page || DEFAULT_PER_PAGE;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(Math.max(1, currentPage), lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [serverPagination, hasFilter, currentPage, filteredCategories.length]);

  const displayedCategories = useMemo(() => {
    if (serverPagination && !hasFilter) {
      return filteredCategories;
    }
    const start =
      (effectivePagination.current_page - 1) * effectivePagination.per_page;
    return filteredCategories.slice(start, start + effectivePagination.per_page);
  }, [serverPagination, hasFilter, filteredCategories, effectivePagination]);

  const handlePageChange = (newPage) => {
    if (
      newPage < 1 ||
      newPage > effectivePagination.last_page ||
      newPage === effectivePagination.current_page ||
      isLoading ||
      isRefreshing
    ) {
      return;
    }
    setCurrentPage(newPage);
  };

  return (
    <div
      className="categories-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Header Row (matching Admin Categories) */}
      <div className="categories-header-row">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.categories")}</h1>
          <p className="dashboard-page-subtitle">
            {t("dashboard.categoriesSubtitle")}
          </p>
        </div>
      </div>

      {/* Controls Row: Search, Status Filter & Refresh */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("categoriesPage.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t("categoriesPage.searchPlaceholder")}
          />
        </div>

        <div className="categories-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t("categoriesPage.filterByStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("categoriesPage.filterAll")}</option>
            <option value="active">{t("categoriesPage.active")}</option>
            <option value="inactive">{t("categoriesPage.inactive")}</option>
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("categoriesPage.refresh")}
            aria-label={t("categoriesPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("categoriesPage.refresh")}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("categoriesPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchCategories(false, true)}
          >
            {t("categoriesPage.retry")}
          </button>
        </div>
      ) : sourceCategories.length === 0 ? (
        <div className="empty-state-card">
          <FiFolder size={44} className="empty-icon-svg" />
          <h3>{t("categoriesPage.emptyTitle")}</h3>
          <p>{t("categoriesPage.emptySubtitle")}</p>
        </div>
      ) : displayedCategories.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("categoriesPage.noResultsTitle")}</h3>
          <p>{t("categoriesPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setCurrentPage(1);
            }}
          >
            {t("categoriesPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <CategoriesTable
            categories={displayedCategories}
            onViewDetails={(cat) => {
              setSelectedCategory(cat);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          {/* Mobile Cards */}
          <div className="categories-mobile-list">
            {displayedCategories.map((cat) => (
              <CategoryCardMobile
                key={cat.id}
                category={cat}
                onViewDetails={(c) => {
                  setSelectedCategory(c);
                  setIsDetailsOpen(true);
                }}
                language={language}
              />
            ))}
          </div>

          {/* Pagination (matching Admin Categories) */}
          {effectivePagination.last_page > 1 && (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                disabled={effectivePagination.current_page <= 1}
                onClick={() =>
                  handlePageChange(effectivePagination.current_page - 1)
                }
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{t("categoriesPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("categoriesPage.paginationInfo")
                  .replace("{current}", effectivePagination.current_page)
                  .replace("{last}", effectivePagination.last_page)
                  .replace("{total}", effectivePagination.total)}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={
                  effectivePagination.current_page >=
                  effectivePagination.last_page
                }
                onClick={() =>
                  handlePageChange(effectivePagination.current_page + 1)
                }
              >
                <span>{t("categoriesPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Category Details Modal */}
      {isDetailsOpen && selectedCategory && (
        <CategoryDetailsModal
          category={selectedCategory}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedCategory(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
