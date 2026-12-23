import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { deliveryOrderService } from "../../../../services/deliveryOrderService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import DeliveryOrdersTable from "./DeliveryOrdersTable";
import DeliveryOrderCardMobile from "./DeliveryOrderCardMobile";
import DeliveryOrderDetailsModal from "./DeliveryOrderDetailsModal";
import StoreOrdersTable from "./StoreOrdersTable";
import StoreOrderCardMobile from "./StoreOrderCardMobile";
import StoreOrderDetailsModal from "./StoreOrderDetailsModal";
import { getDeliveryOrderStatusMeta } from "./deliveryOrderHelpers";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiShoppingBag,
  FiXCircle,
} from "react-icons/fi";
import "./DeliveryOrders.css";

export default function DeliveryOrders() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Active Tab: "delivery" | "store"
  const [activeTab, setActiveTab] = useState("delivery");

  // ========================
  // TAB 1: Pharmacy Delivery Orders State
  // ========================
  const [orders, setOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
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
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // ========================
  // TAB 2: Store Orders State (Independent)
  // ========================
  const [storeOrders, setStoreOrders] = useState([]);
  const [allStoreOrders, setAllStoreOrders] = useState([]);
  const storeAllLoadedRef = useRef(false);
  const [storeStatsLoading, setStoreStatsLoading] = useState(false);
  const [storePagination, setStorePagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 5,
  });
  const [storeLoading, setStoreLoading] = useState(false);
  const [storeRefreshing, setStoreRefreshing] = useState(false);
  const [storeError, setStoreError] = useState(null);
  const [storePage, setStorePage] = useState(1);
  const [storeSearch, setStoreSearch] = useState("");
  const [storeStatusFilter, setStoreStatusFilter] = useState("all");
  const [selectedStoreOrder, setSelectedStoreOrder] = useState(null);
  const [isStoreDetailsOpen, setIsStoreDetailsOpen] = useState(false);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  const hasStoreActiveFilters =
    storeSearch.trim().length > 0 || storeStatusFilter !== "all";

  // Load all delivery order pages for stats
  const loadAllDeliveryOrdersForStats = useCallback(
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
        const firstRes = await deliveryOrderService.getAdminDeliveryOrders(
          1,
          token,
          language
        );
        const firstItems = Array.isArray(firstRes.orders)
          ? firstRes.orders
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
            promises.push(
              deliveryOrderService.getAdminDeliveryOrders(p, token, language)
            );
          }
          const restResults = await Promise.all(promises);
          restResults.forEach((r) => {
            if (Array.isArray(r?.orders)) {
              combined = combined.concat(r.orders);
            }
          });
        }

        setAllOrders(combined);
        allLoadedRef.current = true;
      } catch (err) {
        console.error("Error loading delivery order statistics:", err);
      } finally {
        setStatsLoading(false);
      }
    },
    [token, language]
  );

  // Fetch Pharmacy Delivery Orders
  const fetchDeliveryOrders = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setOrders([]);
        setAllOrders([]);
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

          await loadAllDeliveryOrdersForStats(true);
        } else {
          const res = await deliveryOrderService.getAdminDeliveryOrders(
            currentPage,
            token,
            language
          );
          const list = Array.isArray(res.orders) ? res.orders : [];
          const pag = res.pagination || {
            current_page: currentPage,
            last_page: 1,
            total: list.length,
            per_page: 10,
          };
          setOrders(list);
          setPagination(pag);

          if (pag.last_page <= 1) {
            setAllOrders(list);
            allLoadedRef.current = true;
            setStatsLoading(false);
          } else {
            loadAllDeliveryOrdersForStats(isRefresh || forceReload);
          }
        }
      } catch (err) {
        console.error("Error fetching delivery orders:", err);
        setError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل طلبات التوصيل."
              : "Failed to load delivery orders.",
            language
          )
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [
      token,
      language,
      currentPage,
      hasActiveFilters,
      loadAllDeliveryOrdersForStats,
    ]
  );

  // Load all store order pages for stats
  const loadAllStoreOrdersForStats = useCallback(
    async (force = false) => {
      if (!token) {
        setStoreStatsLoading(false);
        return;
      }
      if (storeAllLoadedRef.current && !force) {
        setStoreStatsLoading(false);
        return;
      }

      setStoreStatsLoading(true);
      try {
        const firstRes = await deliveryOrderService.getAdminStoreOrders(
          1,
          token,
          language
        );
        const firstItems = Array.isArray(firstRes.orders)
          ? firstRes.orders
          : [];
        const pag = firstRes.pagination || {
          current_page: 1,
          last_page: 1,
          total: firstItems.length,
          per_page: firstItems.length || 5,
        };

        let combined = [...firstItems];
        const lastPage = Math.max(1, Number(pag.last_page) || 1);

        if (lastPage > 1) {
          const promises = [];
          for (let p = 2; p <= lastPage; p += 1) {
            promises.push(
              deliveryOrderService.getAdminStoreOrders(p, token, language)
            );
          }
          const restResults = await Promise.all(promises);
          restResults.forEach((r) => {
            if (Array.isArray(r?.orders)) {
              combined = combined.concat(r.orders);
            }
          });
        }

        setAllStoreOrders(combined);
        storeAllLoadedRef.current = true;
      } catch (err) {
        console.error("Error loading store order statistics:", err);
      } finally {
        setStoreStatsLoading(false);
      }
    },
    [token, language]
  );

  // Fetch Store Orders
  const fetchStoreOrders = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setStoreOrders([]);
        setAllStoreOrders([]);
        storeAllLoadedRef.current = false;
        setStoreLoading(false);
        setStoreRefreshing(false);
        setStoreStatsLoading(false);
        setStoreError(
          language === "ar"
            ? "يرجى تسجيل الدخول أولاً."
            : "Please log in first."
        );
        return;
      }

      if (isRefresh) {
        setStoreRefreshing(true);
      } else {
        setStoreLoading(true);
      }
      setStoreError(null);

      try {
        if (hasStoreActiveFilters) {
          if (storeAllLoadedRef.current && !forceReload && !isRefresh) {
            setStoreLoading(false);
            setStoreRefreshing(false);
            return;
          }

          await loadAllStoreOrdersForStats(true);
        } else {
          const res = await deliveryOrderService.getAdminStoreOrders(
            storePage,
            token,
            language
          );
          const list = Array.isArray(res.orders) ? res.orders : [];
          const pag = res.pagination || {
            current_page: storePage,
            last_page: 1,
            total: list.length,
            per_page: 5,
          };
          setStoreOrders(list);
          setStorePagination(pag);

          if (pag.last_page <= 1) {
            setAllStoreOrders(list);
            storeAllLoadedRef.current = true;
            setStoreStatsLoading(false);
          } else {
            loadAllStoreOrdersForStats(isRefresh || forceReload);
          }
        }
      } catch (err) {
        console.error("Error fetching store orders:", err);
        setStoreError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل طلبات المتجر."
              : "Failed to load store orders.",
            language
          )
        );
      } finally {
        setStoreLoading(false);
        setStoreRefreshing(false);
      }
    },
    [
      token,
      language,
      storePage,
      hasStoreActiveFilters,
      loadAllStoreOrdersForStats,
    ]
  );

  useEffect(() => {
    fetchDeliveryOrders(false, false);
  }, [fetchDeliveryOrders]);

  useEffect(() => {
    if (activeTab === "store") {
      fetchStoreOrders(false, false);
    }
  }, [activeTab, fetchStoreOrders]);

  // Delivery Orders stats & filtering
  const stats = useMemo(() => {
    const counts = {
      total: allOrders.length,
      pending: 0,
      invoiced: 0,
      cancelled: 0,
    };
    allOrders.forEach((o) => {
      const st = String(o.status || "").toLowerCase();
      if (st === "pending") counts.pending += 1;
      else if (st === "invoiced") counts.invoiced += 1;
      else if (st === "cancelled") counts.cancelled += 1;
    });
    return counts;
  }, [allOrders]);

  const sourceOrders = hasActiveFilters ? allOrders : orders;

  const statusOptions = useMemo(() => {
    const set = new Set(["pending", "invoiced", "cancelled"]);
    allOrders.forEach((o) => {
      if (o.status) set.add(String(o.status));
    });
    return Array.from(set);
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    if (!hasActiveFilters) return sourceOrders;
    const q = searchQuery.trim().toLowerCase();

    return sourceOrders.filter((order) => {
      if (
        statusFilter !== "all" &&
        String(order.status || "").toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }

      if (q) {
        const matchOrderNumber = String(order.order_number || "")
          .toLowerCase()
          .includes(q);
        const matchCustomerName = String(
          order.customer_name || order.customer?.name || ""
        )
          .toLowerCase()
          .includes(q);
        const matchCustomerPhone = String(
          order.customer_phone || order.customer?.phone || ""
        )
          .toLowerCase()
          .includes(q);
        if (!matchOrderNumber && !matchCustomerName && !matchCustomerPhone) {
          return false;
        }
      }

      return true;
    });
  }, [sourceOrders, hasActiveFilters, searchQuery, statusFilter]);

  const effectivePagination = useMemo(() => {
    if (!hasActiveFilters) return pagination;
    const perPage = Math.max(1, Number(pagination.per_page) || 10);
    const total = filteredOrders.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(currentPage, lastPage);
    return {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [hasActiveFilters, pagination, filteredOrders.length, currentPage]);

  const displayedOrders = useMemo(() => {
    if (!hasActiveFilters) return filteredOrders;
    const start =
      (effectivePagination.current_page - 1) * effectivePagination.per_page;
    return filteredOrders.slice(start, start + effectivePagination.per_page);
  }, [hasActiveFilters, filteredOrders, effectivePagination]);

  // Store Orders stats & filtering
  const storeStats = useMemo(() => {
    const counts = {
      total: allStoreOrders.length,
      pending: 0,
      confirmed: 0,
      cancelled: 0,
    };
    allStoreOrders.forEach((o) => {
      const st = String(o.status || "").toLowerCase();
      if (st === "pending") counts.pending += 1;
      else if (st === "confirmed") counts.confirmed += 1;
      else if (st === "cancelled") counts.cancelled += 1;
    });
    return counts;
  }, [allStoreOrders]);

  const storeSourceOrders = hasStoreActiveFilters ? allStoreOrders : storeOrders;

  const storeStatusOptions = useMemo(() => {
    const allowed = ["pending", "confirmed", "delivered", "cancelled"];
    const set = new Set(allowed);
    allStoreOrders.forEach((o) => {
      if (o.status && allowed.includes(String(o.status).toLowerCase())) {
        set.add(String(o.status).toLowerCase());
      }
    });
    return Array.from(set);
  }, [allStoreOrders]);

  const filteredStoreOrders = useMemo(() => {
    if (!hasStoreActiveFilters) return storeSourceOrders;
    const q = storeSearch.trim().toLowerCase();

    return storeSourceOrders.filter((order) => {
      if (
        storeStatusFilter !== "all" &&
        String(order.status || "").toLowerCase() !==
          storeStatusFilter.toLowerCase()
      ) {
        return false;
      }

      if (q) {
        const matchOrderNumber = String(order.order_number || "")
          .toLowerCase()
          .includes(q);
        const matchCustomer = String(order.customer?.name || "")
          .toLowerCase()
          .includes(q);
        const matchRecipient = String(order.recipient_name || "")
          .toLowerCase()
          .includes(q);
        const matchPhone = `${order.primary_phone || ""} ${
          order.recipient_phone || ""
        } ${order.customer?.phone || ""}`
          .toLowerCase()
          .includes(q);
        const matchGov = String(order.governorate || "")
          .toLowerCase()
          .includes(q);
        if (
          !matchOrderNumber &&
          !matchCustomer &&
          !matchRecipient &&
          !matchPhone &&
          !matchGov
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    storeSourceOrders,
    hasStoreActiveFilters,
    storeSearch,
    storeStatusFilter,
  ]);

  const effectiveStorePagination = useMemo(() => {
    if (!hasStoreActiveFilters) return storePagination;
    const perPage = Math.max(1, Number(storePagination.per_page) || 5);
    const total = filteredStoreOrders.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(storePage, lastPage);
    return {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [
    hasStoreActiveFilters,
    storePagination,
    filteredStoreOrders.length,
    storePage,
  ]);

  const displayedStoreOrders = useMemo(() => {
    if (!hasStoreActiveFilters) return filteredStoreOrders;
    const start =
      (effectiveStorePagination.current_page - 1) *
      effectiveStorePagination.per_page;
    return filteredStoreOrders.slice(
      start,
      start + effectiveStorePagination.per_page
    );
  }, [hasStoreActiveFilters, filteredStoreOrders, effectiveStorePagination]);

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
    fetchDeliveryOrders(true, true);
  };

  const handleSelectStoreStatus = (nextStatus) => {
    setStoreStatusFilter(nextStatus);
    setStorePage(1);
  };

  const handleClearStoreFilters = () => {
    setStoreSearch("");
    setStoreStatusFilter("all");
    setStorePage(1);
  };

  const handleRefreshStore = () => {
    if (storeLoading || storeRefreshing) return;
    storeAllLoadedRef.current = false;
    fetchStoreOrders(true, true);
  };

  return (
    <div
      className="delivery-orders-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Header */}
      <div className="delivery-header">
        <div className="delivery-header-title-area">
          <h1 className="dashboard-page-title">
            {t("deliveryOrdersPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("deliveryOrdersPage.subtitle")}
          </p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="delivery-tabs-row">
        <div className="delivery-tabs-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "delivery"}
            className={`delivery-tab-btn ${
              activeTab === "delivery" ? "active" : ""
            }`}
            onClick={() => setActiveTab("delivery")}
          >
            <FiSend size={16} />
            <span>{t("deliveryOrdersPage.pharmacyDeliveryTab")}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "store"}
            className={`delivery-tab-btn ${
              activeTab === "store" ? "active" : ""
            }`}
            onClick={() => setActiveTab("store")}
          >
            <FiShoppingBag size={16} />
            <span>{t("deliveryOrdersPage.storeOrdersTab")}</span>
          </button>
        </div>
      </div>

      {/* ========================
          TAB 1: PHARMACY DELIVERY ORDERS
          ======================== */}
      {activeTab === "delivery" && (
        <>
          <div className="delivery-stats-grid">
            <button
              type="button"
              className={`delivery-stat-card ${
                statusFilter === "all" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStatus("all")}
            >
              <div className="delivery-stat-icon total">
                <FiSend size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.totalOrders")}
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
              className={`delivery-stat-card ${
                statusFilter === "pending" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStatus("pending")}
            >
              <div className="delivery-stat-icon pending">
                <FiClock size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.pendingOrders")}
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
              className={`delivery-stat-card ${
                statusFilter === "invoiced" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStatus("invoiced")}
            >
              <div className="delivery-stat-icon invoiced">
                <FiCheckCircle size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.invoicedOrders")}
                </span>
                {statsLoading && !allLoadedRef.current ? (
                  <div className="skeleton-pulse skeleton-stat-val" />
                ) : (
                  <span className="stat-value">{stats.invoiced}</span>
                )}
              </div>
            </button>

            <button
              type="button"
              className={`delivery-stat-card ${
                statusFilter === "cancelled" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStatus("cancelled")}
            >
              <div className="delivery-stat-icon cancelled">
                <FiXCircle size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.cancelledOrders")}
                </span>
                {statsLoading && !allLoadedRef.current ? (
                  <div className="skeleton-pulse skeleton-stat-val" />
                ) : (
                  <span className="stat-value">{stats.cancelled}</span>
                )}
              </div>
            </button>
          </div>

          <div className="controls-row">
            <div className="search-box-wrapper">
              <FiSearch className="search-icon-inside" size={18} />
              <input
                type="text"
                className="search-input-field"
                placeholder={t("deliveryOrdersPage.searchPlaceholder")}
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
                onChange={(e) => handleSelectStatus(e.target.value)}
                aria-label={t("deliveryOrdersPage.filterByStatus")}
                disabled={isLoading || isRefreshing}
              >
                <option value="all">{t("deliveryOrdersPage.allStatuses")}</option>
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
                title={t("deliveryOrdersPage.refresh")}
                aria-label={t("deliveryOrdersPage.refresh")}
              >
                <FiRefreshCw
                  size={15}
                  className={isLoading || isRefreshing ? "animate-spin" : ""}
                />
                <span>{t("deliveryOrdersPage.refresh")}</span>
              </button>
            </div>
          </div>

          {isLoading || isRefreshing ? (
            <div className="dashboard-loading-overlay">
              <FiActivity size={48} className="loading-icon animate-spin" />
              <p>{t("deliveryOrdersPage.loading")}</p>
            </div>
          ) : error ? (
            <div className="dashboard-error-overlay">
              <FiAlertCircle size={48} className="error-icon" />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => fetchDeliveryOrders(false, true)}
              >
                {t("deliveryOrdersPage.retry")}
              </button>
            </div>
          ) : sourceOrders.length === 0 && !hasActiveFilters ? (
            <div className="empty-state-card">
              <FiSend size={44} className="empty-icon-svg" />
              <h3>{t("deliveryOrdersPage.emptyTitle")}</h3>
              <p>{t("deliveryOrdersPage.emptySubtitle")}</p>
            </div>
          ) : displayedOrders.length === 0 ? (
            <div className="empty-state-card">
              <FiSearch size={44} className="empty-icon-svg" />
              <h3>{t("deliveryOrdersPage.noResultsTitle")}</h3>
              <p>{t("deliveryOrdersPage.noResultsSubtitle")}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={handleClearFilters}
              >
                {t("deliveryOrdersPage.clearFilters")}
              </button>
            </div>
          ) : (
            <>
              <DeliveryOrdersTable
                orders={displayedOrders}
                onViewDetails={(ord) => {
                  setSelectedOrder(ord);
                  setIsDetailsOpen(true);
                }}
                language={language}
              />

              <DeliveryOrderCardMobile
                orders={displayedOrders}
                onViewDetails={(ord) => {
                  setSelectedOrder(ord);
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
                    <span>{t("deliveryOrdersPage.prevPage")}</span>
                  </button>

                  <span className="pagination-info">
                    {t("deliveryOrdersPage.paginationInfo")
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
                    <span>{t("deliveryOrdersPage.nextPage")}</span>
                    {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ========================
          TAB 2: STORE ORDERS
          ======================== */}
      {activeTab === "store" && (
        <>
          <div className="delivery-stats-grid">
            <button
              type="button"
              className={`delivery-stat-card ${
                storeStatusFilter === "all" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStoreStatus("all")}
            >
              <div className="delivery-stat-icon total">
                <FiShoppingBag size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.totalOrders")}
                </span>
                {storeStatsLoading && !storeAllLoadedRef.current ? (
                  <div className="skeleton-pulse skeleton-stat-val" />
                ) : (
                  <span className="stat-value">{storeStats.total}</span>
                )}
              </div>
            </button>

            <button
              type="button"
              className={`delivery-stat-card ${
                storeStatusFilter === "pending" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStoreStatus("pending")}
            >
              <div className="delivery-stat-icon pending">
                <FiClock size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.pendingOrders")}
                </span>
                {storeStatsLoading && !storeAllLoadedRef.current ? (
                  <div className="skeleton-pulse skeleton-stat-val" />
                ) : (
                  <span className="stat-value">{storeStats.pending}</span>
                )}
              </div>
            </button>

            <button
              type="button"
              className={`delivery-stat-card ${
                storeStatusFilter === "confirmed" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStoreStatus("confirmed")}
            >
              <div className="delivery-stat-icon invoiced">
                <FiCheckCircle size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.confirmedOrders")}
                </span>
                {storeStatsLoading && !storeAllLoadedRef.current ? (
                  <div className="skeleton-pulse skeleton-stat-val" />
                ) : (
                  <span className="stat-value">{storeStats.confirmed}</span>
                )}
              </div>
            </button>

            <button
              type="button"
              className={`delivery-stat-card ${
                storeStatusFilter === "cancelled" ? "is-active" : ""
              }`}
              onClick={() => handleSelectStoreStatus("cancelled")}
            >
              <div className="delivery-stat-icon cancelled">
                <FiXCircle size={22} />
              </div>
              <div className="delivery-stat-info">
                <span className="stat-label">
                  {t("deliveryOrdersPage.cancelledOrders")}
                </span>
                {storeStatsLoading && !storeAllLoadedRef.current ? (
                  <div className="skeleton-pulse skeleton-stat-val" />
                ) : (
                  <span className="stat-value">{storeStats.cancelled}</span>
                )}
              </div>
            </button>
          </div>

          <div className="controls-row">
            <div className="search-box-wrapper">
              <FiSearch className="search-icon-inside" size={18} />
              <input
                type="text"
                className="search-input-field"
                placeholder={t("deliveryOrdersPage.storeSearchPlaceholder")}
                value={storeSearch}
                onChange={(e) => {
                  setStoreSearch(e.target.value);
                  setStorePage(1);
                }}
              />
            </div>

            <div className="delivery-filters-group">
              <select
                className="status-filter-select"
                value={storeStatusFilter}
                onChange={(e) => handleSelectStoreStatus(e.target.value)}
                aria-label={t("deliveryOrdersPage.filterByStatus")}
                disabled={storeLoading || storeRefreshing}
              >
                <option value="all">{t("deliveryOrdersPage.allStatuses")}</option>
                {storeStatusOptions.map((st) => (
                  <option key={st} value={st}>
                    {getDeliveryOrderStatusMeta(st, t).label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="dashboard-refresh-btn"
                onClick={handleRefreshStore}
                disabled={storeLoading || storeRefreshing}
                title={t("deliveryOrdersPage.refresh")}
                aria-label={t("deliveryOrdersPage.refresh")}
              >
                <FiRefreshCw
                  size={15}
                  className={storeLoading || storeRefreshing ? "animate-spin" : ""}
                />
                <span>{t("deliveryOrdersPage.refresh")}</span>
              </button>
            </div>
          </div>

          {storeLoading || storeRefreshing ? (
            <div className="dashboard-loading-overlay">
              <FiActivity size={48} className="loading-icon animate-spin" />
              <p>{t("deliveryOrdersPage.loadingStoreOrders")}</p>
            </div>
          ) : storeError ? (
            <div className="dashboard-error-overlay">
              <FiAlertCircle size={48} className="error-icon" />
              <p>{storeError}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => fetchStoreOrders(false, true)}
              >
                {t("deliveryOrdersPage.retry")}
              </button>
            </div>
          ) : storeSourceOrders.length === 0 && !hasStoreActiveFilters ? (
            <div className="empty-state-card">
              <FiShoppingBag size={44} className="empty-icon-svg" />
              <h3>{t("deliveryOrdersPage.emptyStoreTitle")}</h3>
              <p>{t("deliveryOrdersPage.emptyStoreSubtitle")}</p>
            </div>
          ) : displayedStoreOrders.length === 0 ? (
            <div className="empty-state-card">
              <FiSearch size={44} className="empty-icon-svg" />
              <h3>{t("deliveryOrdersPage.noResultsTitle")}</h3>
              <p>{t("deliveryOrdersPage.noResultsSubtitle")}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={handleClearStoreFilters}
              >
                {t("deliveryOrdersPage.clearFilters")}
              </button>
            </div>
          ) : (
            <>
              <StoreOrdersTable
                orders={displayedStoreOrders}
                onViewDetails={(ord) => {
                  setSelectedStoreOrder(ord);
                  setIsStoreDetailsOpen(true);
                }}
                language={language}
              />

              <StoreOrderCardMobile
                orders={displayedStoreOrders}
                onViewDetails={(ord) => {
                  setSelectedStoreOrder(ord);
                  setIsStoreDetailsOpen(true);
                }}
                language={language}
              />

              {effectiveStorePagination.last_page > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={effectiveStorePagination.current_page <= 1}
                    onClick={() =>
                      setStorePage(effectiveStorePagination.current_page - 1)
                    }
                  >
                    {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                    <span>{t("deliveryOrdersPage.prevPage")}</span>
                  </button>

                  <span className="pagination-info">
                    {t("deliveryOrdersPage.paginationInfo")
                      .replace(
                        "{current}",
                        effectiveStorePagination.current_page
                      )
                      .replace("{last}", effectiveStorePagination.last_page)
                      .replace("{total}", effectiveStorePagination.total)}
                  </span>

                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={
                      effectiveStorePagination.current_page >=
                      effectiveStorePagination.last_page
                    }
                    onClick={() =>
                      setStorePage(effectiveStorePagination.current_page + 1)
                    }
                  >
                    <span>{t("deliveryOrdersPage.nextPage")}</span>
                    {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Pharmacy Delivery Order Details Modal */}
      {isDetailsOpen && selectedOrder && (
        <DeliveryOrderDetailsModal
          order={selectedOrder}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedOrder(null);
          }}
          token={token}
          language={language}
        />
      )}

      {/* Store Order Details Modal */}
      {isStoreDetailsOpen && selectedStoreOrder && (
        <StoreOrderDetailsModal
          order={selectedStoreOrder}
          isOpen={isStoreDetailsOpen}
          onClose={() => {
            setIsStoreDetailsOpen(false);
            setSelectedStoreOrder(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
