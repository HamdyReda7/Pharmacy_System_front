import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiCreditCard,
  FiDollarSign,
  FiFilePlus,
  FiFileText,
  FiRefreshCw,
  FiRotateCcw,
  FiTrendingDown,
  FiTrendingUp,
  FiTruck,
  FiUser,
} from "react-icons/fi";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { getTranslatedRoleLabel } from "../../../utils/roleRedirect";
import { cashierDashboardService } from "../../../services/cashierDashboardService";
import { cashierInvoiceService } from "../../../services/cashierInvoiceService";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "../admin/DeliveryOrders/deliveryOrderHelpers";
import {
  canIssueDeliveryOrderInvoice,
  filterIssuableDeliveryOrders,
} from "./Invoices/cashierInvoiceHelpers";
import CashierToast from "./components/CashierToast";
import IssueDeliveryInvoiceModal from "./DeliveryOrders/IssueDeliveryInvoiceModal";
import {
  CASHIER_DASHBOARD_PERIODS,
  computeCashierPeriodMetrics,
  validateCustomDateRange,
} from "./cashierDashboardHelpers";
import "./DeliveryOrders/CashierDeliveryOrders.css";
import "./CashierDashboard.css";

const MAX_PENDING_DELIVERY_ORDERS = 5;

const PERIOD_OPTIONS = [
  { key: CASHIER_DASHBOARD_PERIODS.TODAY, labelKey: "cashierDashboard.periodToday" },
  { key: CASHIER_DASHBOARD_PERIODS.WEEK, labelKey: "cashierDashboard.periodWeek" },
  { key: CASHIER_DASHBOARD_PERIODS.MONTH, labelKey: "cashierDashboard.periodMonth" },
];

