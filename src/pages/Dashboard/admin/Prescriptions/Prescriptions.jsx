import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { prescriptionService } from "../../../../services/prescriptionService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import PrescriptionsTable from "./PrescriptionsTable";
import PrescriptionCardMobile from "./PrescriptionCardMobile";
import PrescriptionDetailsModal from "./PrescriptionDetailsModal";
import { getPrescriptionStatusMeta } from "./prescriptionHelpers";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClipboard,
  FiClock,
  FiRefreshCw,
  FiSearch,
  FiXCircle,
} from "react-icons/fi";
import "./Prescriptions.css";

export default function Prescriptions() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [prescriptions, setPrescriptions] = useState([]);
  const [allPrescriptions, setAllPrescriptions] = useState([]);
  const allLoadedRef = useRef(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 5,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedPrescription, setSelectedPrescription] = useState(null);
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
        const firstRes = await prescriptionService.getAdminPrescriptions(
          1,
          token,
          language,
          5
        );
        const firstItems = Array.isArray(firstRes.prescriptions)
          ? firstRes.prescriptions
          : [];
        const pag = firstRes.pagination || {
          current_page: 1,
          last_page: 1,
          total: firstItems.length,
          per_page: 5,
        };

        let combined = [...firstItems];
        const lastPage = Math.max(1, Number(pag.last_page) || 1);

        if (lastPage > 1) {
          const promises = [];
          for (let p = 2; p <= lastPage; p += 1) {
            promises.push(
              prescriptionService.getAdminPrescriptions(
                p,
                token,
                language,
                pag.per_page || 5
              )
            );
          }
          const rest = await Promise.all(promises);
          rest.forEach((r) => {
            if (Array.isArray(r?.prescriptions)) {
              combined = combined.concat(r.prescriptions);
            }
          });
        }

        setAllPrescriptions(combined);
        allLoadedRef.current = true;
      } catch (err) {
        console.error("Error loading prescription statistics:", err);
      } finally {
        setStatsLoading(false);
      }
    },
    [token, language]
  );

  const fetchPrescriptions = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setPrescriptions([]);
        setAllPrescriptions([]);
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
          const res = await prescriptionService.getAdminPrescriptions(
            currentPage,
            token,
            language,
            5
          );
          const list = Array.isArray(res.prescriptions)
            ? res.prescriptions
            : [];
          const pag = res.pagination || {
            current_page: currentPage,
            last_page: 1,
            total: list.length,
            per_page: 5,
          };
          setPrescriptions(list);
          setPagination(pag);

          if (pag.last_page <= 1) {
            setAllPrescriptions(list);
            allLoadedRef.current = true;
            setStatsLoading(false);
          } else {
            loadAllForStats(isRefresh || forceReload);
          }
        }
      } catch (err) {
        console.error("Error fetching prescriptions:", err);
        setError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل الروشتات."
              : "Failed to load prescriptions.",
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
    fetchPrescriptions(false, false);
  }, [fetchPrescriptions]);

  const stats = useMemo(() => {
    const counts = { total: allPrescriptions.length, pending: 0, confirmed: 0, cancelled: 0 };
    allPrescriptions.forEach((p) => {
      const st = String(p.status || "").toLowerCase();
      if (st === "pending") counts.pending += 1;
      else if (st === "confirmed" || st === "completed") counts.confirmed += 1;
      else if (st === "cancelled" || st === "rejected") counts.cancelled += 1;
    });
    return counts;
  }, [allPrescriptions]);

  const sourceList = hasActiveFilters ? allPrescriptions : prescriptions;

  const statusOptions = useMemo(() => {
    const set = new Set(["pending", "confirmed"]);
    allPrescriptions.forEach((p) => {
      if (p.status) set.add(String(p.status));
    });
    return Array.from(set);
  }, [allPrescriptions]);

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
        const matchNum = String(item.prescription_number || "")
          .toLowerCase()
          .includes(q);
        const matchName = String(item.customer_name || "")
          .toLowerCase()
          .includes(q);
        const matchPhone = String(item.customer_phone || "")
          .toLowerCase()
          .includes(q);
        if (!matchNum && !matchName && !matchPhone) return false;
      }

      return true;
    });
  }, [sourceList, hasActiveFilters, searchQuery, statusFilter]);

  const effectivePagination = useMemo(() => {
    if (!hasActiveFilters) return pagination;
    const perPage = Math.max(1, Number(pagination.per_page) || 5);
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
    fetchPrescriptions(true, true);
  };

  return (
    <div className="prescriptions-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="prescriptions-header">
        <div className="prescriptions-header-title-area">
          <h1 className="dashboard-page-title">
            {t("prescriptionsPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("prescriptionsPage.subtitle")}
          </p>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="prescriptions-stats-grid">
        <button
          type="button"
          className={`prescription-stat-card ${
            statusFilter === "all" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("all")}
        >
          <div className="prescription-stat-icon total">
            <FiClipboard size={22} />
          </div>
          <div className="prescription-stat-info">
            <span className="stat-label">
              {t("prescriptionsPage.totalPrescriptions")}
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
          className={`prescription-stat-card ${
            statusFilter === "pending" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("pending")}
        >
          <div className="prescription-stat-icon pending">
            <FiClock size={22} />
          </div>
          <div className="prescription-stat-info">
            <span className="stat-label">
              {t("prescriptionsPage.pendingPrescriptions")}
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
          className={`prescription-stat-card ${
            statusFilter === "confirmed" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("confirmed")}
        >
          <div className="prescription-stat-icon confirmed">
            <FiCheckCircle size={22} />
          </div>
          <div className="prescription-stat-info">
            <span className="stat-label">
              {t("prescriptionsPage.confirmedPrescriptions")}
            </span>
            {statsLoading && !allLoadedRef.current ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{stats.confirmed}</span>
            )}
          </div>
        </button>

        <button
          type="button"
          className={`prescription-stat-card ${
            statusFilter === "cancelled" ? "is-active" : ""
          }`}
          onClick={() => handleSelectStatus("cancelled")}
        >
          <div className="prescription-stat-icon cancelled">
            <FiXCircle size={22} />
          </div>
          <div className="prescription-stat-info">
            <span className="stat-label">
              {t("prescriptionsPage.cancelledPrescriptions")}
            </span>
            {statsLoading && !allLoadedRef.current ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{stats.cancelled}</span>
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
            placeholder={t("prescriptionsPage.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="prescriptions-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={(e) => handleSelectStatus(e.target.value)}
            aria-label={t("prescriptionsPage.filterByStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("prescriptionsPage.allStatuses")}</option>
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                {getPrescriptionStatusMeta(st, t).label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("prescriptionsPage.refresh")}
            aria-label={t("prescriptionsPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("prescriptionsPage.refresh")}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("prescriptionsPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchPrescriptions(false, true)}
          >
            {t("prescriptionsPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 && !hasActiveFilters ? (
        <div className="empty-state-card">
          <FiClipboard size={44} className="empty-icon-svg" />
          <h3>{t("prescriptionsPage.emptyTitle")}</h3>
          <p>{t("prescriptionsPage.emptySubtitle")}</p>
        </div>
      ) : displayedList.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("prescriptionsPage.noResultsTitle")}</h3>
          <p>{t("prescriptionsPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={handleClearFilters}
          >
            {t("prescriptionsPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <PrescriptionsTable
            prescriptions={displayedList}
            onViewDetails={(rx) => {
              setSelectedPrescription(rx);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          <PrescriptionCardMobile
            prescriptions={displayedList}
            onViewDetails={(rx) => {
              setSelectedPrescription(rx);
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
                <span>{t("prescriptionsPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("prescriptionsPage.paginationInfo")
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
                <span>{t("prescriptionsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Prescription Details Modal */}
      {isDetailsOpen && selectedPrescription && (
        <PrescriptionDetailsModal
          prescription={selectedPrescription}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedPrescription(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
