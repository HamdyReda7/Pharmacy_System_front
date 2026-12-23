import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiSearch,
  FiTruck,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
  pharmacistPurchaseService,
} from "../../../../services/pharmacistPurchaseService";
import SuppliersTable from "./SuppliersTable";
import SupplierCardMobile from "./SupplierCardMobile";
import SupplierDetailsModal from "./SupplierDetailsModal";
import "./Suppliers.css";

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

export default function PharmacistSuppliers() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [suppliers, setSuppliers] = useState([]);
  const [allSuppliersCache, setAllSuppliersCache] = useState(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchPage, setSearchPage] = useState(1);

  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const fetchSuppliers = useCallback(
    async (page = currentPage, showRefreshSpinner = false) => {
      if (!token) return;
      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError("");

      try {
        const res = await pharmacistPurchaseService.getSuppliers(
          page,
          token,
          language
        );
        const list = extractListFromResponse(res);
        const pag = extractPaginationFromResponse(res, page, list.length);

        setSuppliers(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching pharmacist suppliers:", err);
        setError(
          err.response?.data?.message ||
            (language === "ar"
              ? "تعذر تحميل قائمة الموردين."
              : "Failed to load suppliers list.")
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, language, currentPage]
  );

  useEffect(() => {
    fetchSuppliers(currentPage, false);
  }, [fetchSuppliers, currentPage]);

  const hasActiveFilter =
    searchQuery.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    let ignore = false;
    if (!hasActiveFilter || !token || allSuppliersCache !== null) {
      return undefined;
    }

    setIsLoadingAll(true);
    pharmacistPurchaseService
      .getAllSuppliers(token, language)
      .then((all) => {
        if (!ignore) {
          setAllSuppliersCache(Array.isArray(all) ? all : []);
        }
      })
      .catch((err) => {
        console.error("Error loading all suppliers for search:", err);
        if (!ignore) {
          setAllSuppliersCache([]);
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsLoadingAll(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [hasActiveFilter, token, language, allSuppliersCache]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    setAllSuppliersCache(null);
    if (hasActiveFilter) {
      setSearchPage(1);
    }
    fetchSuppliers(currentPage, true);
  };

  const handleOpenDetails = useCallback((sup) => {
    setSelectedSupplier(sup);
    setIsDetailsOpen(true);
  }, []);

  const handleCloseDetails = useCallback(() => {
    setIsDetailsOpen(false);
    setSelectedSupplier(null);
  }, []);

  const handleReloadSupplier = useCallback(
    async (supplierId) => {
      if (!token) return null;
      const res = await pharmacistPurchaseService.getSuppliers(
        currentPage,
        token,
        language
      );
      const list = extractListFromResponse(res);
      const pag = extractPaginationFromResponse(res, currentPage, list.length);
      setSuppliers(list);
      setPagination(pag);

      let match = list.find((item) => item.id === supplierId) || null;
      if (!match) {
        const all = await pharmacistPurchaseService.getAllSuppliers(
          token,
          language
        );
        setAllSuppliersCache(Array.isArray(all) ? all : []);
        match = (all || []).find((item) => item.id === supplierId) || null;
      } else {
        setAllSuppliersCache(null);
      }

      return match;
    },
    [token, currentPage, language]
  );

  const sourceList = useMemo(() => {
    if (hasActiveFilter && Array.isArray(allSuppliersCache)) {
      return allSuppliersCache;
    }
    return suppliers;
  }, [hasActiveFilter, allSuppliersCache, suppliers]);

  // Search strictly by supplier name and phone (never by address)
  const filteredSuppliers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceList.filter((item) => {
      if (statusFilter === "active" && !isSupplierActive(item)) return false;
      if (statusFilter === "inactive" && isSupplierActive(item)) return false;

      if (!query) return true;
      const fields = [item.name, item.phone]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return fields.some((field) => field.includes(query));
    });
  }, [sourceList, searchQuery, statusFilter]);

  const perPage = pagination.per_page || 15;
  const searchTotalPages = Math.max(
    1,
    Math.ceil(filteredSuppliers.length / perPage)
  );
  const safeSearchPage = Math.min(searchPage, searchTotalPages);

  const displayedSuppliers = useMemo(() => {
    if (!hasActiveFilter) return filteredSuppliers;
    const start = (safeSearchPage - 1) * perPage;
    return filteredSuppliers.slice(start, start + perPage);
  }, [hasActiveFilter, filteredSuppliers, safeSearchPage, perPage]);

  const handlePageChange = (newPage) => {
    if (hasActiveFilter) {
      if (
        newPage < 1 ||
        newPage > searchTotalPages ||
        newPage === safeSearchPage ||
        isLoadingAll ||
        isRefreshing
      ) {
        return;
      }
      setSearchPage(newPage);
      return;
    }

    if (
      newPage < 1 ||
      newPage > pagination.last_page ||
      newPage === pagination.current_page ||
      isLoading ||
      isRefreshing
    ) {
      return;
    }
    setCurrentPage(newPage);
  };

  return (
    <div
      className="suppliers-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="suppliers-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("pharmacistSuppliersPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("pharmacistSuppliersPage.subtitle")}
          </p>
        </div>
      </div>

      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("pharmacistSuppliersPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("pharmacistSuppliersPage.searchPlaceholder")}
          />
        </div>

        <div className="suppliers-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("pharmacistSuppliersPage.filterByStatus")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">
              {t("pharmacistSuppliersPage.filterAll")}
            </option>
            <option value="active">
              {t("pharmacistSuppliersPage.active")}
            </option>
            <option value="inactive">
              {t("pharmacistSuppliersPage.inactive")}
            </option>
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("pharmacistSuppliersPage.refresh")}
            aria-label={t("pharmacistSuppliersPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("pharmacistSuppliersPage.refresh")}</span>
          </button>
        </div>
      </div>

      {isLoading || isRefreshing || (hasActiveFilter && isLoadingAll) ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("pharmacistSuppliersPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={44} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchSuppliers(currentPage, false)}
          >
            {t("pharmacistSuppliersPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 ? (
        <div className="empty-state-card">
          <FiTruck size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistSuppliersPage.emptyTitle")}</h3>
          <p>{t("pharmacistSuppliersPage.emptySubtitle")}</p>
        </div>
      ) : displayedSuppliers.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>
            {searchQuery.trim() !== ""
              ? t("pharmacistSuppliersPage.noResultsTitle")
              : t("pharmacistSuppliersPage.noFilterResultsTitle")}
          </h3>
          <p>
            {searchQuery.trim() !== ""
              ? t("pharmacistSuppliersPage.noResultsSubtitle")
              : t("pharmacistSuppliersPage.noFilterResultsSubtitle")}
          </p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setSearchPage(1);
              setCurrentPage(1);
            }}
          >
            {t("pharmacistSuppliersPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <SuppliersTable
            suppliers={displayedSuppliers}
            onViewDetails={handleOpenDetails}
            language={language}
          />

          <SupplierCardMobile
            suppliers={displayedSuppliers}
            onViewDetails={handleOpenDetails}
            language={language}
          />

          {hasActiveFilter ? (
            searchTotalPages > 1 ? (
              <div className="pagination-row">
                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => handlePageChange(safeSearchPage - 1)}
                  disabled={safeSearchPage <= 1}
                >
                  {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                  <span>{t("pharmacistSuppliersPage.prevPage")}</span>
                </button>

                <span className="pagination-info">
                  {t("pharmacistSuppliersPage.paginationInfo")
                    .replace("{current}", safeSearchPage)
                    .replace("{last}", searchTotalPages)
                    .replace("{total}", filteredSuppliers.length)}
                </span>

                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => handlePageChange(safeSearchPage + 1)}
                  disabled={safeSearchPage >= searchTotalPages}
                >
                  <span>{t("pharmacistSuppliersPage.nextPage")}</span>
                  {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                </button>
              </div>
            ) : (
              <div className="pagination-row">
                <span className="pagination-info">
                  {t("pharmacistSuppliersPage.searchResultsInfo")
                    .replace("{count}", filteredSuppliers.length)
                    .replace("{total}", sourceList.length)}
                </span>
              </div>
            )
          ) : pagination.last_page > 1 ? (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                onClick={() => handlePageChange(pagination.current_page - 1)}
                disabled={pagination.current_page <= 1}
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{t("pharmacistSuppliersPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("pharmacistSuppliersPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>

              <button
                type="button"
                className="pagination-btn"
                onClick={() => handlePageChange(pagination.current_page + 1)}
                disabled={pagination.current_page >= pagination.last_page}
              >
                <span>{t("pharmacistSuppliersPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          ) : (
            <div className="pagination-row">
              <span className="pagination-info">
                {t("pharmacistSuppliersPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>
            </div>
          )}
        </>
      )}

      {isDetailsOpen && selectedSupplier && (
        <SupplierDetailsModal
          key={selectedSupplier.id}
          supplier={selectedSupplier}
          isOpen={isDetailsOpen}
          onClose={handleCloseDetails}
          onReloadSupplier={handleReloadSupplier}
          language={language}
        />
      )}
    </div>
  );
}
