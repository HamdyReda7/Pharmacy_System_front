import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiShoppingBag,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import {
  extractListFromResponse,
  extractPaginationFromResponse,
} from "../../../../services/pharmacistPurchaseService";
import { pharmacistOrderService } from "../../../../services/pharmacistOrderService";
import { getPaymentStatusMeta } from "../../admin/OfflineInvoices/invoiceHelpers";
import { getDeliveryOrderStatusMeta } from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import DeliveryOrdersTab from "./DeliveryOrdersTab";
import OrdersTable from "./OrdersTable";
import OrderCardMobile from "./OrderCardMobile";
import OrderDetailsModal from "./OrderDetailsModal";
import UpdateOrderStatusModal from "./UpdateOrderStatusModal";
import "./Orders.css";

const KNOWN_ORDER_STATUSES = ["pending", "confirmed", "delivered", "cancelled"];
const KNOWN_PAYMENT_STATUSES = ["unpaid", "paid"];

export default function PharmacistOrders() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("customer");
  const [isDeliveryCreateOpen, setIsDeliveryCreateOpen] = useState(false);
  const [allOrdersCache, setAllOrdersCache] = useState(null);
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
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [searchPage, setSearchPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const [statusModalOrder, setStatusModalOrder] = useState(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);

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

  const fetchOrders = useCallback(
    async (page = currentPage, showRefreshSpinner = false) => {
      if (!token) return;
      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError("");

      try {
        const res = await pharmacistOrderService.getOrders(
          page,
          token,
          languageRef.current
        );
        const list = extractListFromResponse(res);
        const pag = extractPaginationFromResponse(res, page, list.length);

        setOrders(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching pharmacist orders:", err);
        setError(
          err.response?.data?.message ||
            (languageRef.current === "ar"
              ? "تعذر تحميل قائمة الطلبات."
              : "Failed to load orders list.")
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, currentPage]
  );

  useEffect(() => {
    fetchOrders(currentPage, false);
  }, [fetchOrders, currentPage]);

  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    paymentFilter !== "all";

  useEffect(() => {
    let ignore = false;
    if (!hasActiveFilter || !token || allOrdersCache !== null) {
      return undefined;
    }

    setIsLoadingAll(true);
    pharmacistOrderService
      .getAllOrders(token, languageRef.current)
      .then((all) => {
        if (!ignore) {
          setAllOrdersCache(Array.isArray(all) ? all : []);
        }
      })
      .catch((err) => {
        console.error("Error loading all orders for local search:", err);
        if (!ignore) {
          setAllOrdersCache([]);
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
  }, [hasActiveFilter, token, allOrdersCache]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handlePaymentFilterChange = (e) => {
    setPaymentFilter(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    setAllOrdersCache(null);
    if (hasActiveFilter) {
      setSearchPage(1);
    }
    fetchOrders(currentPage, true);
  };

  const handleStatusUpdateSuccess = (updatedOrder) => {
    setIsStatusModalOpen(false);
    setStatusModalOrder(null);

    setOrders((prev) =>
      prev.map((item) =>
        item.id === updatedOrder.id ? { ...item, ...updatedOrder } : item
      )
    );

    setAllOrdersCache((prev) =>
      Array.isArray(prev)
        ? prev.map((item) =>
            item.id === updatedOrder.id ? { ...item, ...updatedOrder } : item
          )
        : prev
    );

    if (selectedOrder?.id === updatedOrder.id) {
      setSelectedOrder((prev) =>
        prev ? { ...prev, ...updatedOrder } : updatedOrder
      );
    }

    showToast(t("pharmacistOrdersPage.statusUpdateSuccess"), "success");
  };

  const sourceList = useMemo(() => {
    if (hasActiveFilter && Array.isArray(allOrdersCache)) {
      return allOrdersCache;
    }
    return orders;
  }, [hasActiveFilter, allOrdersCache, orders]);

  const availableOrderStatuses = useMemo(() => {
    const set = new Set(KNOWN_ORDER_STATUSES);
    sourceList.forEach((o) => {
      if (o.status) set.add(String(o.status).toLowerCase());
    });
    return Array.from(set);
  }, [sourceList]);

  const availablePaymentStatuses = useMemo(() => {
    const set = new Set(KNOWN_PAYMENT_STATUSES);
    sourceList.forEach((o) => {
      if (o.payment_status) set.add(String(o.payment_status).toLowerCase());
    });
    return Array.from(set);
  }, [sourceList]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceList.filter((order) => {
      const ordStatus = String(order.status || "").toLowerCase();
      const payStatus = String(order.payment_status || "").toLowerCase();

      if (statusFilter !== "all" && ordStatus !== statusFilter) return false;
      if (paymentFilter !== "all" && payStatus !== paymentFilter) return false;

      if (!query) return true;
      const fields = [
        order.order_number,
        order.customer?.name,
        order.customer?.phone,
        order.recipient_name,
        order.primary_phone,
        order.recipient_phone,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return fields.some((field) => field.includes(query));
    });
  }, [sourceList, searchQuery, statusFilter, paymentFilter]);

  const perPage = pagination.per_page || 5;
  const searchTotalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / perPage)
  );
  const safeSearchPage = Math.min(searchPage, searchTotalPages);

  const displayedOrders = useMemo(() => {
    if (!hasActiveFilter) return filteredOrders;
    const start = (safeSearchPage - 1) * perPage;
    return filteredOrders.slice(start, start + perPage);
  }, [hasActiveFilter, filteredOrders, safeSearchPage, perPage]);

  const handlePageChange = (newPage) => {
    if (hasActiveFilter) {
      if (
        newPage < 1 ||
        newPage > searchTotalPages ||
        newPage === safeSearchPage ||
        isLoadingAll ||
        isRefreshing
      ) {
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

  return (
    <div
      className="delivery-orders-container"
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

      <div className="orders-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("pharmacistOrdersPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {activeTab === "delivery"
              ? t("pharmacistOrdersPage.deliverySubtitle")
              : t("pharmacistOrdersPage.subtitle")}
          </p>
        </div>

        {activeTab === "delivery" && (
          <button
            type="button"
            className="pharmacist-create-delivery-btn"
            onClick={() => setIsDeliveryCreateOpen(true)}
          >
            <FiPlus size={16} />
            <span>{t("pharmacistOrdersPage.createDeliveryOrder")}</span>
          </button>
        )}
      </div>

      {/* Tabs Switcher */}
      <div className="delivery-tabs-row">
        <div className="delivery-tabs-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "customer"}
            className={`delivery-tab-btn ${
              activeTab === "customer" ? "active" : ""
            }`}
            onClick={() => setActiveTab("customer")}
          >
            <FiShoppingBag size={16} />
            <span>{t("pharmacistOrdersPage.customerOrdersTab")}</span>
          </button>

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
            <span>{t("pharmacistOrdersPage.deliveryOrdersTab")}</span>
          </button>
        </div>
      </div>

      {activeTab === "delivery" ? (
        <DeliveryOrdersTab
          token={token}
          language={language}
          showToast={showToast}
          isCreateModalOpen={isDeliveryCreateOpen}
          onCloseCreateModal={() => setIsDeliveryCreateOpen(false)}
        />
      ) : (
        <>
          <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("pharmacistOrdersPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("pharmacistOrdersPage.searchPlaceholder")}
          />
        </div>

        <div className="delivery-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("pharmacistOrdersPage.filterByStatus")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">
              {t("pharmacistOrdersPage.allOrderStatuses")}
            </option>
            {availableOrderStatuses.map((st) => (
              <option key={st} value={st}>
                {getDeliveryOrderStatusMeta(st, t).label}
              </option>
            ))}
          </select>

          <select
            className="status-filter-select"
            value={paymentFilter}
            onChange={handlePaymentFilterChange}
            aria-label={t("pharmacistOrdersPage.filterByPaymentStatus")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">
              {t("pharmacistOrdersPage.allPaymentStatuses")}
            </option>
            {availablePaymentStatuses.map((ps) => (
              <option key={ps} value={ps}>
                {getPaymentStatusMeta(ps, t).label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("pharmacistOrdersPage.refresh")}
            aria-label={t("pharmacistOrdersPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("pharmacistOrdersPage.refresh")}</span>
          </button>
        </div>
      </div>

      {isLoading || isRefreshing || (hasActiveFilter && isLoadingAll) ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("pharmacistOrdersPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={44} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchOrders(currentPage, false)}
          >
            {t("pharmacistOrdersPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 ? (
        <div className="empty-state-card">
          <FiShoppingBag size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistOrdersPage.emptyTitle")}</h3>
          <p>{t("pharmacistOrdersPage.emptySubtitle")}</p>
        </div>
      ) : displayedOrders.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistOrdersPage.noResultsTitle")}</h3>
          <p>{t("pharmacistOrdersPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setPaymentFilter("all");
              setSearchPage(1);
              setCurrentPage(1);
            }}
          >
            {t("pharmacistOrdersPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <OrdersTable
            orders={displayedOrders}
            onViewDetails={(ord) => {
              setSelectedOrder(ord);
              setIsDetailsOpen(true);
            }}
            onUpdateStatus={(ord) => {
              setStatusModalOrder(ord);
              setIsStatusModalOpen(true);
            }}
            language={language}
          />

          <OrderCardMobile
            orders={displayedOrders}
            onViewDetails={(ord) => {
              setSelectedOrder(ord);
              setIsDetailsOpen(true);
            }}
            onUpdateStatus={(ord) => {
              setStatusModalOrder(ord);
              setIsStatusModalOpen(true);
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
                  <span>{t("pharmacistOrdersPage.prevPage")}</span>
                </button>

                <span className="pagination-info">
                  {t("pharmacistOrdersPage.paginationInfo")
                    .replace("{current}", safeSearchPage)
                    .replace("{last}", searchTotalPages)
                    .replace("{total}", filteredOrders.length)}
                </span>

                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => handlePageChange(safeSearchPage + 1)}
                  disabled={safeSearchPage >= searchTotalPages}
                >
                  <span>{t("pharmacistOrdersPage.nextPage")}</span>
                  {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                </button>
              </div>
            ) : (
              <div className="pagination-row">
                <span className="pagination-info">
                  {t("pharmacistOrdersPage.searchResultsInfo")
                    .replace("{count}", filteredOrders.length)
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
                <span>{t("pharmacistOrdersPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("pharmacistOrdersPage.paginationInfo")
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
                <span>{t("pharmacistOrdersPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          ) : (
            <div className="pagination-row">
              <span className="pagination-info">
                {t("pharmacistOrdersPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>
            </div>
          )}
        </>
      )}

      {isDetailsOpen && selectedOrder && (
        <OrderDetailsModal
          key={selectedOrder.id}
          order={selectedOrder}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedOrder(null);
          }}
          onOpenUpdateStatus={(ord) => {
            setStatusModalOrder(ord);
            setIsStatusModalOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {isStatusModalOpen && statusModalOrder && (
        <UpdateOrderStatusModal
          key={`${statusModalOrder.id}-${statusModalOrder.status}-${statusModalOrder.payment_status}`}
          order={statusModalOrder}
          isOpen={isStatusModalOpen}
          onClose={() => {
            setIsStatusModalOpen(false);
            setStatusModalOrder(null);
          }}
          onSuccess={handleStatusUpdateSuccess}
          token={token}
          language={language}
        />
      )}
        </>
      )}
    </div>
  );
}
