import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiLayers,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
} from "../../../../services/pharmacistPurchaseService";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import BatchesTable from "./BatchesTable";
import BatchCardMobile from "./BatchCardMobile";
import BatchDetailsModal from "./BatchDetailsModal";
import "./Batches.css";

export default function PharmacistBatches() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [batches, setBatches] = useState([]);
  const [allBatchesCache, setAllBatchesCache] = useState(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 5,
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

  const [selectedBatch, setSelectedBatch] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const fetchBatches = useCallback(
    async (page = currentPage, showRefreshSpinner = false) => {
      if (!token) return;
      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError("");

      try {
        const res = await pharmacistBatchesService.getBatches(
          page,
          token,
          languageRef.current
        );
        const list = extractListFromResponse(res);
        const pag = extractPaginationFromResponse(res, page, list.length);

        setBatches(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching pharmacist batches:", err);
        setError(
          err.response?.data?.message ||
            (languageRef.current === "ar"
              ? "تعذر تحميل قائمة الدفعات."
              : "Failed to load batches list.")
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, currentPage]
  );

  useEffect(() => {
    fetchBatches(currentPage, false);
  }, [fetchBatches, currentPage]);

  const hasActiveFilter =
    searchQuery.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    let ignore = false;
    if (!hasActiveFilter || !token || allBatchesCache !== null) {
      return undefined;
    }

    setIsLoadingAll(true);
    pharmacistBatchesService
      .getAllBatches(token, languageRef.current)
      .then((all) => {
        if (!ignore) {
          setAllBatchesCache(Array.isArray(all) ? all : []);
        }
      })
      .catch((err) => {
        console.error("Error loading all batches for search:", err);
        if (!ignore) {
          setAllBatchesCache([]);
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
  }, [hasActiveFilter, token, allBatchesCache]);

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
    setAllBatchesCache(null);
    if (hasActiveFilter) {
      setSearchPage(1);
    }
    fetchBatches(currentPage, true);
  };

  const sourceList = useMemo(() => {
    if (hasActiveFilter && Array.isArray(allBatchesCache)) {
      return allBatchesCache;
    }
    return batches;
  }, [hasActiveFilter, allBatchesCache, batches]);

  const filteredBatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceList.filter((item) => {
      const normalizedStatus = String(item.status || "").toLowerCase();
      if (statusFilter !== "all" && normalizedStatus !== statusFilter) {
        return false;
      }

      if (!query) return true;
      const fields = [
        item.batch_number,
        item.product?.name_ar,
        item.product?.name_en,
        item.product?.name,
        item.product?.barcode,
        item.product?.sku,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return fields.some((field) => field.includes(query));
    });
  }, [sourceList, searchQuery, statusFilter]);

  const perPage = pagination.per_page || 5;
  const searchTotalPages = Math.max(
    1,
    Math.ceil(filteredBatches.length / perPage)
  );
  const safeSearchPage = Math.min(searchPage, searchTotalPages);

  const displayedBatches = useMemo(() => {
    if (!hasActiveFilter) return filteredBatches;
    const start = (safeSearchPage - 1) * perPage;
    return filteredBatches.slice(start, start + perPage);
  }, [hasActiveFilter, filteredBatches, safeSearchPage, perPage]);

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
      className="batches-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="pharmacist-batches-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("pharmacistBatchesPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("pharmacistBatchesPage.subtitle")}
          </p>
        </div>
      </div>

      <div className="batches-toolbar">
        <div className="batches-search-box">
          <FiSearch className="search-icon" size={17} />
          <input
            type="text"
            className="batches-search-input"
            placeholder={t("pharmacistBatchesPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("pharmacistBatchesPage.searchPlaceholder")}
          />
        </div>

        <div className="batches-filter-actions">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("pharmacistBatchesPage.filterByStatus")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">
              {t("pharmacistBatchesPage.allStatuses")}
            </option>
            <option value="active">{t("pharmacistBatchesPage.active")}</option>
            <option value="inactive">
              {t("pharmacistBatchesPage.inactive")}
            </option>
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("pharmacistBatchesPage.refresh")}
            aria-label={t("pharmacistBatchesPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("pharmacistBatchesPage.refresh")}</span>
          </button>
        </div>
      </div>

      {isLoading || isRefreshing || (hasActiveFilter && isLoadingAll) ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("pharmacistBatchesPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={44} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchBatches(currentPage, false)}
          >
            {t("pharmacistBatchesPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 ? (
        <div className="empty-state-card">
          <FiLayers size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistBatchesPage.emptyTitle")}</h3>
          <p>{t("pharmacistBatchesPage.emptySubtitle")}</p>
        </div>
      ) : displayedBatches.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistBatchesPage.noResultsTitle")}</h3>
          <p>{t("pharmacistBatchesPage.noResultsSubtitle")}</p>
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
            {t("pharmacistBatchesPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <BatchesTable
            batches={displayedBatches}
            onViewDetails={(b) => {
              setSelectedBatch(b);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          <BatchCardMobile
            batches={displayedBatches}
            onViewDetails={(b) => {
              setSelectedBatch(b);
              setIsDetailsOpen(true);
            }}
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
                  <span>{t("pharmacistBatchesPage.prevPage")}</span>
                </button>

                <span className="pagination-info">
                  {t("pharmacistBatchesPage.paginationInfo")
                    .replace("{current}", safeSearchPage)
                    .replace("{last}", searchTotalPages)
                    .replace("{total}", filteredBatches.length)}
                </span>

                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => handlePageChange(safeSearchPage + 1)}
                  disabled={safeSearchPage >= searchTotalPages}
                >
                  <span>{t("pharmacistBatchesPage.nextPage")}</span>
                  {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                </button>
              </div>
            ) : (
              <div className="pagination-row">
                <span className="pagination-info">
                  {t("pharmacistBatchesPage.searchResultsInfo")
                    .replace("{count}", filteredBatches.length)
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
                <span>{t("pharmacistBatchesPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("pharmacistBatchesPage.paginationInfo")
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
                <span>{t("pharmacistBatchesPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          ) : (
            <div className="pagination-row">
              <span className="pagination-info">
                {t("pharmacistBatchesPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>
            </div>
          )}
        </>
      )}

      {isDetailsOpen && selectedBatch && (
        <BatchDetailsModal
          key={selectedBatch.id}
          batch={selectedBatch}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedBatch(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
