import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { categoryService, resolveLocalizedMessage } from "../../../../services/categoryService";
import CategoriesTable from "./CategoriesTable";
import CategoryCardMobile from "./CategoryCardMobile";
import AddCategoryModal from "./AddCategoryModal";
import CategoryDetailsModal from "./CategoryDetailsModal";
import {
  FiActivity,
  FiAlertCircle,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiRefreshCw,
  FiCheckCircle,
  FiFolder,
} from "react-icons/fi";
import "./Categories.css";

export default function Categories() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const allCategoriesLoadedRef = useRef(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 5,
  });

  // UI States
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active" | "inactive"

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [categoryToEdit, setCategoryToEdit] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [togglingIds, setTogglingIds] = useState({});

  // Refs & Toast
  const addCategoryBtnRef = useRef(null);
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimeoutRef.current);
  }, []);

  const trimmedSearch = searchQuery.toLowerCase().trim();
  const hasSearchOrFilter = trimmedSearch.length > 0 || statusFilter !== "all";

  // Fetch categories (single page when unfiltered; all pages cached when search/filter is active)
  const fetchCategories = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setCategories([]);
        setAllCategories([]);
        allCategoriesLoadedRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
        setError(t("categoriesPage.loginRequired"));
        return;
      }

      if (
        hasSearchOrFilter &&
        allCategoriesLoadedRef.current &&
        !isRefresh &&
        !forceReload
      ) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setError(null);
      }

      try {
        if (hasSearchOrFilter) {
          const firstRes = await categoryService.getCategories(1, token, language);
          const firstList = firstRes.categories || [];
          const firstPag = firstRes.pagination;
          const lastPage = firstPag?.last_page || 1;

          let combined = [...firstList];
          if (lastPage > 1) {
            const promises = [];
            for (let p = 2; p <= lastPage; p += 1) {
              promises.push(categoryService.getCategories(p, token, language));
            }
            const rest = await Promise.all(promises);
            rest.forEach((res) => {
              if (res?.categories) {
                combined = combined.concat(res.categories);
              }
            });
          }

          setAllCategories(combined);
          allCategoriesLoadedRef.current = true;
          if (firstPag) {
            setPagination((prev) => ({
              ...prev,
              per_page: firstPag.per_page || prev.per_page,
            }));
          }
          setError(null);
        } else {
          const responseData = await categoryService.getCategories(
            currentPage,
            token,
            language
          );
          const list = responseData.categories || [];
          setCategories(list);
          setError(null);

          if (responseData.pagination) {
            setPagination(responseData.pagination);
            if (responseData.pagination.last_page <= 1) {
              setAllCategories(list);
              allCategoriesLoadedRef.current = true;
            } else if (isRefresh) {
              allCategoriesLoadedRef.current = false;
            }
          }
        }
      } catch (err) {
        console.error("Error loading categories:", err);
        let errMsg = t("categoriesPage.loadError");
        if (err.response) {
          if (err.response.status === 401) {
            errMsg = t("categoriesPage.sessionExpired");
          } else if (err.response.status === 403) {
            errMsg = t("categoriesPage.accessForbidden");
          } else {
            errMsg = resolveLocalizedMessage(
              err.response.data?.message,
              errMsg,
              language
            );
          }
        } else if (err.request) {
          errMsg = t("categoriesPage.networkError");
        }
        if (isRefresh) {
          showToast(errMsg, "error");
        } else {
          setError(errMsg);
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, currentPage, hasSearchOrFilter, language]
  );

  useEffect(() => {
    fetchCategories(false);
  }, [fetchCategories]);

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    allCategoriesLoadedRef.current = false;
    fetchCategories(true, true);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleOpenDetails = (category) => {
    setSelectedCategory(category);
    setIsDetailsOpen(true);
  };

  const handleOpenCreate = () => {
    setCategoryToEdit(null);
    setModalMode("create");
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (category) => {
    setCategoryToEdit(category);
    setModalMode("edit");
    setIsAddModalOpen(true);
  };

  const handleModalSuccess = (response, mode) => {
    allCategoriesLoadedRef.current = false;
    fetchCategories(true, true);
    const fallback =
      mode === "edit"
        ? t("categoriesPage.updateSuccess")
        : t("categoriesPage.createSuccess");
    showToast(
      resolveLocalizedMessage(response?.message, fallback, language),
      "success"
    );
  };

  // Toggle category status (ON / OFF) via POST /admin/categories/{category_id}
  const handleToggleStatus = async (category) => {
    if (!category?.id || togglingIds[category.id] || !token) return;

    const wasActive = category.status === "active" || category.is_active === true;
    const nextStatus = wasActive ? "inactive" : "active";
    const nextIsActive = !wasActive;

    // Optimistic UI update
    const applyPatch = (list, patched) =>
      list.map((item) => (item.id === category.id ? { ...item, ...patched } : item));

    setTogglingIds((prev) => ({ ...prev, [category.id]: true }));
    setCategories((prev) =>
      applyPatch(prev, { status: nextStatus, is_active: nextIsActive })
    );
    setAllCategories((prev) =>
      applyPatch(prev, { status: nextStatus, is_active: nextIsActive })
    );

    try {
      const formData = new FormData();
      formData.append("name_ar", category.name_ar || "");
      formData.append("name_en", category.name_en || "");
      formData.append("description", category.description || "");
      formData.append("sort_order", String(category.sort_order ?? 0));
      formData.append("status", nextStatus);

      const response = await categoryService.updateCategory(
        category.id,
        formData,
        token,
        language
      );

      if (response && response.success === false) {
        throw new Error(
          resolveLocalizedMessage(
            response.message,
            t("categoriesPage.statusToggleError"),
            language
          )
        );
      }

      const updatedRaw = response?.data?.data || response?.data;
      if (updatedRaw && typeof updatedRaw === "object" && updatedRaw.id) {
        const synced = {
          status:
            updatedRaw.status ||
            (updatedRaw.is_active ? "active" : "inactive"),
          is_active:
            updatedRaw.is_active ?? updatedRaw.status === "active",
        };
        setCategories((prev) => applyPatch(prev, synced));
        setAllCategories((prev) => applyPatch(prev, synced));
      }

      showToast(
        resolveLocalizedMessage(
          response?.message,
          t("categoriesPage.statusToggleSuccess"),
          language
        ),
        "success"
      );
    } catch (err) {
      console.error("Error toggling category status:", err);
      // Rollback on failure
      const prevStatus = wasActive ? "active" : "inactive";
      setCategories((prev) =>
        applyPatch(prev, { status: prevStatus, is_active: wasActive })
      );
      setAllCategories((prev) =>
        applyPatch(prev, { status: prevStatus, is_active: wasActive })
      );
      showToast(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          t("categoriesPage.statusToggleError"),
          language
        ),
        "error"
      );
    } finally {
      setTogglingIds((prev) => {
        const next = { ...prev };
        delete next[category.id];
        return next;
      });
    }
  };

  // Source list & filtering
  const sourceCategories =
    hasSearchOrFilter && allCategoriesLoadedRef.current
      ? allCategories
      : categories;

  const filteredCategories = useMemo(() => {
    return sourceCategories.filter((cat) => {
      const isActive = cat.status === "active" || cat.is_active === true;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;

      if (!trimmedSearch) return true;
      return (
        (cat.name_ar || "").toLowerCase().includes(trimmedSearch) ||
        (cat.name_en || "").toLowerCase().includes(trimmedSearch) ||
        (cat.description || "").toLowerCase().includes(trimmedSearch)
      );
    });
  }, [sourceCategories, statusFilter, trimmedSearch]);

  const perPage = pagination.per_page || 5;
  const effectivePagination = useMemo(() => {
    if (!hasSearchOrFilter) return pagination;
    const total = filteredCategories.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(currentPage, lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      total,
      per_page: perPage,
    };
  }, [hasSearchOrFilter, pagination, filteredCategories.length, perPage, currentPage]);

  const displayedCategories = useMemo(() => {
    if (!hasSearchOrFilter) return filteredCategories;
    const startIdx = (effectivePagination.current_page - 1) * perPage;
    return filteredCategories.slice(startIdx, startIdx + perPage);
  }, [
    hasSearchOrFilter,
    filteredCategories,
    effectivePagination.current_page,
    perPage,
  ]);

  const handlePageChange = (newPage) => {
    if (
      newPage < 1 ||
      newPage > effectivePagination.last_page ||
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
      {/* Global Toast Notification */}
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" />
            ) : (
              <FiAlertCircle className="toast-icon" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header Row */}
      <div className="categories-header-row">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.categories")}</h1>
          <p className="dashboard-page-subtitle">
            {t("dashboard.categoriesSubtitle")}
          </p>
        </div>

        <button
          ref={addCategoryBtnRef}
          type="button"
          className="add-category-primary-btn"
          onClick={handleOpenCreate}
        >
          <FiPlus size={18} />
          <span>{t("categoriesPage.addCategory")}</span>
        </button>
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
            onChange={handleSearchChange}
            aria-label={t("categoriesPage.searchPlaceholder")}
          />
        </div>

        <div className="categories-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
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
            onViewDetails={handleOpenDetails}
            onEdit={handleOpenEdit}
            onToggleStatus={handleToggleStatus}
            togglingIds={togglingIds}
            language={language}
          />

          {/* Mobile Cards */}
          <div className="categories-mobile-list">
            {displayedCategories.map((cat) => (
              <CategoryCardMobile
                key={cat.id}
                category={cat}
                onViewDetails={handleOpenDetails}
                onEdit={handleOpenEdit}
                onToggleStatus={handleToggleStatus}
                isToggling={Boolean(togglingIds[cat.id])}
                language={language}
              />
            ))}
          </div>

          {/* Pagination */}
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

      {/* Add / Edit Category Modal */}
      <AddCategoryModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={handleModalSuccess}
        triggerRef={addCategoryBtnRef}
        token={token}
        language={language}
        mode={modalMode}
        category={categoryToEdit}
      />

      {/* Category Details Modal */}
      {isDetailsOpen && selectedCategory && (
        <CategoryDetailsModal
          category={selectedCategory}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedCategory(null);
          }}
          onEdit={handleOpenEdit}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
