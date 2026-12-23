import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { salesReturnService } from "../../../../services/salesReturnService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import SalesReturnsTable from "./SalesReturnsTable";
import SalesReturnCardMobile from "./SalesReturnCardMobile";
import SalesReturnDetailsModal from "./SalesReturnDetailsModal";
import { getSalesReturnStatusMeta } from "./salesReturnHelpers";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiRefreshCw,
  FiRotateCcw,
  FiSearch,
  FiXCircle,
} from "react-icons/fi";
import "./SalesReturns.css";

export default function SalesReturns() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [returnsList, setReturnsList] = useState([]);
  const [allReturns, setAllReturns] = useState([]);
  const allLoadedRef = useRef(false);
  const [statsLoading, setStatsLoading] = useState(true);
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

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  const loadAllForStats = useCallback(
    async (force = false) => {
      if (!token) {
        setStatsLoading(false);
        return;
      }
      if (allLoadedRef.current && !force) {
        setStatsLoading(false);
        return;
      }

      setStatsLoading(true);
      try {
        const firstRes = await salesReturnService.getAdminSalesReturns(
          1,
          token,
          language
        );
        const firstItems = Array.isArray(firstRes.returns)
          ? firstRes.returns
          : [];
        const pag = firstRes.pagination || {
          current_page: 1,
          last_page: 1,
          total: firstItems.length,
          per_page: 10,
        };

        let combined = [...firstItems];
        const lastPage = Math.max(1, Number(pag.last_page) || 1);

        if (lastPage > 1) {
          const promises = [];
          for (let p = 2; p <= lastPage; p += 1) {
            promises.push(
              salesReturnService.getAdminSalesReturns(p, token, language)
            );
          }
          const rest = await Promise.all(promises);
          rest.forEach((r) => {
            if (Array.isArray(r?.returns)) {
              combined = combined.concat(r.returns);
            }
          });
        }

        setAllReturns(combined);
        allLoadedRef.current = true;
      } catch (err) {
        console.error("Error loading sales return statistics:", err);
      } finally {
        setStatsLoading(false);
      }
    },
    [token, language]
  );

  const fetchSalesReturns = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setReturnsList([]);
        setAllReturns([]);
        allLoadedRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
        setStatsLoading(false);
        setError(
          language === "ar"
            ? "يرجى تسجيل الدخول أولاً."
            : "Please log in first."
        );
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
          if (allLoadedRef.current && !forceReload && !isRefresh) {
            setIsLoading(false);
            setIsRefreshing(false);
            return;
          }
          await loadAllForStats(true);
        } else {
          const res = await salesReturnService.getAdminSalesReturns(
            currentPage,
            token,
            language
          );
          const list = Array.isArray(res.returns) ? res.returns : [];
          const pag = res.pagination || {
            current_page: currentPage,
            last_page: 1,
            total: list.length,
            per_page: 10,
          };
          setReturnsList(list);
          setPagination(pag);

          if (pag.last_page <= 1) {
            setAllReturns(list);
            allLoadedRef.current = true;
            setStatsLoading(false);
          } else {
            loadAllForStats(isRefresh || forceReload);
          }
        }
      } catch (err) {
        console.error("Error fetching sales returns:", err);
        setError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل فواتير المرتجع."
              : "Failed to load sales returns.",
            language
          )
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, language, currentPage, hasActiveFilters, loadAllForStats]
  );

  useEffect(() => {
    fetchSalesReturns(false, false);
  }, [fetchSalesReturns]);

  const stats = useMemo(() => {
    const counts = {
      total: allReturns.length,
      approved: 0,
      pending: 0,
      rejected: 0,
    };
    allReturns.forEach((r) => {
      const st = String(r.status || "").toLowerCase();
      if (st === "approved") counts.approved += 1;
      else if (st === "pending") counts.pending += 1;
      else if (st === "rejected" || st === "cancelled") counts.rejected += 1;
    });
    return counts;
  }, [allReturns]);

  const sourceList = hasActiveFilters ? allReturns : returnsList;

  const statusOptions = useMemo(() => {
    const set = new Set(["approved", "pending", "rejected"]);
    allReturns.forEach((r) => {
      if (r.status) set.add(String(r.status));
    });
    return Array.from(set);
  }, [allReturns]);

  const filteredList = useMemo(() => {
    if (!hasActiveFilters) return sourceList;
    const q = searchQuery.trim().toLowerCase();

    return sourceList.filter((item) => {
      if (
        statusFilter !== "all" &&
        String(item.status || "").toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }

      if (q) {
        const matchNum = String(item.return_number || "")
          .toLowerCase()
          .includes(q);
        const matchCashier = String(item.cashier?.name || "")
          .toLowerCase()
          .includes(q);
        const matchNotes = String(item.notes || "").toLowerCase().includes(q);
        if (!matchNum && !matchCashier && !matchNotes) return false;
      }

      return true;
    });
  }, [sourceList, hasActiveFilters, searchQuery, statusFilter]);

  const effectivePagination = useMemo(() => {
    if (!hasActiveFilters) return pagination;
    const perPage = Math.max(1, Number(pagination.per_page) || 10);
    const total = filteredList.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(currentPage, lastPage);
    return {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [hasActiveFilters, pagination, filteredList.length, currentPage]);

  const displayedList = useMemo(() => {
    if (!hasActiveFilters) return filteredList;
    const start =
      (effectivePagination.current_page - 1) * effectivePagination.per_page;
    return filteredList.slice(start, start + effectivePagination.per_page);
  }, [hasActiveFilters, filteredList, effectivePagination]);

  const handleSelectStatus = (nextStatus) => {
    setStatusFilter(nextStatus);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    allLoadedRef.current = false;
    fetchSalesReturns(true, true);
  };

  return (
    <div className="sales-returns-container" dir={isRTL ? "rtl" : "ltr"}>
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
      </div>

      {/* 4 Statistics Cards */}
      <div className="returns-stats-grid">
        <button
          type="button"
          className={`return-stat-card ${
            statusFilter === "all" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("all")}
        >
          <div className="return-stat-icon total">
            <FiRotateCcw size={22} />
          </div>
          <div className="return-stat-info">
            <span className="stat-label">
              {t("salesReturnsPage.totalReturns")}
            </span>
            {statsLoading && !allLoadedRef.current ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{stats.total}</span>
            )}
          </div>
        </button>

        <button
          type="button"
          className={`return-stat-card ${
            statusFilter === "approved" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("approved")}
        >
          <div className="return-stat-icon approved">
            <FiCheckCircle size={22} />
          </div>
          <div className="return-stat-info">
            <span className="stat-label">
              {t("salesReturnsPage.approvedReturns")}
            </span>
            {statsLoading && !allLoadedRef.current ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{stats.approved}</span>
            )}
          </div>
        </button>

        <button
          type="button"
          className={`return-stat-card ${
            statusFilter === "pending" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("pending")}
        >
          <div className="return-stat-icon pending">
            <FiClock size={22} />
          </div>
          <div className="return-stat-info">
            <span className="stat-label">
              {t("salesReturnsPage.pendingReturns")}
            </span>
            {statsLoading && !allLoadedRef.current ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{stats.pending}</span>
            )}
          </div>
        </button>

        <button
          type="button"
          className={`return-stat-card ${
            statusFilter === "rejected" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("rejected")}
        >
          <div className="return-stat-icon rejected">
            <FiXCircle size={22} />
          </div>
          <div className="return-stat-info">
            <span className="stat-label">
              {t("salesReturnsPage.rejectedReturns")}
            </span>
            {statsLoading && !allLoadedRef.current ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{stats.rejected}</span>
            )}
          </div>
        </button>
      </div>

      {/* Unified Search & Filters Container */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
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
            onChange={(e) => handleSelectStatus(e.target.value)}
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
                  setCurrentPage(effectivePagination.current_page - 1)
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
                  setCurrentPage(effectivePagination.current_page + 1)
                }
              >
                <span>{t("salesReturnsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Sales Return Details Modal */}
      {isDetailsOpen && selectedReturn && (
        <SalesReturnDetailsModal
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
    </div>
  );
}
