import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiFileText,
  FiPlus,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
  pharmacistPurchaseService,
} from "../../../../services/pharmacistPurchaseService";
import PurchasesTable from "./PurchasesTable";
import PurchaseCardMobile from "./PurchaseCardMobile";
import PurchaseDetailsModal from "./PurchaseDetailsModal";
import CreatePurchaseModal from "./CreatePurchaseModal";
import "./Purchases.css";

export default function PharmacistPurchases() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [purchases, setPurchases] = useState([]);
  const [allPurchasesCache, setAllPurchasesCache] = useState(null);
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

  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchPurchases = useCallback(
    async (page = currentPage, showRefreshSpinner = false) => {
      if (!token) return;
      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError("");

      try {
        const res = await pharmacistPurchaseService.getPurchases(
          page,
          token,
          language
        );
        const list = extractListFromResponse(res);
        const pag = extractPaginationFromResponse(res, page, list.length);

        setPurchases(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching pharmacist purchases:", err);
        setError(
          err.response?.data?.message ||
            (language === "ar"
              ? "تعذر تحميل قائمة فواتير الشراء."
              : "Failed to load purchase invoices list.")
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, language, currentPage]
  );

  useEffect(() => {
    fetchPurchases(currentPage, false);
  }, [fetchPurchases, currentPage]);

  const hasActiveFilter =
    searchQuery.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    let ignore = false;
    if (!hasActiveFilter || !token || allPurchasesCache !== null) {
      return undefined;
    }

    setIsLoadingAll(true);
    pharmacistPurchaseService
      .getAllPurchases(token, language)
      .then((all) => {
        if (!ignore) {
          setAllPurchasesCache(Array.isArray(all) ? all : []);
        }
      })
      .catch((err) => {
        console.error("Error loading all purchases for search:", err);
        if (!ignore) {
          setAllPurchasesCache([]);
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
  }, [hasActiveFilter, token, language, allPurchasesCache]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setSearchPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setSearchPage(1);
  };

  const handleRefresh = () => {
    setAllPurchasesCache(null);
    if (hasActiveFilter) {
      setSearchPage(1);
    }
    fetchPurchases(currentPage, true);
  };

  const handlePageChange = (newPage) => {
    if (hasActiveFilter) {
      if (newPage < 1 || newPage > searchTotalPages || isLoadingAll || isRefreshing) {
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

  const handleCreateSuccess = () => {
    setIsCreateOpen(false);
    setAllPurchasesCache(null);
    showToast(t("pharmacistPurchasesPage.createSuccess"), "success");
    if (currentPage === 1) {
      fetchPurchases(1, true);
    } else {
      setCurrentPage(1);
    }
  };

  const sourceList = useMemo(() => {
    if (hasActiveFilter && Array.isArray(allPurchasesCache)) {
      return allPurchasesCache;
    }
    return purchases;
  }, [hasActiveFilter, allPurchasesCache, purchases]);

  const filteredPurchases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceList.filter((item) => {
      const status = String(item.status || "").toLowerCase();

      if (statusFilter !== "all" && status !== statusFilter) return false;

      if (!query) return true;
      const fields = [
        item.purchase_number,
        item.id ? `#${item.id}` : null,
        item.id ? String(item.id) : null,
        item.supplier?.name,
        item.supplier_invoice_number,
        item.notes,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return fields.some((field) => field.includes(query));
    });
  }, [sourceList, searchQuery, statusFilter]);

  const perPage = pagination.per_page || 5;
  const searchTotalPages = Math.max(
    1,
    Math.ceil(filteredPurchases.length / perPage)
  );
  const safeSearchPage = Math.min(searchPage, searchTotalPages);

  const displayedPurchases = useMemo(() => {
    if (!hasActiveFilter) return filteredPurchases;
    const start = (safeSearchPage - 1) * perPage;
    return filteredPurchases.slice(start, start + perPage);
  }, [hasActiveFilter, filteredPurchases, safeSearchPage, perPage]);

  return (
    <div
      className="purchases-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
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

      <div className="purchases-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("pharmacistPurchasesPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("pharmacistPurchasesPage.subtitle")}
          </p>
        </div>

        <button
          type="button"
          className="add-employee-primary-btn"
          onClick={() => setIsCreateOpen(true)}
        >
          <FiPlus size={18} />
          <span>{t("pharmacistPurchasesPage.createPurchase")}</span>
        </button>
      </div>

      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("pharmacistPurchasesPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("pharmacistPurchasesPage.searchPlaceholder")}
          />
        </div>

        <div className="purchases-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("pharmacistPurchasesPage.filterByStatus")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">
              {t("pharmacistPurchasesPage.filterAll")}
            </option>
            <option value="draft">
              {t("pharmacistPurchasesPage.statusDraft")}
            </option>
            <option value="confirmed">
              {t("pharmacistPurchasesPage.statusConfirmed")}
            </option>
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("pharmacistPurchasesPage.refresh")}
            aria-label={t("pharmacistPurchasesPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("pharmacistPurchasesPage.refresh")}</span>
          </button>
        </div>
      </div>

      {isLoading || isRefreshing || (hasActiveFilter && isLoadingAll) ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("pharmacistPurchasesPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="purchases-state-card">
          <FiAlertCircle size={44} className="purchases-state-icon error" />
          <p className="purchases-state-text error">{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchPurchases(currentPage, false)}
          >
            {t("pharmacistPurchasesPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 ? (
        <div className="purchases-state-card">
          <FiFileText size={44} className="purchases-state-icon empty" />
          <h3 className="purchases-state-title">
            {t("pharmacistPurchasesPage.emptyTitle")}
          </h3>
          <p className="purchases-state-text">
            {t("pharmacistPurchasesPage.emptySubtitle")}
          </p>
        </div>
      ) : filteredPurchases.length === 0 ? (
        <div className="purchases-state-card">
          <FiSearch size={44} className="purchases-state-icon empty" />
          <h3 className="purchases-state-title">
            {t("pharmacistPurchasesPage.noResultsTitle")}
          </h3>
          <p className="purchases-state-text">
            {t("pharmacistPurchasesPage.noResultsSubtitle")}
          </p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setSearchPage(1);
            }}
          >
            {t("pharmacistPurchasesPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <PurchasesTable
            purchases={displayedPurchases}
            onViewDetails={(purchase) => {
              setSelectedPurchase(purchase);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          <PurchaseCardMobile
            purchases={displayedPurchases}
            onViewDetails={(purchase) => {
              setSelectedPurchase(purchase);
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
                  <span>{t("pharmacistPurchasesPage.prevPage")}</span>
                </button>

                <span className="pagination-info">
                  {t("pharmacistPurchasesPage.paginationInfo")
                    .replace("{current}", safeSearchPage)
                    .replace("{last}", searchTotalPages)
                    .replace("{total}", filteredPurchases.length)}
                </span>

                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => handlePageChange(safeSearchPage + 1)}
                  disabled={safeSearchPage >= searchTotalPages}
                >
                  <span>{t("pharmacistPurchasesPage.nextPage")}</span>
                  {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                </button>
              </div>
            ) : (
              <div className="pagination-row">
                <span className="pagination-info">
                  {t("pharmacistPurchasesPage.searchResultsInfo")
                    .replace("{count}", filteredPurchases.length)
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
                <span>{t("pharmacistPurchasesPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("pharmacistPurchasesPage.paginationInfo")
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
                <span>{t("pharmacistPurchasesPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          ) : null}
        </>
      )}

      <PurchaseDetailsModal
        purchase={selectedPurchase}
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedPurchase(null);
        }}
        token={token}
        language={language}
      />

      <CreatePurchaseModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleCreateSuccess}
        token={token}
        language={language}
      />
    </div>
  );
}
