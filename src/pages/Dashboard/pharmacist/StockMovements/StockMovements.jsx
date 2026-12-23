import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiRepeat,
  FiSearch,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
} from "../../../../services/pharmacistPurchaseService";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import { getMovementTypeMeta } from "../../admin/Batches/batchHelpers";
import StockMovementsTable from "./StockMovementsTable";
import StockMovementCardMobile from "./StockMovementCardMobile";
import StockMovementDetailsModal from "./StockMovementDetailsModal";
import "./StockMovements.css";

export default function PharmacistStockMovements() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [movements, setMovements] = useState([]);
  const [allMovementsCache, setAllMovementsCache] = useState(null);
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
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchPage, setSearchPage] = useState(1);

  const [selectedMovement, setSelectedMovement] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const fetchMovements = useCallback(
    async (page = currentPage, showRefreshSpinner = false) => {
      if (!token) return;
      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError("");

      try {
        const res = await pharmacistBatchesService.getStockMovements(
          page,
          token,
          languageRef.current
        );
        const list = extractListFromResponse(res);
        const pag = extractPaginationFromResponse(res, page, list.length);

        setMovements(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching pharmacist stock movements:", err);
        setError(
          err.response?.data?.message ||
            (languageRef.current === "ar"
              ? "تعذر تحميل سجل حركات المخزون."
              : "Failed to load stock movements.")
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, currentPage]
  );

  useEffect(() => {
    fetchMovements(currentPage, false);
  }, [fetchMovements, currentPage]);

  const hasActiveFilter = searchQuery.trim() !== "" || typeFilter !== "all";

  useEffect(() => {
    let ignore = false;
    if (!hasActiveFilter || !token || allMovementsCache !== null) {
      return undefined;
    }

    setIsLoadingAll(true);
    pharmacistBatchesService
      .getAllStockMovements(token, languageRef.current)
      .then((all) => {
        if (!ignore) {
          setAllMovementsCache(Array.isArray(all) ? all : []);
        }
      })
      .catch((err) => {
        console.error("Error loading all stock movements for filter:", err);
        if (!ignore) {
          setAllMovementsCache([]);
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
  }, [hasActiveFilter, token, allMovementsCache]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleTypeFilterChange = (e) => {
    setTypeFilter(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    setAllMovementsCache(null);
    if (hasActiveFilter) {
      setSearchPage(1);
    }
    fetchMovements(currentPage, true);
  };

  const sourceList = useMemo(() => {
    if (hasActiveFilter && Array.isArray(allMovementsCache)) {
      return allMovementsCache;
    }
    return movements;
  }, [hasActiveFilter, allMovementsCache, movements]);

  const availableTypes = useMemo(() => {
    const base = new Set(["purchase", "sale", "return"]);
    sourceList.forEach((m) => {
      if (m.movement_type) {
        base.add(String(m.movement_type).toLowerCase());
      }
    });
    return Array.from(base);
  }, [sourceList]);

  const filteredMovements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceList.filter((item) => {
      const mType = String(item.movement_type || "").toLowerCase();
      if (typeFilter !== "all" && mType !== typeFilter) return false;

      if (!query) return true;
      const product = item.product || item.batch?.product;
      const fields = [
        product?.name_ar,
        product?.name_en,
        product?.name,
        product?.barcode,
        item.batch_number,
        item.batch?.batch_number,
        item.reference_type,
        item.notes,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return fields.some((field) => field.includes(query));
    });
  }, [sourceList, searchQuery, typeFilter]);

  const perPage = pagination.per_page || 5;
  const searchTotalPages = Math.max(
    1,
    Math.ceil(filteredMovements.length / perPage)
  );
  const safeSearchPage = Math.min(searchPage, searchTotalPages);

  const displayedMovements = useMemo(() => {
    if (!hasActiveFilter) return filteredMovements;
    const start = (safeSearchPage - 1) * perPage;
    return filteredMovements.slice(start, start + perPage);
  }, [hasActiveFilter, filteredMovements, safeSearchPage, perPage]);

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
      <div className="batches-header">
        <div className="batches-header-title-area">
          <h1 className="dashboard-page-title">
            {t("pharmacistStockMovementsPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("pharmacistStockMovementsPage.subtitle")}
          </p>
        </div>
      </div>

      <div className="batches-toolbar">
        <div className="batches-search-box">
          <FiSearch className="search-icon" size={17} />
          <input
            type="text"
            className="batches-search-input"
            placeholder={t("pharmacistStockMovementsPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("pharmacistStockMovementsPage.searchPlaceholder")}
          />
        </div>

        <div className="batches-filter-actions">
          <select
            className="status-filter-select"
            value={typeFilter}
            onChange={handleTypeFilterChange}
            aria-label={t("pharmacistStockMovementsPage.filterByType")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">
              {t("pharmacistStockMovementsPage.allTypes")}
            </option>
            {availableTypes.map((typeKey) => (
              <option key={typeKey} value={typeKey}>
                {getMovementTypeMeta(typeKey, t).label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("pharmacistStockMovementsPage.refresh")}
            aria-label={t("pharmacistStockMovementsPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("pharmacistStockMovementsPage.refresh")}</span>
          </button>
        </div>
      </div>

      {isLoading || isRefreshing || (hasActiveFilter && isLoadingAll) ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("pharmacistStockMovementsPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={44} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchMovements(currentPage, false)}
          >
            {t("pharmacistStockMovementsPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 ? (
        <div className="empty-state-card">
          <FiRepeat size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistStockMovementsPage.emptyTitle")}</h3>
          <p>{t("pharmacistStockMovementsPage.emptySubtitle")}</p>
        </div>
      ) : displayedMovements.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistStockMovementsPage.noResultsTitle")}</h3>
          <p>{t("pharmacistStockMovementsPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setTypeFilter("all");
              setSearchPage(1);
              setCurrentPage(1);
            }}
          >
            {t("pharmacistStockMovementsPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <StockMovementsTable
            movements={displayedMovements}
            onViewDetails={(mov) => {
              setSelectedMovement(mov);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          <StockMovementCardMobile
            movements={displayedMovements}
            onViewDetails={(mov) => {
              setSelectedMovement(mov);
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
                  <span>{t("pharmacistStockMovementsPage.prevPage")}</span>
                </button>

                <span className="pagination-info">
                  {t("pharmacistStockMovementsPage.paginationInfo")
                    .replace("{current}", safeSearchPage)
                    .replace("{last}", searchTotalPages)
                    .replace("{total}", filteredMovements.length)}
                </span>

                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => handlePageChange(safeSearchPage + 1)}
                  disabled={safeSearchPage >= searchTotalPages}
                >
                  <span>{t("pharmacistStockMovementsPage.nextPage")}</span>
                  {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                </button>
              </div>
            ) : (
              <div className="pagination-row">
                <span className="pagination-info">
                  {t("pharmacistStockMovementsPage.searchResultsInfo")
                    .replace("{count}", filteredMovements.length)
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
                <span>{t("pharmacistStockMovementsPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("pharmacistStockMovementsPage.paginationInfo")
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
                <span>{t("pharmacistStockMovementsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          ) : (
            <div className="pagination-row">
              <span className="pagination-info">
                {t("pharmacistStockMovementsPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>
            </div>
          )}
        </>
      )}

      {isDetailsOpen && selectedMovement && (
        <StockMovementDetailsModal
          key={selectedMovement.id}
          movement={selectedMovement}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedMovement(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
