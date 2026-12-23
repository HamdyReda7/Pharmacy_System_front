import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowLeft,
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiInfo,
  FiRefreshCw,
  FiSearch,
  FiTruck,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import { getDeliveryOrderStatusMeta } from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import CashierToast from "../components/CashierToast";
import CashierInvoiceDetailsModal from "../Invoices/CashierInvoiceDetailsModal";
import CollectDeliveryPaymentModal from "../Invoices/CollectDeliveryPaymentModal";
import CashierDeliveryOrdersTable from "./CashierDeliveryOrdersTable";
import CashierDeliveryOrderCardMobile from "./CashierDeliveryOrderCardMobile";
import CashierDeliveryOrderDetailsModal from "./CashierDeliveryOrderDetailsModal";
import IssueDeliveryInvoiceModal from "./IssueDeliveryInvoiceModal";
import "./CashierDeliveryOrders.css";

export default function CashierDeliveryOrders() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [orders, setOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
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

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);

  const [issueTarget, setIssueTarget] = useState(null);
  const [isIssueOpen, setIsIssueOpen] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isInvoiceDetailsOpen, setIsInvoiceDetailsOpen] = useState(false);
  const [invoiceRefreshKey, setInvoiceRefreshKey] = useState(0);

  const [collectTarget, setCollectTarget] = useState(null);
  const [isCollectOpen, setIsCollectOpen] = useState(false);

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

  const fetchOrders = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setOrders([]);
        setAllOrders([]);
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
          const res = await cashierInvoiceService.getAllDeliveryOrders(
            token,
            languageRef.current
          );
          if (seq !== requestSeqRef.current) return;

          setAllOrders(Array.isArray(res.orders) ? res.orders : []);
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
          const res = await cashierInvoiceService.getDeliveryOrders(
            currentPage,
            token,
            languageRef.current
          );
          if (seq !== requestSeqRef.current) return;

          const list = Array.isArray(res.orders) ? res.orders : [];
          setOrders(list);
          if (res.pagination) {
            setPagination(res.pagination);
            if ((Number(res.pagination.last_page) || 1) <= 1) {
              setAllOrders(list);
              setAllLoaded(true);
              allLoadedRef.current = true;
            }
          }
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        console.error("Error fetching cashier delivery orders:", err);
        const errMsg = resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          languageRef.current === "ar"
            ? "تعذر تحميل طلبات التوصيل."
            : "Failed to load delivery orders.",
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
      fetchOrders(false, false);
    });
    return () => {
      void p;
    };
  }, [fetchOrders]);

  const sourceOrders = hasActiveFilters && allLoaded ? allOrders : orders;

  const statusOptions = useMemo(() => {
    const set = new Set(["pending", "invoiced", "cancelled"]);
    sourceOrders.forEach((ord) => {
      if (ord.status) set.add(String(ord.status).toLowerCase());
    });
    return Array.from(set);
  }, [sourceOrders]);

  const filteredOrders = useMemo(() => {
    if (!hasActiveFilters) return orders;

    const q = searchQuery.toLowerCase().trim();
    return sourceOrders.filter((ord) => {
      if (
        statusFilter !== "all" &&
        String(ord.status || "").toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }

      if (!q) return true;
      const num = String(ord.order_number || "").toLowerCase();
      const customer = String(
        ord.customer_name || ord.customer?.name || ""
      ).toLowerCase();
      const phone = String(
        ord.customer_phone || ord.customer?.phone || ""
      ).toLowerCase();
      const address = String(ord.delivery_address || "").toLowerCase();
      return (
        num.includes(q) ||
        customer.includes(q) ||
        phone.includes(q) ||
        address.includes(q)
      );
    });
  }, [hasActiveFilters, orders, sourceOrders, searchQuery, statusFilter]);

  const perPage = pagination.per_page || 10;
  const effectivePagination = useMemo(() => {
    if (!hasActiveFilters) return pagination;
    const total = filteredOrders.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(Math.max(1, currentPage), lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      total,
      per_page: perPage,
    };
  }, [hasActiveFilters, pagination, filteredOrders.length, perPage, currentPage]);

  const displayedOrders = useMemo(() => {
    if (!hasActiveFilters) return orders;
    const start = (effectivePagination.current_page - 1) * perPage;
    return filteredOrders.slice(start, start + perPage);
  }, [
    hasActiveFilters,
    orders,
    filteredOrders,
    effectivePagination.current_page,
    perPage,
  ]);

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    setAllLoaded(false);
    allLoadedRef.current = false;
    fetchOrders(true, true);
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

  const handleIssueSuccess = (issuedInvoice, updatedOrder, originalOrder) => {
    setIsIssueOpen(false);
    setIssueTarget(null);
    setAllLoaded(false);
    allLoadedRef.current = false;

    const targetId = updatedOrder?.id ?? originalOrder?.id;
    const patchOrder = (ord) => {
      if (String(ord.id) !== String(targetId)) return ord;
      return {
        ...ord,
        ...(updatedOrder || {}),
        status: updatedOrder?.status || "invoiced",
        invoice_id:
          updatedOrder?.invoice_id ?? issuedInvoice?.id ?? ord.invoice_id,
        invoice: issuedInvoice || updatedOrder?.invoice || ord.invoice,
      };
    };

    setOrders((prev) => prev.map(patchOrder));
    setAllOrders((prev) => prev.map(patchOrder));

    if (selectedOrder?.id && String(selectedOrder.id) === String(targetId)) {
      setSelectedOrder(patchOrder);
      setDetailsRefreshKey((k) => k + 1);
    }

    showToast(t("cashierDeliveryOrdersPage.issueSuccess"), "success");

    if (issuedInvoice?.id) {
      setIsDetailsOpen(false);
      setSelectedInvoice(issuedInvoice);
      setIsInvoiceDetailsOpen(true);
    }

    fetchOrders(true, true);
  };

  const handleCollectSuccess = (updatedInvoice) => {
    setIsCollectOpen(false);
    setCollectTarget(null);

    if (updatedInvoice?.id) {
      if (
        selectedInvoice?.id &&
        String(selectedInvoice.id) === String(updatedInvoice.id)
      ) {
        setSelectedInvoice((prev) => ({ ...prev, ...updatedInvoice }));
        setInvoiceRefreshKey((k) => k + 1);
      }

      if (updatedInvoice.delivery_order) {
        const dOrder = updatedInvoice.delivery_order;
        const patchLinked = (ord) =>
          String(ord.id) === String(dOrder.id)
            ? { ...ord, ...dOrder, invoice: updatedInvoice }
            : ord;
        setOrders((prev) => prev.map(patchLinked));
        setAllOrders((prev) => prev.map(patchLinked));
      }
    }

    showToast(t("cashierInvoicesPage.collectSuccess"), "success");
    fetchOrders(true, true);
  };

  return (
    <div
      className="delivery-orders-container cashier-delivery-orders-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <CashierToast toast={toast} isRTL={isRTL} />

      {/* Header */}
      <div className="delivery-header">
        <div className="delivery-header-title-area">
          <h1 className="dashboard-page-title">
            {t("cashierDeliveryOrdersPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("cashierDeliveryOrdersPage.subtitle")}
          </p>
        </div>

        <div className="cashier-delivery-header-actions">
          <Link
            to="/cashier-dashboard/invoices"
            className="add-employee-primary-btn cashier-header-nav-btn"
          >
            <FiCreditCard size={17} />
            <span>{t("cashierDeliveryOrdersPage.goToInvoices")}</span>
            {isRTL ? <FiArrowLeft size={15} /> : <FiArrowRight size={15} />}
          </Link>
        </div>
      </div>

      {/* Search & Status Filter Controls (matches Admin DeliveryOrders & Pharmacist styling) */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={16} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("cashierDeliveryOrdersPage.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="delivery-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t("cashierDeliveryOrdersPage.filterByStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">
              {t("cashierDeliveryOrdersPage.allStatuses")}
            </option>
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                {getDeliveryOrderStatusMeta(st, t).label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("cashierDeliveryOrdersPage.refresh")}
            aria-label={t("cashierDeliveryOrdersPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("cashierDeliveryOrdersPage.refresh")}</span>
          </button>
        </div>
      </div>

      {hasActiveFilters && !isLoading && !isRefreshing && !error && (
        <div className="cashier-filter-scope-note">
          <FiInfo size={14} />
          <span>{t("cashierDeliveryOrdersPage.allPagesFilterNote")}</span>
        </div>
      )}

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("cashierDeliveryOrdersPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchOrders(false, true)}
          >
            {t("cashierDeliveryOrdersPage.retry")}
          </button>
        </div>
      ) : sourceOrders.length === 0 && !hasActiveFilters ? (
        <div className="empty-state-card">
          <FiTruck size={44} className="empty-icon-svg" />
          <h3>{t("cashierDeliveryOrdersPage.emptyTitle")}</h3>
          <p>{t("cashierDeliveryOrdersPage.emptySubtitle")}</p>
        </div>
      ) : displayedOrders.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("cashierDeliveryOrdersPage.noResultsTitle")}</h3>
          <p>{t("cashierDeliveryOrdersPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={handleClearFilters}
          >
            {t("cashierDeliveryOrdersPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <CashierDeliveryOrdersTable
            orders={displayedOrders}
            onViewDetails={(ord) => {
              setSelectedOrder(ord);
              setIsDetailsOpen(true);
            }}
            onIssueInvoice={(ord) => {
              setIssueTarget(ord);
              setIsIssueOpen(true);
            }}
            onViewIssuedInvoice={(inv) => {
              setSelectedInvoice(inv);
              setIsInvoiceDetailsOpen(true);
            }}
            language={language}
          />

          <CashierDeliveryOrderCardMobile
            orders={displayedOrders}
            onViewDetails={(ord) => {
              setSelectedOrder(ord);
              setIsDetailsOpen(true);
            }}
            onIssueInvoice={(ord) => {
              setIssueTarget(ord);
              setIsIssueOpen(true);
            }}
            onViewIssuedInvoice={(inv) => {
              setSelectedInvoice(inv);
              setIsInvoiceDetailsOpen(true);
            }}
            language={language}
          />

          {/* Real Backend Pagination */}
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
                <span>{t("cashierDeliveryOrdersPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("cashierDeliveryOrdersPage.paginationInfo")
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
                <span>{t("cashierDeliveryOrdersPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Delivery Order Details Modal */}
      {isDetailsOpen && selectedOrder && (
        <CashierDeliveryOrderDetailsModal
          order={selectedOrder}
          isOpen={isDetailsOpen}
          refreshKey={detailsRefreshKey}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedOrder(null);
          }}
          onIssueInvoice={(ord) => {
            setIssueTarget(ord);
            setIsIssueOpen(true);
          }}
          onViewIssuedInvoice={(inv) => {
            setIsDetailsOpen(false);
            setSelectedInvoice(inv);
            setIsInvoiceDetailsOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {/* Issue Delivery Invoice Confirmation Modal */}
      {isIssueOpen && issueTarget && (
        <IssueDeliveryInvoiceModal
          order={issueTarget}
          isOpen={isIssueOpen}
          onClose={() => {
            setIsIssueOpen(false);
            setIssueTarget(null);
          }}
          onSuccess={handleIssueSuccess}
          token={token}
          language={language}
        />
      )}

      {/* Issued Invoice Details Modal (with direct Collect Payment flow) */}
      {isInvoiceDetailsOpen && selectedInvoice && (
        <CashierInvoiceDetailsModal
          invoice={selectedInvoice}
          isOpen={isInvoiceDetailsOpen}
          refreshKey={invoiceRefreshKey}
          onClose={() => {
            setIsInvoiceDetailsOpen(false);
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
    </div>
  );
}
