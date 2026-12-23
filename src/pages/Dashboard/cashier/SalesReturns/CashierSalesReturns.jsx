import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiInfo,
  FiPlus,
  FiRefreshCw,
  FiRotateCcw,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierSalesReturnService } from "../../../../services/cashierSalesReturnService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import SalesReturnsTable from "../../admin/SalesReturns/SalesReturnsTable";
import SalesReturnCardMobile from "../../admin/SalesReturns/SalesReturnCardMobile";
import { getSalesReturnStatusMeta } from "./cashierSalesReturnHelpers";
import CashierToast from "../components/CashierToast";
import CashierSalesReturnDetailsModal from "./CashierSalesReturnDetailsModal";
import CreateSalesReturnModal from "./CreateSalesReturnModal";
import "./CashierSalesReturns.css";

export default function CashierSalesReturns() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [returnsList, setReturnsList] = useState([]);
  const [allReturns, setAllReturns] = useState([]);
  const [allLoaded, setAllLoaded] = useState(false);
  const allLoadedRef = useRef(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedReturn, setSelectedReturn] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const requestSeqRef = useRef(0);

  const showToast = useCallback((message, type = "success") => {
    clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  const fetchSalesReturns = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setReturnsList([]);
        setAllReturns([]);
        setAllLoaded(false);
        allLoadedRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const seq = ++requestSeqRef.current;

      if (hasActiveFilters && allLoadedRef.current && !isRefresh && !forceReload) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        if (hasActiveFilters) {
          const res = await cashierSalesReturnService.getAllSalesReturns(
            token,
            languageRef.current
          );
          if (seq !== requestSeqRef.current) return;

          setAllReturns(Array.isArray(res.returns) ? res.returns : []);
          setAllLoaded(true);
          allLoadedRef.current = true;
          if (res.pagination) {
            setPagination((prev) => ({
              ...prev,
              per_page: Math.max(
                1,
                Number(res.pagination.per_page) || prev.per_page || 10
              ),
            }));
          }
        } else {
          if (isRefresh || forceReload) {
            setAllLoaded(false);
            allLoadedRef.current = false;
          }
          const res = await cashierSalesReturnService.getSalesReturns(
            currentPage,
            token,
            languageRef.current
          );
          if (seq !== requestSeqRef.current) return;

          const list = Array.isArray(res.returns) ? res.returns : [];
          setReturnsList(list);
          if (res.pagination) {
            setPagination(res.pagination);
            if ((Number(res.pagination.last_page) || 1) <= 1) {
              setAllReturns(list);
              setAllLoaded(true);
              allLoadedRef.current = true;
            }
          }
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        console.error("Error fetching cashier sales returns:", err);
        const errMsg = resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          languageRef.current === "ar"
            ? "تعذر تحميل قائمة المرتجعات."
            : "Failed to load sales returns.",
          languageRef.current
        );
        setError(errMsg);
        showToast(errMsg, "error");
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [token, currentPage, hasActiveFilters, showToast]
  );

  useEffect(() => {
    const p = Promise.resolve().then(() => {
      fetchSalesReturns(false, false);
    });
    return () => {
      void p;
    };
  }, [fetchSalesReturns]);

  const sourceList = hasActiveFilters && allLoaded ? allReturns : returnsList;

  const statusOptions = useMemo(() => {
    const set = new Set(["approved", "pending", "rejected"]);
    sourceList.forEach((ret) => {
      if (ret.status) set.add(String(ret.status).toLowerCase());
    });
    return Array.from(set);
  }, [sourceList]);

  const filteredList = useMemo(() => {
    if (!hasActiveFilters) return returnsList;

    const q = searchQuery.toLowerCase().trim();
    return sourceList.filter((ret) => {
      if (
        statusFilter !== "all" &&
        String(ret.status || "").toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }

      if (!q) return true;
      const num = String(ret.return_number || "").toLowerCase();
      const cashierName = String(ret.cashier?.name || "").toLowerCase();
      const notes = String(ret.notes || "").toLowerCase();
      return num.includes(q) || cashierName.includes(q) || notes.includes(q);
    });
  }, [hasActiveFilters, returnsList, sourceList, searchQuery, statusFilter]);

  const perPage = pagination.per_page || 10;
  const effectivePagination = useMemo(() => {
    if (!hasActiveFilters) return pagination;
    const total = filteredList.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(Math.max(1, currentPage), lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      total,
      per_page: perPage,
    };
  }, [hasActiveFilters, pagination, filteredList.length, perPage, currentPage]);

  const displayedList = useMemo(() => {
    if (!hasActiveFilters) return returnsList;
    const start = (effectivePagination.current_page - 1) * perPage;
    return filteredList.slice(start, start + perPage);
  }, [
    hasActiveFilters,
    returnsList,
    filteredList,
    effectivePagination.current_page,
    perPage,
  ]);

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    setAllLoaded(false);
    allLoadedRef.current = false;
    fetchSalesReturns(true, true);
  };

  const handlePageChange = (newPage) => {
    if (
      newPage < 1 ||
      newPage > (effectivePagination.last_page || 1) ||
      newPage === effectivePagination.current_page ||
      isLoading ||
      isRefreshing
    ) {
      return;
    }
    setCurrentPage(newPage);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  const handleCreateSuccess = () => {
    setIsCreateOpen(false);
    setAllLoaded(false);
    allLoadedRef.current = false;
    showToast(t("cashierSalesReturnsPage.createSuccess"), "success");

    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      fetchSalesReturns(true, true);
    }
  };

  return (
    <div
      className="sales-returns-container cashier-sales-returns-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <CashierToast toast={toast} isRTL={isRTL} />

      {/* Header */}
      <div className="returns-header">
        <div className="returns-header-title-area">
          <h1 className="dashboard-page-title">
            {t("salesReturnsPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("salesReturnsPage.subtitle")}
          </p>
        </div>

        <button
          type="button"
          className="add-employee-primary-btn"
          onClick={() => setIsCreateOpen(true)}
        >
          <FiPlus size={17} />
          <span>{t("cashierSalesReturnsPage.createBtn")}</span>
        </button>
      </div>

      {/* Unified Search & Filters Toolbar (matches Admin SalesReturns & CashierInvoices) */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={16} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("salesReturnsPage.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="returns-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t("salesReturnsPage.filterByStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("salesReturnsPage.allStatuses")}</option>
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                {getSalesReturnStatusMeta(st, t).label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="date-clear-btn"
              onClick={handleClearFilters}
              disabled={isLoading || isRefreshing}
              title={t("salesReturnsPage.clearFilters")}
            >
              <FiX size={14} />
              <span>{t("salesReturnsPage.clearFilters")}</span>
            </button>
          )}

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("salesReturnsPage.refresh")}
            aria-label={t("salesReturnsPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("salesReturnsPage.refresh")}</span>
          </button>
        </div>
      </div>

      {hasActiveFilters && !isLoading && !isRefreshing && !error && (
        <div className="cashier-filter-scope-note">
          <FiInfo size={14} />
          <span>{t("cashierSalesReturnsPage.allPagesFilterNote")}</span>
        </div>
      )}

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("salesReturnsPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchSalesReturns(false, true)}
          >
            {t("salesReturnsPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 && !hasActiveFilters ? (
        <div className="empty-state-card">
          <FiRotateCcw size={44} className="empty-icon-svg" />
          <h3>{t("salesReturnsPage.emptyTitle")}</h3>
          <p>{t("salesReturnsPage.emptySubtitle")}</p>
        </div>
      ) : displayedList.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("salesReturnsPage.noResultsTitle")}</h3>
          <p>{t("salesReturnsPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={handleClearFilters}
          >
            {t("salesReturnsPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <SalesReturnsTable
            returns={displayedList}
            onViewDetails={(ret) => {
              setSelectedReturn(ret);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          <SalesReturnCardMobile
            returns={displayedList}
            onViewDetails={(ret) => {
              setSelectedReturn(ret);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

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
                <span>{t("salesReturnsPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("salesReturnsPage.paginationInfo")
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
                <span>{t("salesReturnsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Details Modal */}
      {isDetailsOpen && selectedReturn && (
        <CashierSalesReturnDetailsModal
          salesReturn={selectedReturn}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedReturn(null);
          }}
          token={token}
          language={language}
        />
      )}

      {/* Create Sales Return Modal */}
      {isCreateOpen && (
        <CreateSalesReturnModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={handleCreateSuccess}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
