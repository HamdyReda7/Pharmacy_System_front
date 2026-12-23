import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiFilePlus,
  FiInfo,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { cashierPharmacyService } from "../../../../services/cashierPharmacyService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  buildPrintableInvoiceData,
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
  getPaymentStatusMeta,
} from "./cashierInvoiceHelpers";
import CashierToast from "../components/CashierToast";
import CashierInvoicesTable from "./CashierInvoicesTable";
import CashierInvoiceCardMobile from "./CashierInvoiceCardMobile";
import CashierInvoiceDetailsModal from "./CashierInvoiceDetailsModal";
import CreateCashierInvoiceModal from "./CreateCashierInvoiceModal";
import CollectDeliveryPaymentModal from "./CollectDeliveryPaymentModal";
import InvoicePrint from "./InvoicePrint";
import "./CashierInvoices.css";

const preloadImage = (url, timeoutMs = 4000) =>
  new Promise((resolve) => {
    if (!url || typeof window === "undefined") {
      resolve(false);
      return;
    }
    let settled = false;
    const img = new window.Image();
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, timeoutMs);

    img.onload = async () => {
      try {
        if (typeof img.decode === "function") {
          await img.decode();
        }
      } catch {
        // Ignore decode warning if image already loaded cleanly
      }
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(true);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(false);
      }
    };
    img.src = url;
  });