export default function CashierDashboard() {
  const { user, token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const currency = t("orders.currency");

  const [selectedPeriod, setSelectedPeriod] = useState(
    CASHIER_DASHBOARD_PERIODS.TODAY
  );
  const [fromDateInput, setFromDateInput] = useState("");
  const [toDateInput, setToDateInput] = useState("");
  const [appliedCustomRange, setAppliedCustomRange] = useState(null);
  const [dateRangeError, setDateRangeError] = useState("");
  const [rawData, setRawData] = useState({ invoices: [], salesReturns: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [deliveryOrders, setDeliveryOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [issueTarget, setIssueTarget] = useState(null);
  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const requestSeqRef = useRef(0);
  const ordersSeqRef = useRef(0);
  const languageRef = useRef(language);

  const showToast = (message, type = "success") => {
    clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const rawRole =
    user?.role ||
    (Array.isArray(user?.roles)
      ? user.roles[0]?.name || user.roles[0]
      : "cashier");
  const roleLabel = getTranslatedRoleLabel(rawRole || "cashier", t);
  const ArrowIcon = isRTL ? FiArrowLeft : FiArrowRight;

  const loadStats = useCallback(
    async (isRefresh = false) => {
      const seq = ++requestSeqRef.current;
      if (!token) {
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const result = await cashierDashboardService.getCashierDashboardData(
          token,
          languageRef.current
        );
        if (seq !== requestSeqRef.current) return;
        setRawData(result);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        console.error("Failed to load cashier dashboard statistics:", err);
        setError(
          err?.response?.data?.message ||
            t("cashierDashboard.errorDesc")
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [token, t]
  );

  const loadDeliveryOrders = useCallback(
    async (silent = false) => {
      const seq = ++ordersSeqRef.current;
      if (!token) {
        setDeliveryOrders([]);
        setOrdersLoading(false);
        return;
      }

      if (!silent) setOrdersLoading(true);
      setOrdersError("");

      try {
        const res = await cashierInvoiceService.getAllDeliveryOrders(
          token,
          languageRef.current
        );
        if (seq !== ordersSeqRef.current) return;
        const list = Array.isArray(res?.orders) ? res.orders : [];
        setDeliveryOrders(list);
      } catch (err) {
        if (seq !== ordersSeqRef.current) return;
        console.error("Failed to load cashier delivery orders:", err);
        setOrdersError(
          err?.response?.data?.message ||
            t("cashierDashboard.pendingOrdersError")
        );
      } finally {
        if (seq === ordersSeqRef.current) {
          setOrdersLoading(false);
        }
      }
    },
    [token, t]
  );

  useEffect(() => {
    const p = Promise.resolve().then(() => {
      loadStats(false);
      loadDeliveryOrders(false);
    });
    return () => {
      void p;
    };
  }, [loadStats, loadDeliveryOrders]);

  const pendingDeliveryOrders = useMemo(() => {
    const issuable = filterIssuableDeliveryOrders(deliveryOrders);
    return [...issuable].sort((a, b) => {
      const ta = new Date(a?.created_at || 0).getTime() || 0;
      const tb = new Date(b?.created_at || 0).getTime() || 0;
      if (tb !== ta) return tb - ta;
      return (Number(b?.id) || 0) - (Number(a?.id) || 0);
    });
  }, [deliveryOrders]);

  const latestPendingOrders = useMemo(
    () => pendingDeliveryOrders.slice(0, MAX_PENDING_DELIVERY_ORDERS),
    [pendingDeliveryOrders]
  );

  const handleOpenIssueModal = (order) => {
    if (!canIssueDeliveryOrderInvoice(order)) return;
    setIssueTarget(order);
    setIsIssueOpen(true);
  };

  const handleIssueSuccess = (issuedInvoice, updatedOrder, originalOrder) => {
    setIsIssueOpen(false);
    setIssueTarget(null);

    const targetId = updatedOrder?.id ?? originalOrder?.id;
    setDeliveryOrders((prev) =>
      prev.map((ord) => {
        if (String(ord.id) !== String(targetId)) return ord;
        return {
          ...ord,
          ...(updatedOrder || {}),
          status: updatedOrder?.status || "invoiced",
          invoice_id:
            updatedOrder?.invoice_id ?? issuedInvoice?.id ?? ord.invoice_id,
          invoice: issuedInvoice || updatedOrder?.invoice || ord.invoice,
        };
      })
    );

    showToast(t("cashierDeliveryOrdersPage.issueSuccess"), "success");
    loadDeliveryOrders(true);
    loadStats(true);
  };

  const metrics = useMemo(
    () =>
      computeCashierPeriodMetrics({
        invoices: rawData.invoices,
        salesReturns: rawData.salesReturns,
        period: selectedPeriod,
        customRange: appliedCustomRange,
        currentUser: user,
      }),
    [rawData.invoices, rawData.salesReturns, selectedPeriod, appliedCustomRange, user]
  );

  const handleSelectPreset = (periodKey) => {
    setSelectedPeriod(periodKey);
    setDateRangeError("");
    setFromDateInput("");
    setToDateInput("");
    setAppliedCustomRange(null);
  };

  const handleDateRangeChange = (nextFrom, nextTo) => {
    setFromDateInput(nextFrom);
    setToDateInput(nextTo);

    if (!nextFrom && !nextTo) {
      setDateRangeError("");
      setAppliedCustomRange(null);
      if (selectedPeriod === CASHIER_DASHBOARD_PERIODS.CUSTOM) {
        setSelectedPeriod(CASHIER_DASHBOARD_PERIODS.TODAY);
      }
      return;
    }

    if (!nextFrom || !nextTo) {
      setDateRangeError("");
      return;
    }

    const validation = validateCustomDateRange(nextFrom, nextTo);
    if (!validation.valid) {
      setDateRangeError(t(`cashierDashboard.${validation.errorKey}`));
      return;
    }

    setDateRangeError("");
    setAppliedCustomRange({
      fromDate: validation.fromDate,
      toDate: validation.toDate,
    });
    setSelectedPeriod(CASHIER_DASHBOARD_PERIODS.CUSTOM);
  };

  const formatMoney = (val) => {
    const num = Number(val) || 0;
    return `${num.toFixed(2)} ${currency}`;
  };

  const formatShortDate = (ts) => {
    if (!ts) return "";
    try {
      return new Date(ts).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "";
    }
  };

  const periodRangeText = useMemo(() => {
    const startLabel = formatShortDate(metrics.bounds?.start);
    const endLabel = formatShortDate(metrics.bounds?.end);
    if (!startLabel || !endLabel) return "";
    if (startLabel === endLabel) return startLabel;
    return `${startLabel} — ${endLabel}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.bounds?.start, metrics.bounds?.end, isRTL]);

  return (
    <div
      className="cashier-home-container dashboard-home"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Welcome Card matching Admin & Pharmacist styling */}
      <section className="cashier-welcome-card">
        <div className="cashier-welcome-main cashier-home-header-text">
          <h1 className="dashboard-page-title">
            {t("cashierDashboard.welcomeTitle")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("cashierDashboard.welcomeSubtitle")}
          </p>
          <div className="cashier-account-meta-pill">
            <FiUser size={14} />
            <span>{user?.name || "—"}</span>
            <span>•</span>
            <span>{roleLabel}</span>
          </div>
        </div>

        <Link
          to="/cashier-dashboard/invoices?action=create"
          className="cashier-quick-link-btn"
        >
          <FiFilePlus size={16} />
          <span>{t("cashierInvoicesPage.createDirectInvoice")}</span>
        </Link>
      </section>

      {/* Period Filter Bar matching Admin Dashboard */}
      <section className="dashboard-section-block cashier-stats-section">
        <div className="cashier-stats-header">
          <h2 className="dashboard-section-heading">
            {t("cashierDashboard.statsTitle")}
          </h2>
          {periodRangeText && (
            <span className="cashier-period-range">
              <FiCalendar size={14} />
              {selectedPeriod === CASHIER_DASHBOARD_PERIODS.CUSTOM && (
                <strong>{t("cashierDashboard.customPeriodLabel")}:</strong>
              )}
              <span>{periodRangeText}</span>
            </span>
          )}
        </div>

        <div className="controls-row dashboard-filter-bar cashier-filter-bar">
          <div className="cashier-filter-single-row">
            {/* 1. From Date, 2. To Date (auto-applies when both dates are set) */}
            <div
              className="cashier-custom-range-group"
              role="group"
              aria-label={t("cashierDashboard.periodRangeLabel")}
            >
              <label className="dashboard-date-field">
                <span className="date-label">
                  <FiCalendar size={14} />
                  <span>{t("cashierDashboard.fromDate")}</span>
                </span>
                <input
                  type="date"
                  className="date-input"
                  value={fromDateInput}
                  max={toDateInput || undefined}
                  disabled={loading || refreshing}
                  onChange={(e) =>
                    handleDateRangeChange(e.target.value, toDateInput)
                  }
                />
              </label>

              <label className="dashboard-date-field">
                <span className="date-label">
                  <FiCalendar size={14} />
                  <span>{t("cashierDashboard.toDate")}</span>
                </span>
                <input
                  type="date"
                  className="date-input"
                  value={toDateInput}
                  min={fromDateInput || undefined}
                  disabled={loading || refreshing}
                  onChange={(e) =>
                    handleDateRangeChange(fromDateInput, e.target.value)
                  }
                />
              </label>
            </div>

            {/* 3. Today, 4. This Week, 5. This Month */}
            <div
              className="dashboard-date-controls cashier-preset-controls"
              role="group"
              aria-label={t("cashierDashboard.periodRangeLabel")}
            >
              {PERIOD_OPTIONS.map((opt) => {
                const isActive = selectedPeriod === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className={`dashboard-preset-btn ${isActive ? "active" : ""}`}
                    aria-pressed={isActive}
                    disabled={loading || refreshing}
                    onClick={() => handleSelectPreset(opt.key)}
                  >
                    {t(opt.labelKey)}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="dashboard-refresh-btn"
              onClick={() => {
                loadStats(true);
                loadDeliveryOrders(false);
              }}
              disabled={loading || refreshing}
            >
              <FiRefreshCw
                size={15}
                className={loading || refreshing ? "animate-spin" : ""}
              />
              <span>{t("cashierDashboard.refresh")}</span>
            </button>
          </div>

          {dateRangeError && (
            <p className="cashier-date-range-error" role="alert">
              <FiAlertCircle size={14} />
              <span>{dateRangeError}</span>
            </p>
          )}
        </div>

        {/* Loading State (exact Admin Dashboard loading overlay) */}
        {(loading || refreshing) && (
          <div className="dashboard-loading-overlay">
            <FiActivity size={48} className="loading-icon animate-spin" />
            <p>{t("cashierDashboard.loadingStats")}</p>
          </div>
        )}

        {/* Error State (no fake zeros shown) */}
        {!loading && !refreshing && error && (
          <div className="cashier-stats-error-card" role="alert">
            <div className="cashier-stats-error-icon">
              <FiAlertCircle size={26} />
            </div>
            <div className="cashier-stats-error-body">
              <h3>{t("cashierDashboard.errorTitle")}</h3>
              <p>{error}</p>
            </div>
            <button
              type="button"
              className="dashboard-preset-btn active"
              onClick={() => loadStats(false)}
            >
              {t("cashierDashboard.retry")}
            </button>
          </div>
        )}

        {/* Statistics Cards */}
        {!loading && !refreshing && !error && (
          <div className="cashier-stats-grid">
            {/* 1. Sales Invoices Count */}
            <div className="stat-card cashier-stat-card">
              <div className="stat-icon-wrapper purchases">
                <FiFileText />
              </div>
              <div className="stat-info">
                <span className="stat-label">
                  {t("cashierDashboard.salesInvoicesCount")}
                </span>
                <span className="stat-value">{metrics.invoicesCount}</span>
                <span className="stat-sub">
                  {t("cashierDashboard.activeInvoicesHint")}
                </span>
              </div>
            </div>

            {/* 2. Gross Sales */}
            <div className="stat-card cashier-stat-card">
              <div className="stat-icon-wrapper sales">
                <FiDollarSign />
              </div>
              <div className="stat-info">
                <span className="stat-label">
                  {t("cashierDashboard.grossSales")}
                </span>
                <span className="stat-value">
                  {formatMoney(metrics.grossSales)}
                </span>
                <span className="stat-sub">
                  {t("cashierDashboard.paidLabel")}:{" "}
                  {formatMoney(metrics.totalPaid)}
                </span>
              </div>
            </div>

            {/* 3. Sales Returns Count */}
            <div className="stat-card cashier-stat-card">
              <div className="stat-icon-wrapper returns">
                <FiRotateCcw />
              </div>
              <div className="stat-info">
                <span className="stat-label">
                  {t("cashierDashboard.returnsCount")}
                </span>
                <span className="stat-value">{metrics.returnsCount}</span>
                <span className="stat-sub">
                  {metrics.totalReturnedUnits}{" "}
                  {t("cashierDashboard.returnedUnitsLabel")}
                </span>
              </div>
            </div>

            {/* 4. Total Returns Value */}
            <div className="stat-card cashier-stat-card">
              <div className="stat-icon-wrapper loss">
                <FiTrendingDown />
              </div>
              <div className="stat-info">
                <span className="stat-label">
                  {t("cashierDashboard.returnsValue")}
                </span>
                <span className="stat-value">
                  {formatMoney(metrics.approvedReturnsRefund)}
                </span>
                {metrics.hasUnlinkedReturns && (
                  <span className="stat-sub warning-sub">
                    {t("cashierDashboard.unlinkedReturnsHint").replace(
                      "{count}",
                      String(metrics.unlinkedReturnsCount)
                    )}
                  </span>
                )}
              </div>
            </div>

            {/* 5. Net Sales */}
            <div className="stat-card cashier-stat-card cashier-stat-card-highlight">
              <div
                className={`stat-icon-wrapper ${
                  metrics.netSales >= 0 ? "profit" : "loss"
                }`}
              >
                <FiTrendingUp />
              </div>
              <div className="stat-info">
                <span className="stat-label">
                  {t("cashierDashboard.netSales")}
                </span>
                <span
                  className={`stat-value ${
                    metrics.netSales >= 0 ? "profit-text" : "loss-text"
                  }`}
                >
                  {formatMoney(metrics.netSales)}
                </span>
                <span className="stat-sub">
                  {t("cashierDashboard.netSalesFormula")}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Pending Delivery Orders Needing Invoice Section */}
      <section
        className="dashboard-section-block cashier-pending-section"
        aria-label={t("cashierDashboard.pendingDeliveryTitle")}
      >
        <div className="cashier-pending-header">
          <div className="cashier-pending-heading-group">
            <div className="cashier-pending-title-row">
              <h2 className="dashboard-section-heading">
                {t("cashierDashboard.pendingDeliveryTitle")}
              </h2>
              {!ordersLoading && !ordersError && pendingDeliveryOrders.length > 0 && (
                <span className="cashier-pending-count-pill">
                  {t("cashierDashboard.pendingDeliveryCount").replace(
                    "{count}",
                    String(pendingDeliveryOrders.length)
                  )}
                </span>
              )}
            </div>
            <p className="cashier-pending-subtitle">
              {t("cashierDashboard.pendingDeliverySubtitle")}
            </p>
          </div>

          <Link
            to="/cashier-dashboard/delivery-orders"
            className="cashier-pending-view-all-link"
          >
            <span>{t("cashierDashboard.viewAllDeliveryOrders")}</span>
            <ArrowIcon size={15} />
          </Link>
        </div>

        <div className="cashier-pending-card">
          {ordersLoading && (
            <div className="cashier-pending-state">
              <FiActivity size={28} className="loading-icon animate-spin" />
              <p>{t("cashierDashboard.loadingPendingOrders")}</p>
            </div>
          )}

          {!ordersLoading && ordersError && (
            <div className="cashier-stats-error-card" role="alert">
              <div className="cashier-stats-error-icon">
                <FiAlertCircle size={24} />
              </div>
              <div className="cashier-stats-error-body">
                <h3>{t("cashierDashboard.pendingOrdersError")}</h3>
                <p>{ordersError}</p>
              </div>
              <button
                type="button"
                className="dashboard-preset-btn active"
                onClick={() => loadDeliveryOrders(false)}
              >
                {t("cashierDashboard.retry")}
              </button>
            </div>
          )}

          {!ordersLoading && !ordersError && latestPendingOrders.length === 0 && (
            <div className="cashier-pending-empty">
              <span className="cashier-pending-empty-icon" aria-hidden="true">
                <FiCheckCircle size={28} />
              </span>
              <h3>{t("cashierDashboard.emptyPendingTitle")}</h3>
              <p>{t("cashierDashboard.emptyPendingDesc")}</p>
            </div>
          )}

          {!ordersLoading && !ordersError && latestPendingOrders.length > 0 && (
            <>
              {/* Desktop Table View */}
              <div className="cashier-pending-table-wrap">
                <table className="cashier-pending-table">
                  <thead>
                    <tr>
                      <th>{t("cashierDashboard.colOrderNumber")}</th>
                      <th>{t("cashierDashboard.colCustomer")}</th>
                      <th>{t("cashierDashboard.colDate")}</th>
                      <th>{t("cashierDashboard.colTotal")}</th>
                      <th>{t("cashierDashboard.colOrderStatus")}</th>
                      <th>{t("cashierDashboard.colInvoiceStatus")}</th>
                      <th>{t("cashierDashboard.colAction")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestPendingOrders.map((order) => {
                      const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
                      const customerName =
                        order.customer_name || order.customer?.name || "—";
                      return (
                        <tr key={order.id}>
                          <td>
                            <span className="cashier-pending-order-num" dir="ltr">
                              {order.order_number || `#${order.id}`}
                            </span>
                          </td>
                          <td className="cashier-pending-customer">{customerName}</td>
                          <td className="cashier-pending-nowrap">
                            {formatDeliveryOrderDate(order.created_at, isRTL, true)}
                          </td>
                          <td className="cashier-pending-amount">
                            {formatDeliveryOrderMoney(order.total_amount, currency)}
                          </td>
                          <td>
                            <span
                              className={`delivery-status-badge ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td>
                            <span className="cashier-needs-invoice-badge">
                              <FiAlertCircle size={13} aria-hidden="true" />
                              <span>{t("cashierDashboard.needsInvoiceBadge")}</span>
                            </span>
                          </td>
                          <td className="cashier-pending-nowrap">
                            <button
                              type="button"
                              className="cashier-issue-inline-btn"
                              onClick={() => handleOpenIssueModal(order)}
                            >
                              <FiFilePlus size={14} aria-hidden="true" />
                              <span>{t("cashierDashboard.createInvoiceAction")}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet Card View */}
              <div className="cashier-pending-mobile-list">
                {latestPendingOrders.map((order) => {
                  const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
                  const customerName =
                    order.customer_name || order.customer?.name || "—";
                  return (
                    <article key={order.id} className="cashier-pending-mobile-card">
                      <div className="cashier-pending-mobile-top">
                        <span className="cashier-pending-order-num" dir="ltr">
                          {order.order_number || `#${order.id}`}
                        </span>
                        <span className="cashier-needs-invoice-badge">
                          <FiAlertCircle size={13} aria-hidden="true" />
                          <span>{t("cashierDashboard.needsInvoiceBadge")}</span>
                        </span>
                      </div>

                      <div className="cashier-pending-mobile-grid">
                        <div>
                          <span className="cashier-pending-meta-label">
                            {t("cashierDashboard.colCustomer")}
                          </span>
                          <span className="cashier-pending-meta-value">
                            {customerName}
                          </span>
                        </div>
                        <div>
                          <span className="cashier-pending-meta-label">
                            {t("cashierDashboard.colTotal")}
                          </span>
                          <span className="cashier-pending-amount">
                            {formatDeliveryOrderMoney(order.total_amount, currency)}
                          </span>
                        </div>
                        <div>
                          <span className="cashier-pending-meta-label">
                            {t("cashierDashboard.colDate")}
                          </span>
                          <span className="cashier-pending-meta-value">
                            {formatDeliveryOrderDate(order.created_at, isRTL, true)}
                          </span>
                        </div>
                        <div>
                          <span className="cashier-pending-meta-label">
                            {t("cashierDashboard.colOrderStatus")}
                          </span>
                          <span
                            className={`delivery-status-badge ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="cashier-issue-inline-btn is-full"
                        onClick={() => handleOpenIssueModal(order)}
                      >
                        <FiFilePlus size={15} aria-hidden="true" />
                        <span>{t("cashierDashboard.createInvoiceAction")}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Quick Actions to Cashier Invoices (Offline & Delivery Collections) */}
      <section className="cashier-quick-grid">
        <div className="cashier-quick-card">
          <div className="cashier-quick-card-top">
            <div className="stat-icon-wrapper purchases">
              <FiCreditCard size={22} />
            </div>
            <div className="cashier-action-card-body">
              <h3>{t("cashierDashboard.invoicesCardTitle")}</h3>
              <p>{t("cashierDashboard.invoicesCardSubtitle")}</p>
            </div>
          </div>

          <Link
            to="/cashier-dashboard/invoices"
            className="cashier-quick-link-btn is-secondary"
          >
            <span>{t("cashierDashboard.openInvoices")}</span>
            <ArrowIcon size={15} />
          </Link>
        </div>

        <div className="cashier-quick-card">
          <div className="cashier-quick-card-top">
            <div className="stat-icon-wrapper orders">
              <FiTruck size={22} />
            </div>
            <div className="cashier-action-card-body">
              <h3>{t("cashierDashboard.deliveryCollectionsCardTitle")}</h3>
              <p>{t("cashierDashboard.deliveryCollectionsCardSubtitle")}</p>
            </div>
          </div>

          <Link
            to="/cashier-dashboard/delivery-orders"
            className="cashier-quick-link-btn is-secondary"
          >
            <span>{t("cashierDashboard.viewDeliveryInvoices")}</span>
            <ArrowIcon size={15} />
          </Link>
        </div>
      </section>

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

      <CashierToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
