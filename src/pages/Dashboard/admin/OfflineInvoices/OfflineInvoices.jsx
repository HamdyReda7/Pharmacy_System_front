import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { invoiceService } from "../../../../services/invoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import OfflineInvoicesTable from "./OfflineInvoicesTable";
import OfflineInvoiceCardMobile from "./OfflineInvoiceCardMobile";
import OfflineInvoiceDetailsModal from "./OfflineInvoiceDetailsModal";
import {
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
  getPaymentStatusMeta,
} from "./invoiceHelpers";
import {
  FiActivity,
  FiAlertCircle,
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiRefreshCw,
  FiSearch,
  FiX,
} from "react-icons/fi";
import "./OfflineInvoices.css";

function parseDateBoundary(dateStr, isEndOfDay = false) {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  return isEndOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime()
    : new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

export default function OfflineInvoices() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Invoices & Pagination States (supports both offline and delivery)
  const [invoices, setInvoices] = useState([]);
  const [allInvoices, setAllInvoices] = useState([]);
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

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [invoiceTypeFilter, setInvoiceTypeFilter] = useState("all"); // "all" | "offline" | "delivery"
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState("all");
  const [draftFromDate, setDraftFromDate] = useState("");
  const [draftToDate, setDraftToDate] = useState("");
  const [appliedFromDate, setAppliedFromDate] = useState("");
  const [appliedToDate, setAppliedToDate] = useState("");

  // Details Modal State
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const hasAppliedDateFilter =
    Boolean(appliedFromDate) || Boolean(appliedToDate);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    invoiceTypeFilter !== "all" ||
    paymentStatusFilter !== "all" ||
    invoiceStatusFilter !== "all" ||
    hasAppliedDateFilter;

  // Fetch Invoices (single page when unfiltered; all pages cached when filters/search active)
  const fetchInvoices = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setInvoices([]);
        setAllInvoices([]);
        allLoadedRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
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

          const firstRes = await invoiceService.getAdminInvoices(
            1,
            token,
            language
          );
          const firstItems = Array.isArray(firstRes.invoices)
            ? firstRes.invoices
            : [];
          const pag = firstRes.pagination || {
            current_page: 1,
            last_page: 1,
            total: firstItems.length,
            per_page: firstItems.length || 10,
          };

          let combined = [...firstItems];
          const lastPage = Math.max(1, Number(pag.last_page) || 1);

          if (lastPage > 1) {
            const promises = [];
            for (let p = 2; p <= lastPage; p += 1) {
              promises.push(invoiceService.getAdminInvoices(p, token, language));
            }
            const restResults = await Promise.all(promises);
            restResults.forEach((r) => {
              if (Array.isArray(r?.invoices)) {
                combined = combined.concat(r.invoices);
              }
            });
          }

          setAllInvoices(combined);
          setPagination((prev) => ({
            ...prev,
            per_page: Math.max(1, Number(pag.per_page) || prev.per_page || 10),
          }));
          allLoadedRef.current = true;
        } else {
          if (isRefresh || forceReload) {
            allLoadedRef.current = false;
          }
          const res = await invoiceService.getAdminInvoices(
            currentPage,
            token,
            language
          );
          const list = Array.isArray(res.invoices) ? res.invoices : [];
          setInvoices(list);
          setPagination(
            res.pagination || {
              current_page: currentPage,
              last_page: 1,
              total: list.length,
              per_page: 10,
            }
          );
        }
      } catch (err) {
        console.error("Error fetching sales invoices:", err);
        setError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل فواتير البيع."
              : "Failed to load sales invoices.",
            language
          )
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, language, currentPage, hasActiveFilters]
  );

  useEffect(() => {
    fetchInvoices(false, false);
  }, [fetchInvoices]);

  const sourceInvoices = hasActiveFilters ? allInvoices : invoices;

  // Dynamic Filter Options derived from actual API values + standard options
  const invoiceTypeOptions = useMemo(() => {
    const set = new Set(["offline", "delivery"]);
    sourceInvoices.forEach((inv) => {
      if (inv.invoice_type) set.add(String(inv.invoice_type));
    });
    return Array.from(set);
  }, [sourceInvoices]);

  const paymentStatusOptions = useMemo(() => {
    const set = new Set(["paid", "unpaid"]);
    sourceInvoices.forEach((inv) => {
      if (inv.payment_status) set.add(String(inv.payment_status));
    });
    return Array.from(set);
  }, [sourceInvoices]);

  const invoiceStatusOptions = useMemo(() => {
    const set = new Set();
    sourceInvoices.forEach((inv) => {
      if (inv.status) set.add(String(inv.status));
    });
    return Array.from(set);
  }, [sourceInvoices]);

  const filteredInvoices = useMemo(() => {
    if (!hasActiveFilters) return sourceInvoices;

    const q = searchQuery.trim().toLowerCase();
    const fromTime = parseDateBoundary(appliedFromDate, false);
    const toTime = parseDateBoundary(appliedToDate, true);

    return sourceInvoices.filter((inv) => {
      if (
        invoiceTypeFilter !== "all" &&
        String(inv.invoice_type || "").toLowerCase() !==
          invoiceTypeFilter.toLowerCase()
      ) {
        return false;
      }

      if (
        paymentStatusFilter !== "all" &&
        String(inv.payment_status || "").toLowerCase() !==
          paymentStatusFilter.toLowerCase()
      ) {
        return false;
      }

      if (
        invoiceStatusFilter !== "all" &&
        String(inv.status || "").toLowerCase() !==
          invoiceStatusFilter.toLowerCase()
      ) {
        return false;
      }

      if (fromTime !== null || toTime !== null) {
        const rawDate = inv.issued_at || inv.created_at;
        const invTime = rawDate ? new Date(rawDate).getTime() : NaN;
        if (Number.isNaN(invTime)) return false;
        if (fromTime !== null && invTime < fromTime) return false;
        if (toTime !== null && invTime > toTime) return false;
      }

      if (q) {
        const matchNumber = String(inv.invoice_number || "")
          .toLowerCase()
          .includes(q);
        const matchCustomer = String(inv.customer_name || "")
          .toLowerCase()
          .includes(q);
        const matchPhone = String(inv.customer_phone || "")
          .toLowerCase()
          .includes(q);
        if (!matchNumber && !matchCustomer && !matchPhone) {
          return false;
        }
      }

      return true;
    });
  }, [
    sourceInvoices,
    hasActiveFilters,
    searchQuery,
    invoiceTypeFilter,
    paymentStatusFilter,
    invoiceStatusFilter,
    appliedFromDate,
    appliedToDate,
  ]);

  const effectivePagination = useMemo(() => {
    if (!hasActiveFilters) return pagination;
    const perPage = Math.max(1, Number(pagination.per_page) || 10);
    const total = filteredInvoices.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(currentPage, lastPage);
    return {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [hasActiveFilters, pagination, filteredInvoices.length, currentPage]);

  const displayedInvoices = useMemo(() => {
    if (!hasActiveFilters) return filteredInvoices;
    const start =
      (effectivePagination.current_page - 1) * effectivePagination.per_page;
    return filteredInvoices.slice(
      start,
      start + effectivePagination.per_page
    );
  }, [hasActiveFilters, filteredInvoices, effectivePagination]);

  const handleApplyDateFilter = () => {
    setAppliedFromDate(draftFromDate);
    setAppliedToDate(draftToDate);
    setCurrentPage(1);
  };

  const handleClearAllFilters = () => {
    setSearchQuery("");
    setInvoiceTypeFilter("all");
    setPaymentStatusFilter("all");
    setInvoiceStatusFilter("all");
    setDraftFromDate("");
    setDraftToDate("");
    setAppliedFromDate("");
    setAppliedToDate("");
    setCurrentPage(1);
  };

  const hasAnyDraftOrAppliedFilter =
    hasActiveFilters || Boolean(draftFromDate) || Boolean(draftToDate);

  return (
    <div
      className="offline-invoices-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Header */}
      <div className="invoices-header">
        <div className="invoices-header-title-area">
          <h1 className="dashboard-page-title">
            {t("offlineInvoicesPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("offlineInvoicesPage.subtitle")}
          </p>
        </div>
      </div>

      {/* Search & Filters Container */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("offlineInvoicesPage.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="invoices-filters-group">
          <select
            className="status-filter-select"
            value={invoiceTypeFilter}
            onChange={(e) => {
              setInvoiceTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t("offlineInvoicesPage.filterByInvoiceType")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">
              {t("offlineInvoicesPage.allInvoiceTypes")}
            </option>
            {invoiceTypeOptions.map((it) => (
              <option key={it} value={it}>
                {getInvoiceTypeLabel(it, t)}
              </option>
            ))}
          </select>

          <select
            className="status-filter-select"
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t("offlineInvoicesPage.filterByPaymentStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">
              {t("offlineInvoicesPage.allPaymentStatuses")}
            </option>
            {paymentStatusOptions.map((ps) => (
              <option key={ps} value={ps}>
                {getPaymentStatusMeta(ps, t).label}
              </option>
            ))}
          </select>

          <select
            className="status-filter-select"
            value={invoiceStatusFilter}
            onChange={(e) => {
              setInvoiceStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t("offlineInvoicesPage.filterByInvoiceStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">
              {t("offlineInvoicesPage.allInvoiceStatuses")}
            </option>
            {invoiceStatusOptions.map((st) => (
              <option key={st} value={st}>
                {getInvoiceStatusMeta(st, t).label}
              </option>
            ))}
          </select>

          <div className="invoices-date-filter-group">
            <label className="date-filter-field">
              <span className="date-filter-label">
                <FiCalendar size={13} />
                <span>{t("offlineInvoicesPage.fromDate")}</span>
              </span>
              <input
                type="date"
                className="date-filter-input"
                value={draftFromDate}
                max={draftToDate || undefined}
                onChange={(e) => setDraftFromDate(e.target.value)}
                disabled={isLoading || isRefreshing}
              />
            </label>

            <label className="date-filter-field">
              <span className="date-filter-label">
                <FiCalendar size={13} />
                <span>{t("offlineInvoicesPage.toDate")}</span>
              </span>
              <input
                type="date"
                className="date-filter-input"
                value={draftToDate}
                min={draftFromDate || undefined}
                onChange={(e) => setDraftToDate(e.target.value)}
                disabled={isLoading || isRefreshing}
              />
            </label>

            <button
              type="button"
              className="date-apply-btn"
              onClick={handleApplyDateFilter}
              disabled={
                isLoading ||
                isRefreshing ||
                (!draftFromDate && !draftToDate)
              }
            >
              {t("offlineInvoicesPage.applyDateFilter")}
            </button>

            {hasAnyDraftOrAppliedFilter && (
              <button
                type="button"
                className="date-clear-btn"
                onClick={handleClearAllFilters}
                disabled={isLoading || isRefreshing}
                title={t("offlineInvoicesPage.clearFilters")}
              >
                <FiX size={14} />
                <span>{t("offlineInvoicesPage.clearFilters")}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={() => fetchInvoices(true, true)}
            disabled={isLoading || isRefreshing}
            title={t("offlineInvoicesPage.refresh")}
            aria-label={t("offlineInvoicesPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("offlineInvoicesPage.refresh")}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("offlineInvoicesPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchInvoices(false, true)}
          >
            {t("offlineInvoicesPage.retry")}
          </button>
        </div>
      ) : sourceInvoices.length === 0 ? (
        <div className="empty-state-card">
          <FiCreditCard size={44} className="empty-icon-svg" />
          <h3>{t("offlineInvoicesPage.emptyTitle")}</h3>
          <p>{t("offlineInvoicesPage.emptySubtitle")}</p>
        </div>
      ) : displayedInvoices.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("offlineInvoicesPage.noResultsTitle")}</h3>
          <p>{t("offlineInvoicesPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={handleClearAllFilters}
          >
            {t("offlineInvoicesPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <OfflineInvoicesTable
            invoices={displayedInvoices}
            onViewDetails={(inv) => {
              setSelectedInvoice(inv);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          <OfflineInvoiceCardMobile
            invoices={displayedInvoices}
            onViewDetails={(inv) => {
              setSelectedInvoice(inv);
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
                <span>{t("offlineInvoicesPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("offlineInvoicesPage.paginationInfo")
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
                <span>{t("offlineInvoicesPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Invoice Details Modal */}
      {isDetailsOpen && selectedInvoice && (
        <OfflineInvoiceDetailsModal
          invoice={selectedInvoice}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedInvoice(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