export default function CashierInvoices() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const [searchParams, setSearchParams] = useSearchParams();

  const languageRef = useRef(language);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const initialTypeParam = searchParams.get("type");
  const initialActionParam = searchParams.get("action");

  const [invoices, setInvoices] = useState([]);
  const [allInvoices, setAllInvoices] = useState([]);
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
  const [invoiceTypeFilter, setInvoiceTypeFilter] = useState(() =>
    initialTypeParam === "delivery" || initialTypeParam === "offline"
      ? initialTypeParam
      : "all"
  );
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState("all");

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(
    () => initialActionParam === "create"
  );
  const [collectTarget, setCollectTarget] = useState(null);
  const [isCollectOpen, setIsCollectOpen] = useState(false);

  const [printingInvoiceId, setPrintingInvoiceId] = useState(null);
  const [printData, setPrintData] = useState(null);
  const [retryPrintState, setRetryPrintState] = useState(null);
  const pendingPrintTriggerRef = useRef(false);
  const isMountedRef = useRef(true);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      document.body.classList.remove(
        "cashier-printing-invoice",
        "is-print-rtl",
        "is-print-ltr"
      );
    };
  }, []);

  useEffect(() => {
    if (initialActionParam === "create" || initialTypeParam) {
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      next.delete("type");
      setSearchParams(next, { replace: true });
    }
  }, [initialActionParam, initialTypeParam, searchParams, setSearchParams]);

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
    searchQuery.trim().length > 0 ||
    invoiceTypeFilter !== "all" ||
    paymentStatusFilter !== "all" ||
    invoiceStatusFilter !== "all";

  const fetchInvoices = useCallback(
    async (isRefresh = false, forceReload = false, { background = false } = {}) => {
      if (!token) {
        setInvoices([]);
        setAllInvoices([]);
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

      if (!background) {
        if (isRefresh) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
        setError(null);
      }

      try {
        if (hasActiveFilters) {
          const res = await cashierInvoiceService.getAllInvoices(
            token,
            languageRef.current
          );
          if (seq !== requestSeqRef.current) return;

          setAllInvoices(Array.isArray(res.invoices) ? res.invoices : []);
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
          const res = await cashierInvoiceService.getInvoices(
            currentPage,
            token,
            languageRef.current
          );
          if (seq !== requestSeqRef.current) return;

          const list = Array.isArray(res.invoices) ? res.invoices : [];
          setInvoices(list);
          if (res.pagination) {
            setPagination(res.pagination);
            if ((Number(res.pagination.last_page) || 1) <= 1) {
              setAllInvoices(list);
              setAllLoaded(true);
              allLoadedRef.current = true;
            }
          }
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        console.error("Error fetching cashier invoices:", err);
        if (!background) {
          const errMsg = resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            languageRef.current === "ar"
              ? "تعذر تحميل قائمة الفواتير."
              : "Failed to load cashier invoices.",
            languageRef.current
          );
          setError(errMsg);
          showToast(errMsg, "error");
        }
      } finally {
        if (seq === requestSeqRef.current && !background) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [token, currentPage, hasActiveFilters, showToast]
  );

  useEffect(() => {
    const p = Promise.resolve().then(() => {
      fetchInvoices(false, false);
    });
    return () => {
      void p;
    };
  }, [fetchInvoices]);

  const sourceInvoices = hasActiveFilters && allLoaded ? allInvoices : invoices;

  const invoiceTypeOptions = useMemo(() => {
    const set = new Set(["offline", "delivery"]);
    sourceInvoices.forEach((inv) => {
      if (inv.invoice_type) set.add(String(inv.invoice_type));
    });
    return Array.from(set);
  }, [sourceInvoices]);

  const paymentStatusOptions = useMemo(() => {
    const set = new Set(["paid", "unpaid", "partial", "pending"]);
    sourceInvoices.forEach((inv) => {
      if (inv.payment_status) set.add(String(inv.payment_status));
    });
    return Array.from(set);
  }, [sourceInvoices]);

  const invoiceStatusOptions = useMemo(() => {
    const set = new Set(["completed", "issued", "cancelled"]);
    sourceInvoices.forEach((inv) => {
      if (inv.status) set.add(String(inv.status));
    });
    return Array.from(set);
  }, [sourceInvoices]);

  const filteredInvoices = useMemo(() => {
    if (!hasActiveFilters) return invoices;

    const q = searchQuery.toLowerCase().trim();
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

      if (!q) return true;
      const num = String(inv.invoice_number || "").toLowerCase();
      const customer = String(inv.customer_name || "").toLowerCase();
      const phone = String(inv.customer_phone || "").toLowerCase();
      const deliveryNum = String(
        inv.delivery_order?.order_number || ""
      ).toLowerCase();
      return (
        num.includes(q) ||
        customer.includes(q) ||
        phone.includes(q) ||
        deliveryNum.includes(q)
      );
    });
  }, [
    hasActiveFilters,
    invoices,
    sourceInvoices,
    searchQuery,
    invoiceTypeFilter,
    paymentStatusFilter,
    invoiceStatusFilter,
  ]);

  const perPage = pagination.per_page || 10;
  const effectivePagination = useMemo(() => {
    if (!hasActiveFilters) return pagination;
    const total = filteredInvoices.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(Math.max(1, currentPage), lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      total,
      per_page: perPage,
    };
  }, [hasActiveFilters, pagination, filteredInvoices.length, perPage, currentPage]);

  const displayedInvoices = useMemo(() => {
    if (!hasActiveFilters) return invoices;
    const start = (effectivePagination.current_page - 1) * perPage;
    return filteredInvoices.slice(start, start + perPage);
  }, [
    hasActiveFilters,
    invoices,
    filteredInvoices,
    effectivePagination.current_page,
    perPage,
  ]);

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    setAllLoaded(false);
    allLoadedRef.current = false;
    fetchInvoices(true, true);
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
    setInvoiceTypeFilter("all");
    setPaymentStatusFilter("all");
    setInvoiceStatusFilter("all");
    setCurrentPage(1);
  };

  const handlePrintInvoice = useCallback(
    async (targetInvoice, { fromCreation = false } = {}) => {
      if (!targetInvoice?.id || !token || printingInvoiceId) return;

      setRetryPrintState(null);
      setPrintingInvoiceId(targetInvoice.id);
      const activeLang = languageRef.current;

      try {
        const [invoiceResponse, pharmacyBrand] = await Promise.all([
          cashierInvoiceService.getInvoiceById(
            targetInvoice.id,
            token,
            activeLang
          ),
          cashierPharmacyService
            .getPharmacy(token, activeLang)
            .catch(() => null),
        ]);

        if (!isMountedRef.current) return;

        const printable = buildPrintableInvoiceData({
          invoiceResponse,
          pharmacyBrand,
          language: activeLang,
        });

        if (!printable) {
          throw new Error(
            resolveLocalizedMessage(
              invoiceResponse?.message,
              t("cashierInvoicesPage.printLoadError"),
              activeLang
            )
          );
        }

        let logoReady = false;
        if (printable.pharmacy.logoUrl) {
          logoReady = await preloadImage(printable.pharmacy.logoUrl);
          if (!isMountedRef.current) return;
        }

        pendingPrintTriggerRef.current = true;
        setPrintData({
          ...printable,
          logoReady,
        });
      } catch (err) {
        if (!isMountedRef.current) return;
        console.error("Error preparing invoice for print:", err);
        setPrintingInvoiceId(null);
        setPrintData(null);
        pendingPrintTriggerRef.current = false;
        const errMsg = resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          t("cashierInvoicesPage.printLoadError"),
          activeLang
        );
        showToast(errMsg, "error");
        setRetryPrintState({
          invoice: {
            id: targetInvoice.id,
            invoice_number: targetInvoice.invoice_number || null,
          },
          fromCreation,
          errorMessage: errMsg,
        });
      }
    },
    [token, printingInvoiceId, showToast, t]
  );

  const handleCreateSuccess = (createdInvoice, mode = "offline") => {
    setIsCreateOpen(false);
    setAllLoaded(false);
    allLoadedRef.current = false;

    const baseMsg =
      mode === "delivery"
        ? t("cashierDeliveryOrdersPage.issueSuccess")
        : t("cashierInvoicesPage.createSuccess");
    showToast(baseMsg, "success");

    // Refresh invoices in background without losing current page/filter state or opening Details Modal
    fetchInvoices(true, true, { background: true });

    if (createdInvoice?.id) {
      handlePrintInvoice(createdInvoice, { fromCreation: true });
    } else {
      showToast(t("cashierInvoicesPage.printLoadError"), "error");
    }
  };

  const handleCollectSuccess = (updatedInvoice) => {
    setIsCollectOpen(false);
    setCollectTarget(null);
    setAllLoaded(false);
    allLoadedRef.current = false;

    if (updatedInvoice?.id) {
      setInvoices((prev) =>
        prev.map((inv) =>
          String(inv.id) === String(updatedInvoice.id)
            ? { ...inv, ...updatedInvoice }
            : inv
        )
      );
      setAllInvoices((prev) =>
        prev.map((inv) =>
          String(inv.id) === String(updatedInvoice.id)
            ? { ...inv, ...updatedInvoice }
            : inv
        )
      );
      if (selectedInvoice?.id && String(selectedInvoice.id) === String(updatedInvoice.id)) {
        setSelectedInvoice((prev) => ({ ...prev, ...updatedInvoice }));
        setDetailsRefreshKey((k) => k + 1);
      }
    }

    showToast(t("cashierInvoicesPage.collectSuccess"), "success");
    fetchInvoices(true, true);
  };

  useEffect(() => {
    if (!printData?.invoice || !pendingPrintTriggerRef.current) return undefined;
    pendingPrintTriggerRef.current = false;

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    const previousTitle = document.title;
    const activeIsRTL = languageRef.current === "ar";
    const dynamicPrintTitle =
      [
        printData?.pharmacy?.pharmacyName,
        printData?.invoice?.invoice_number,
      ]
        .filter(Boolean)
        .join(" - ") || " ";

    const cleanupPrintState = () => {
      document.title = previousTitle;
      document.body.classList.remove(
        "cashier-printing-invoice",
        "is-print-rtl",
        "is-print-ltr"
      );
      if (isMountedRef.current) {
        setPrintData(null);
      }
    };

    document.title = dynamicPrintTitle;
    document.body.classList.add(
      "cashier-printing-invoice",
      activeIsRTL ? "is-print-rtl" : "is-print-ltr"
    );

    raf1 = window.requestAnimationFrame(() => {
      if (cancelled) return;
      setPrintingInvoiceId(null);
      raf2 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        window.addEventListener("afterprint", cleanupPrintState, { once: true });
        try {
          window.print();
        } catch (err) {
          console.error("window.print error:", err);
          window.removeEventListener("afterprint", cleanupPrintState);
          cleanupPrintState();
        }
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [printData]);

  return (
    <div
      className="offline-invoices-container cashier-invoices-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <CashierToast toast={toast} isRTL={isRTL} />

      {/* Header */}
      <div className="invoices-header cashier-invoices-header">
        <div className="invoices-header-title-area">
          <h1 className="dashboard-page-title">
            {t("cashierInvoicesPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("cashierInvoicesPage.subtitle")}
          </p>
        </div>

        <button
          type="button"
          className="add-employee-primary-btn"
          onClick={() => setIsCreateOpen(true)}
        >
          <FiFilePlus size={17} />
          <span>{t("cashierInvoicesPage.createDirectInvoice")}</span>
        </button>
      </div>

      {/* Search & Filter Controls (matches Admin OfflineInvoices & Pharmacist styling) */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={16} />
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
            {invoiceTypeOptions.map((typeVal) => (
              <option key={typeVal} value={typeVal}>
                {getInvoiceTypeLabel(typeVal, t)}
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
            {paymentStatusOptions.map((st) => (
              <option key={st} value={st}>
                {getPaymentStatusMeta(st, t).label}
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

          {hasActiveFilters && (
            <button
              type="button"
              className="date-clear-btn"
              onClick={handleClearFilters}
              disabled={isLoading || isRefreshing}
              title={t("offlineInvoicesPage.clearFilters")}
            >
              <FiX size={14} />
              <span>{t("offlineInvoicesPage.clearFilters")}</span>
            </button>
          )}

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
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

      {hasActiveFilters && !isLoading && !isRefreshing && !error && (
        <div className="cashier-filter-scope-note">
          <FiInfo size={14} />
          <span>{t("cashierInvoicesPage.allPagesFilterNote")}</span>
        </div>
      )}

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
      ) : sourceInvoices.length === 0 && !hasActiveFilters ? (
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
            onClick={handleClearFilters}
          >
            {t("offlineInvoicesPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <CashierInvoicesTable
            invoices={displayedInvoices}
            onViewDetails={(inv) => {
              setSelectedInvoice(inv);
              setIsDetailsOpen(true);
            }}
            onCollectPayment={(inv) => {
              setCollectTarget(inv);
              setIsCollectOpen(true);
            }}
            onPrintInvoice={handlePrintInvoice}
            printingInvoiceId={printingInvoiceId || printData?.invoice?.id || null}
            language={language}
          />

          <CashierInvoiceCardMobile
            invoices={displayedInvoices}
            onViewDetails={(inv) => {
              setSelectedInvoice(inv);
              setIsDetailsOpen(true);
            }}
            onCollectPayment={(inv) => {
              setCollectTarget(inv);
              setIsCollectOpen(true);
            }}
            onPrintInvoice={handlePrintInvoice}
            printingInvoiceId={printingInvoiceId || printData?.invoice?.id || null}
            language={language}
          />

          {/* Backend Pagination */}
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
                  handlePageChange(effectivePagination.current_page + 1)
                }
              >
                <span>{t("offlineInvoicesPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Details Modal */}
      {isDetailsOpen && selectedInvoice && (
        <CashierInvoiceDetailsModal
          invoice={selectedInvoice}
          isOpen={isDetailsOpen}
          refreshKey={detailsRefreshKey}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedInvoice(null);
          }}
          onCollectPayment={(inv) => {
            setCollectTarget(inv);
            setIsCollectOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {/* Create Direct Sale Invoice Modal */}
      {isCreateOpen && (
        <CreateCashierInvoiceModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={handleCreateSuccess}
          token={token}
          language={language}
        />
      )}

      {/* Collect Delivery Invoice Full Payment Modal */}
      {isCollectOpen && collectTarget && (
        <CollectDeliveryPaymentModal
          invoice={collectTarget}
          isOpen={isCollectOpen}
          onClose={() => {
            setIsCollectOpen(false);
            setCollectTarget(null);
          }}
          onSuccess={handleCollectSuccess}
          token={token}
          language={language}
        />
      )}

      {/* Print Preparation Loading Overlay */}
      {printingInvoiceId !== null &&
        createPortal(
          <div
            className="invoice-modal-backdrop"
            dir={isRTL ? "rtl" : "ltr"}
            role="status"
            aria-live="polite"
          >
            <div className="cashier-print-loading-card">
              <FiActivity size={36} className="loading-icon animate-spin" />
              <p>{t("cashierInvoicesPage.preparingPrint")}</p>
            </div>
          </div>,
          document.body
        )}

      {/* Retry Print Modal (only fetches GET /api/cashier/invoices/{id}, never re-creates invoice) */}
      {retryPrintState &&
        createPortal(
          <div
            className="admin-modal-overlay"
            onClick={() => setRetryPrintState(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cashier-retry-print-title"
          >
            <div
              className="admin-modal-content"
              style={{ maxWidth: "460px" }}
              onClick={(e) => e.stopPropagation()}
              dir={isRTL ? "rtl" : "ltr"}
            >
              <div className="admin-modal-header">
                <h3 id="cashier-retry-print-title">
                  {retryPrintState.fromCreation
                    ? t("cashierInvoicesPage.printRetryAfterCreateTitle")
                    : t("cashierInvoicesPage.printRetryTitle")}
                </h3>
                <button
                  type="button"
                  className="admin-modal-close-btn"
                  onClick={() => setRetryPrintState(null)}
                  aria-label={t("offlineInvoicesPage.close")}
                >
                  <FiX size={20} />
                </button>
              </div>
              <div className="admin-modal-body">
                <p style={{ margin: "0 0 0.75rem 0", fontWeight: 600 }}>
                  {retryPrintState.fromCreation
                    ? t("cashierInvoicesPage.printRetryAfterCreateMessage")
                    : t("cashierInvoicesPage.printLoadError")}
                </p>
                {retryPrintState.invoice?.invoice_number && (
                  <p style={{ margin: "0 0 0.75rem 0", fontWeight: 700 }}>
                    {t("offlineInvoicesPage.invoiceNumber")}:{" "}
                    <span dir="ltr">
                      {retryPrintState.invoice.invoice_number}
                    </span>
                  </p>
                )}
                {retryPrintState.errorMessage && (
                  <div className="cashier-form-banner-error" role="alert">
                    {retryPrintState.errorMessage}
                  </div>
                )}
              </div>
              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="form-cancel-btn"
                  onClick={() => setRetryPrintState(null)}
                >
                  {t("offlineInvoicesPage.close")}
                </button>
                <button
                  type="button"
                  className="form-submit-btn"
                  disabled={Boolean(printingInvoiceId)}
                  onClick={() =>
                    handlePrintInvoice(retryPrintState.invoice, {
                      fromCreation: retryPrintState.fromCreation,
                    })
                  }
                >
                  <FiPrinter size={16} />
                  <span>{t("cashierInvoicesPage.retryPrintBtn")}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Print-Only Invoice Portal */}
      <InvoicePrint printData={printData} language={language} />
    </div>
  );
}
