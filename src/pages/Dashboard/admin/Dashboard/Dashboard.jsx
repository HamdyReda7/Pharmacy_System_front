import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { dashboardService } from "../../../../services/dashboardService";
import {
  FiActivity,
  FiAlertTriangle,
  FiPackage,
  FiFolder,
  FiUsers,
  FiUserCheck,
  FiTruck,
  FiShoppingBag,
  FiClipboard,
  FiTrendingUp,
  FiTrendingDown,
  FiDollarSign,
  FiFileText,
  FiRotateCcw,
  FiCalendar,
  FiRefreshCw,
  FiX,
} from "react-icons/fi";
import {
  buildBatchesCostLookup,
  computeDashboardFinancialMetrics,
  getCurrentMonthValue,
  getCurrentWeekDateRange,
  getDateRangeBounds,
  getLocalTodayValue,
  isWithinRange,
  resolveInvoiceNetSales,
} from "./dashboardProfitHelpers";
import {
  computeOrderStats,
  computePrescriptionStats,
} from "../../pharmacist/pharmacistDashboardHelpers";
import PharmacistDashboardCharts from "../../pharmacist/components/PharmacistDashboardCharts";
import "../Dashboard.css";

export default function Dashboard() {
  const { token, user } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const currency = t("orders.currency");

  const [data, setData] = useState({
    totals: {
      products: 0,
      categories: 0,
      customers: 0,
      employees: 0,
      suppliers: 0,
      orders: 0,
      prescriptions: 0,
    },
    orders: [],
    storeOrders: [],
    prescriptions: [],
    invoices: [],
    purchases: [],
    salesReturns: [],
    batches: [],
    stockMovements: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Period Filter States (defaults to Today)
  const [selectedMonth, setSelectedMonth] = useState("");
  const [fromDate, setFromDate] = useState(() => getLocalTodayValue());
  const [toDate, setToDate] = useState(() => getLocalTodayValue());
  const [activeTab, setActiveTab] = useState("purchases"); // "purchases" | "sales" | "returns"

  const userRole = user?.role;

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (!token) {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const result = await dashboardService.getDashboardData(
          token,
          userRole,
          language
        );
        setData(result);
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, userRole, language]
  );

  useEffect(() => {
    const timer = Promise.resolve().then(() => loadDashboard(false));
    return () => {
      void timer;
    };
  }, [loadDashboard]);

  const { start, end } = useMemo(
    () => getDateRangeBounds(selectedMonth, fromDate, toDate),
    [selectedMonth, fromDate, toDate]
  );

  // Filter datasets by selected month or custom date range
  const filteredInvoices = useMemo(
    () =>
      (data.invoices || []).filter((inv) =>
        isWithinRange(inv.issued_at || inv.created_at, start, end)
      ),
    [data.invoices, start, end]
  );

  const filteredPurchases = useMemo(
    () =>
      (data.purchases || []).filter((p) =>
        isWithinRange(p.confirmed_at || p.created_at, start, end)
      ),
    [data.purchases, start, end]
  );

  const filteredReturns = useMemo(
    () =>
      (data.salesReturns || []).filter((r) =>
        isWithinRange(r.created_at, start, end)
      ),
    [data.salesReturns, start, end]
  );

  const batchesLookup = useMemo(
    () => buildBatchesCostLookup(data.batches),
    [data.batches]
  );

  // Financial Metrics for the selected period (real batch COGS, excludes cancelled invoices)
  const financialMetrics = useMemo(
    () =>
      computeDashboardFinancialMetrics({
        invoices: filteredInvoices,
        purchases: filteredPurchases,
        salesReturns: filteredReturns,
        batchesLookup,
        stockMovements: data.stockMovements,
      }),
    [filteredInvoices, filteredPurchases, filteredReturns, batchesLookup, data.stockMovements]
  );

  const activeSalesInvoices = financialMetrics.activeInvoices;

  const filteredStoreOrders = useMemo(
    () =>
      (data.storeOrders || []).filter((ord) =>
        isWithinRange(ord.created_at, start, end)
      ),
    [data.storeOrders, start, end]
  );

  const orderStats = useMemo(
    () => computeOrderStats(filteredStoreOrders),
    [filteredStoreOrders]
  );

  const prescriptionStats = useMemo(
    () => computePrescriptionStats(data.prescriptions),
    [data.prescriptions]
  );

  // Purchased products breakdown (flattened from purchase items if present)
  const purchasedItemsList = useMemo(() => {
    const rows = [];
    filteredPurchases.forEach((p) => {
      const items = Array.isArray(p.items) ? p.items : [];
      items.forEach((item, idx) => {
        const name = isRTL
          ? item.product?.name_ar ||
            item.product_name ||
            item.product?.name_en ||
            "—"
          : item.product?.name_en ||
            item.product_name ||
            item.product?.name_ar ||
            "—";
        rows.push({
          key: `${p.id}-${item.id ?? idx}`,
          invoiceNumber: p.invoice_number || `#${p.id}`,
          supplierName: p.supplier?.name || "—",
          productName: name,
          quantity: Number(item.quantity) || 0,
          unitCost: Number(item.unit_cost) || 0,
          lineTotal:
            Number(item.line_total) ||
            (Number(item.quantity) || 0) * (Number(item.unit_cost) || 0),
          date: p.confirmed_at || p.created_at,
        });
      });
    });
    return rows;
  }, [filteredPurchases, isRTL]);

  // Sold products breakdown (aggregated from active non-cancelled invoice items)
  const soldProductsList = useMemo(() => {
    const map = {};
    activeSalesInvoices.forEach((inv) => {
      const items = Array.isArray(inv.items) ? inv.items : [];
      items.forEach((item) => {
        const key = item.product_id ?? item.barcode ?? item.product_name;
        if (!key) return;
        const name =
          item.product_name ||
          (isRTL
            ? item.product?.name_ar || item.product?.name_en
            : item.product?.name_en || item.product?.name_ar) ||
          "—";
        if (!map[key]) {
          map[key] = {
            key,
            productName: name,
            barcode: item.barcode || item.product?.barcode || "—",
            quantity: 0,
            unitPrice: Number(item.unit_price) || 0,
            totalSales: 0,
          };
        }
        map[key].quantity += Number(item.quantity) || 0;
        map[key].totalSales += Number(item.line_total) || 0;
      });
    });
    return Object.values(map).sort((a, b) => b.totalSales - a.totalSales);
  }, [activeSalesInvoices, isRTL]);

  const formatMoney = (val) => {
    const num = Number(val) || 0;
    return `${num.toFixed(2)} ${currency}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      return new Date(dateStr).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const todayValue = getLocalTodayValue();
  const currentWeekRange = getCurrentWeekDateRange();
  const currentMonthValue = getCurrentMonthValue();
  const isTodayActive = Boolean(
    !selectedMonth && fromDate && toDate && fromDate === todayValue && toDate === todayValue
  );
  const isThisWeekActive = Boolean(
    !selectedMonth &&
      fromDate &&
      toDate &&
      fromDate === currentWeekRange.fromDate &&
      toDate === currentWeekRange.toDate
  );
  const isThisMonthActive = Boolean(
    selectedMonth === currentMonthValue && !fromDate && !toDate
  );
  const hasPeriodFilter = Boolean(selectedMonth || fromDate || toDate);

  const handleResetFilters = () => {
    setSelectedMonth("");
    setFromDate("");
    setToDate("");
  };

  return (
    <div className="dashboard-subpage dashboard-home" dir={isRTL ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="dashboard-home-header">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.dashboard")}</h1>
          <p className="dashboard-page-subtitle">{t("dashboard.welcome")}</p>
        </div>
      </div>

      {/* Date & Month Filter Bar */}
      <div className="controls-row dashboard-filter-bar">
        <div className="dashboard-date-controls">
          <label className="dashboard-date-field">
            <span className="date-label">
              <FiCalendar size={14} />
              <span>{t("dashboardPage.filterByMonth")}</span>
            </span>
            <input
              type="month"
              className="date-input"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setFromDate("");
                setToDate("");
              }}
            />
          </label>

          <label className="dashboard-date-field">
            <span className="date-label">{t("dashboardPage.fromDate")}</span>
            <input
              type="date"
              className="date-input"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => {
                setFromDate(e.target.value);
                setSelectedMonth("");
              }}
            />
          </label>

          <label className="dashboard-date-field">
            <span className="date-label">{t("dashboardPage.toDate")}</span>
            <input
              type="date"
              className="date-input"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => {
                setToDate(e.target.value);
                setSelectedMonth("");
              }}
            />
          </label>

          <button
            type="button"
            className={`dashboard-preset-btn ${isTodayActive ? "active" : ""}`}
            aria-pressed={isTodayActive}
            onClick={() => {
              const todayStr = getLocalTodayValue();
              setSelectedMonth("");
              setFromDate(todayStr);
              setToDate(todayStr);
            }}
          >
            {t("dashboardPage.today")}
          </button>

          <button
            type="button"
            className={`dashboard-preset-btn ${isThisWeekActive ? "active" : ""}`}
            aria-pressed={isThisWeekActive}
            onClick={() => {
              const { fromDate: weekStart, toDate: weekEnd } =
                getCurrentWeekDateRange();
              setSelectedMonth("");
              setFromDate(weekStart);
              setToDate(weekEnd);
            }}
          >
            {t("dashboardPage.thisWeek")}
          </button>

          <button
            type="button"
            className={`dashboard-preset-btn ${
              isThisMonthActive ? "active" : ""
            }`}
            aria-pressed={isThisMonthActive}
            onClick={() => {
              setSelectedMonth(getCurrentMonthValue());
              setFromDate("");
              setToDate("");
            }}
          >
            {t("dashboardPage.thisMonth")}
          </button>

          {hasPeriodFilter && (
            <button
              type="button"
              className="dashboard-clear-btn"
              onClick={handleResetFilters}
            >
              <FiX size={14} />
              <span>{t("dashboardPage.allTime")}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          className="dashboard-refresh-btn"
          onClick={() => loadDashboard(true)}
          disabled={loading || refreshing}
        >
          <FiRefreshCw
            size={15}
            className={loading || refreshing ? "animate-spin" : ""}
          />
          <span>{t("dashboardPage.refresh")}</span>
        </button>
      </div>

      {/* Main Content */}
      {loading || refreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("dashboardPage.loading")}</p>
        </div>
      ) : (
        <>
          {/* Financial Overview Cards */}
      <div className="dashboard-section-block">
        <h2 className="dashboard-section-heading">
          {t("dashboardPage.financialOverview")}
        </h2>
        <div className="stats-cards-grid financial-grid">
          <div className="stat-card financial-card">
            <div className="stat-icon-wrapper sales">
              <FiDollarSign />
            </div>
            <div className="stat-info">
              <span className="stat-label">{t("dashboardPage.totalSales")}</span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <>
                  <span className="stat-value">
                    {formatMoney(financialMetrics.totalSales)}
                  </span>
                  <span className="stat-sub">
                    {financialMetrics.invoicesCount}{" "}
                    {t("dashboardPage.invoicesCountLabel")} •{" "}
                    {t("dashboardPage.paidLabel")}:{" "}
                    {formatMoney(financialMetrics.totalPaid)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="stat-card financial-card">
            <div className="stat-icon-wrapper purchases">
              <FiFileText />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalPurchases")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <>
                  <span className="stat-value">
                    {formatMoney(financialMetrics.totalPurchases)}
                  </span>
                  <span className="stat-sub">
                    {financialMetrics.purchasesCount}{" "}
                    {t("dashboardPage.invoicesCountLabel")}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="stat-card financial-card">
            <div
              className={`stat-icon-wrapper ${
                financialMetrics.hasIncompleteCost
                  ? "warning"
                  : financialMetrics.netProfit >= 0
                  ? "profit"
                  : "loss"
              }`}
            >
              {financialMetrics.hasIncompleteCost ? (
                <FiAlertTriangle />
              ) : financialMetrics.netProfit >= 0 ? (
                <FiTrendingUp />
              ) : (
                <FiTrendingDown />
              )}
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.estimatedProfit")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : financialMetrics.hasIncompleteCost ? (
                <>
                  <span className="stat-value warning-text">
                    {t("dashboardPage.incompleteCostTitle")}
                  </span>
                  <span className="stat-sub warning-sub">
                    {financialMetrics.unknownCostUnits > 0
                      ? t("dashboardPage.incompleteCostHint").replace(
                          "{count}",
                          financialMetrics.unknownCostUnits
                        )
                      : t("dashboardPage.incompleteCostInvoicesHint").replace(
                          "{count}",
                          financialMetrics.unknownCostInvoicesCount
                        )}
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={`stat-value ${
                      financialMetrics.netProfit >= 0
                        ? "profit-text"
                        : "loss-text"
                    }`}
                  >
                    {formatMoney(financialMetrics.netProfit)}
                  </span>
                  <span className="stat-sub">
                    {t("dashboardPage.netSalesShort")}:{" "}
                    {formatMoney(financialMetrics.totalSales)} •{" "}
                    {t("dashboardPage.cogsShort")}:{" "}
                    {formatMoney(financialMetrics.totalCogs)}
                  </span>
                  {financialMetrics.unlinkedReturnsCount > 0 && (
                    <span className="stat-sub warning-sub">
                      {t("dashboardPage.unlinkedReturnsHint").replace(
                        "{count}",
                        financialMetrics.unlinkedReturnsCount
                      )}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="stat-card financial-card">
            <div className="stat-icon-wrapper returns">
              <FiRotateCcw />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalReturns")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <>
                  <span className="stat-value">
                    {financialMetrics.returnsCount}
                  </span>
                  <span className="stat-sub">
                    {financialMetrics.totalReturnedUnits}{" "}
                    {t("dashboardPage.returnedUnitsLabel")}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* System Overview Cards */}
      <div className="dashboard-section-block">
        <h2 className="dashboard-section-heading">
          {t("dashboardPage.systemOverview")}
        </h2>
        <div className="stats-cards-grid system-overview-grid">
          <div className="stat-card">
            <div className="stat-icon-wrapper products">
              <FiPackage />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalProducts")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <span className="stat-value">{data.totals.products}</span>
              )}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper categories">
              <FiFolder />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalCategories")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <span className="stat-value">{data.totals.categories}</span>
              )}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper users">
              <FiUsers />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalCustomers")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <span className="stat-value">{data.totals.customers}</span>
              )}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper admins">
              <FiUserCheck />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalEmployees")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <span className="stat-value">{data.totals.employees}</span>
              )}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper suppliers">
              <FiTruck />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalSuppliers")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <span className="stat-value">{data.totals.suppliers}</span>
              )}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper orders">
              <FiShoppingBag />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalOrders")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <span className="stat-value">{data.totals.orders}</span>
              )}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper prescriptions">
              <FiClipboard />
            </div>
            <div className="stat-info">
              <span className="stat-label">
                {t("dashboardPage.totalPrescriptions")}
              </span>
              {loading ? (
                <div className="skeleton-stat-value skeleton-pulse" />
              ) : (
                <span className="stat-value">{data.totals.prescriptions}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Analytics & Charts (reused from Pharmacist Dashboard using Admin API data) */}
      <PharmacistDashboardCharts
        orders={data.orders}
        orderStats={orderStats}
        prescriptionStats={prescriptionStats}
        isRTL={isRTL}
        ordersDistributionTitle={t("dashboardPage.storeOrdersDistributionTitle")}
      />

      {/* Period Breakdown Tabs (Purchases / Sales / Returns) */}
      <div className="dashboard-section-block">
        <div className="dashboard-tabs-row">
          <div className="dashboard-tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "purchases"}
              className={`dashboard-tab-btn ${
                activeTab === "purchases" ? "active" : ""
              }`}
              onClick={() => setActiveTab("purchases")}
            >
              <FiFileText size={15} />
              <span>{t("dashboardPage.purchasesTab")}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "sales"}
              className={`dashboard-tab-btn ${
                activeTab === "sales" ? "active" : ""
              }`}
              onClick={() => setActiveTab("sales")}
            >
              <FiDollarSign size={15} />
              <span>{t("dashboardPage.salesTab")}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "returns"}
              className={`dashboard-tab-btn ${
                activeTab === "returns" ? "active" : ""
              }`}
              onClick={() => setActiveTab("returns")}
            >
              <FiRotateCcw size={15} />
              <span>{t("dashboardPage.returnsTab")}</span>
            </button>
          </div>
        </div>

        <div className="dashboard-table-card">
          {activeTab === "purchases" && (
            <>
              {purchasedItemsList.length > 0 ? (
                <div className="dashboard-table-wrapper">
                  <table className="dashboard-report-table">
                    <thead>
                      <tr>
                        <th>{t("dashboardPage.productName")}</th>
                        <th>{t("dashboardPage.invoiceNumber")}</th>
                        <th>{t("dashboardPage.supplier")}</th>
                        <th>{t("dashboardPage.quantity")}</th>
                        <th>{t("dashboardPage.unitCost")}</th>
                        <th>{t("dashboardPage.totalAmount")}</th>
                        <th>{t("dashboardPage.date")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchasedItemsList.map((row) => (
                        <tr key={row.key}>
                          <td className="bold-cell">{row.productName}</td>
                          <td>
                            <span className="mono-chip" dir="ltr">
                              {row.invoiceNumber}
                            </span>
                          </td>
                          <td>{row.supplierName}</td>
                          <td>{row.quantity}</td>
                          <td>{formatMoney(row.unitCost)}</td>
                          <td className="amount-highlight">
                            {formatMoney(row.lineTotal)}
                          </td>
                          <td>{formatDate(row.date)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : filteredPurchases.length > 0 ? (
                <div className="dashboard-table-wrapper">
                  <table className="dashboard-report-table">
                    <thead>
                      <tr>
                        <th>{t("dashboardPage.invoiceNumber")}</th>
                        <th>{t("dashboardPage.supplier")}</th>
                        <th>{t("dashboardPage.totalAmount")}</th>
                        <th>{t("dashboardPage.status")}</th>
                        <th>{t("dashboardPage.date")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPurchases.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <span className="mono-chip" dir="ltr">
                              {p.invoice_number || `#${p.id}`}
                            </span>
                          </td>
                          <td>{p.supplier?.name || "—"}</td>
                          <td className="amount-highlight">
                            {formatMoney(p.total_amount)}
                          </td>
                          <td>{p.status || "—"}</td>
                          <td>{formatDate(p.confirmed_at || p.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="dashboard-empty-msg">
                  {t("dashboardPage.noPurchasesInPeriod")}
                </p>
              )}
            </>
          )}

          {activeTab === "sales" && (
            <>
              {soldProductsList.length > 0 ? (
                <div className="dashboard-table-wrapper">
                  <table className="dashboard-report-table">
                    <thead>
                      <tr>
                        <th>{t("dashboardPage.productName")}</th>
                        <th>{t("dashboardPage.barcode")}</th>
                        <th>{t("dashboardPage.quantity")}</th>
                        <th>{t("dashboardPage.unitPrice")}</th>
                        <th>{t("dashboardPage.totalAmount")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {soldProductsList.map((row) => (
                        <tr key={row.key}>
                          <td className="bold-cell">{row.productName}</td>
                          <td>
                            <span className="ltr-inline" dir="ltr">
                              {row.barcode}
                            </span>
                          </td>
                          <td>{row.quantity}</td>
                          <td>{formatMoney(row.unitPrice)}</td>
                          <td className="amount-highlight">
                            {formatMoney(row.totalSales)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : activeSalesInvoices.length > 0 ? (
                <div className="dashboard-table-wrapper">
                  <table className="dashboard-report-table">
                    <thead>
                      <tr>
                        <th>{t("dashboardPage.invoiceNumber")}</th>
                        <th>{t("dashboardPage.totalAmount")}</th>
                        <th>{t("dashboardPage.status")}</th>
                        <th>{t("dashboardPage.date")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeSalesInvoices.map((inv) => (
                        <tr key={inv.id}>
                          <td>
                            <span className="mono-chip" dir="ltr">
                              {inv.invoice_number || `#${inv.id}`}
                            </span>
                          </td>
                          <td className="amount-highlight">
                            {formatMoney(resolveInvoiceNetSales(inv))}
                          </td>
                          <td>{inv.status || "—"}</td>
                          <td>{formatDate(inv.issued_at || inv.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="dashboard-empty-msg">
                  {t("dashboardPage.noSalesInPeriod")}
                </p>
              )}
            </>
          )}

          {activeTab === "returns" && (
            <>
              {filteredReturns.length > 0 ? (
                <div className="dashboard-table-wrapper">
                  <table className="dashboard-report-table">
                    <thead>
                      <tr>
                        <th>{t("dashboardPage.returnNumber")}</th>
                        <th>{t("dashboardPage.cashier")}</th>
                        <th>{t("dashboardPage.itemsCount")}</th>
                        <th>{t("dashboardPage.returnedQty")}</th>
                        <th>{t("dashboardPage.status")}</th>
                        <th>{t("dashboardPage.notes")}</th>
                        <th>{t("dashboardPage.date")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReturns.map((r) => (
                        <tr key={r.id}>
                          <td>
                            <span className="mono-chip" dir="ltr">
                              {r.return_number || `#${r.id}`}
                            </span>
                          </td>
                          <td>{r.cashier?.name || "—"}</td>
                          <td>{r.items_count ?? 0}</td>
                          <td className="amount-highlight">
                            {r.total_returned_quantity ?? 0}
                          </td>
                          <td>{r.status || "—"}</td>
                          <td>{r.notes || "—"}</td>
                          <td>{formatDate(r.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="dashboard-empty-msg">
                  {t("dashboardPage.noReturnsInPeriod")}
                </p>
              )}
            </>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
}
