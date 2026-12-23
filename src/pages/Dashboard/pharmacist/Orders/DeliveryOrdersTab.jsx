import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiSearch,
  FiSend,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  extractDeliveryOrdersList,
  extractDeliveryOrdersPagination,
  pharmacistDeliveryOrderService,
} from "../../../../services/pharmacistDeliveryOrderService";
import { getDeliveryOrderStatusMeta } from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import CancelDeliveryOrderModal from "./CancelDeliveryOrderModal";
import DeliveryOrderCardMobile from "./DeliveryOrderCardMobile";
import DeliveryOrderDetailsModal from "./DeliveryOrderDetailsModal";
import DeliveryOrderFormModal from "./DeliveryOrderFormModal";
import DeliveryOrdersTable from "./DeliveryOrdersTable";

const KNOWN_DELIVERY_STATUSES = ["pending", "invoiced", "cancelled"];

export default function DeliveryOrdersTab({
  token,
  language,
  showToast,
  isCreateModalOpen,
  onCloseCreateModal,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);
  const tRef = useRef(t);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [orders, setOrders] = useState([]);
  const [allOrdersCache, setAllOrdersCache] = useState(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchPage, setSearchPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const [editModalOrder, setEditModalOrder] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const fetchDeliveryOrders = useCallback(
    async (page = currentPage, showRefreshSpinner = false) => {
      if (!token) return;
      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError("");

      try {
        const res = await pharmacistDeliveryOrderService.getDeliveryOrders(
          page,
          token,
          languageRef.current
        );
        const list = extractDeliveryOrdersList(res);
        const pag = extractDeliveryOrdersPagination(res, page, list.length);

        setOrders(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching pharmacist delivery orders:", err);
        setError(
          err.response?.data?.message ||
            tRef.current("pharmacistOrdersPage.loadError")
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, currentPage]
  );

  useEffect(() => {
    let ignore = false;

    Promise.resolve().then(async () => {
      if (ignore) return;
      if (!token) {
        setOrders([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const res = await pharmacistDeliveryOrderService.getDeliveryOrders(
          currentPage,
          token,
          languageRef.current
        );
        if (ignore) return;
        const list = extractDeliveryOrdersList(res);
        const pag = extractDeliveryOrdersPagination(
          res,
          currentPage,
          list.length
        );
        setOrders(list);
        setPagination(pag);
      } catch (err) {
        if (ignore) return;
        console.error("Error fetching pharmacist delivery orders:", err);
        setError(
          err.response?.data?.message ||
            tRef.current("pharmacistOrdersPage.loadError")
        );
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [token, currentPage]);

  const hasActiveFilter =
    searchQuery.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!hasActiveFilter || !token || allOrdersCache !== null) {
      return undefined;
    }

    let ignore = false;
    Promise.resolve().then(async () => {
      if (ignore) return;
      setIsLoadingAll(true);
      try {
        const all = await pharmacistDeliveryOrderService.getAllDeliveryOrders(
          token,
          languageRef.current
        );
        if (!ignore) {
          setAllOrdersCache(Array.isArray(all) ? all : []);
        }
      } catch (err) {
        console.error("Error loading all delivery orders for local search:", err);
        if (!ignore) {
          setAllOrdersCache([]);
        }
      } finally {
        if (!ignore) {
          setIsLoadingAll(false);
        }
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

  const handleRefresh = () => {
    setAllOrdersCache(null);
    if (hasActiveFilter) {
      setSearchPage(1);
    }
    fetchDeliveryOrders(currentPage, true);
  };

  const handleFormSuccess = (savedOrder, mode) => {
    if (mode === "create") {
      onCloseCreateModal();
      setAllOrdersCache(null);

      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchDeliveryOrders(1, true);
      }
      if (hasActiveFilter) {
        setSearchPage(1);
      }

      showToast(t("pharmacistOrdersPage.deliveryCreateSuccess"), "success");
      return;
    }

    setIsEditModalOpen(false);
    setEditModalOrder(null);

    if (savedOrder?.id) {
      setOrders((prev) =>
        prev.map((item) =>
          item.id === savedOrder.id ? { ...item, ...savedOrder } : item
        )
      );

      setAllOrdersCache((prev) =>
        Array.isArray(prev)
          ? prev.map((item) =>
              item.id === savedOrder.id ? { ...item, ...savedOrder } : item
            )
          : prev
      );

      if (selectedOrder?.id === savedOrder.id) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, ...savedOrder } : savedOrder
        );
      }
    } else {
      setAllOrdersCache(null);
      fetchDeliveryOrders(currentPage, true);
    }

    showToast(t("pharmacistOrdersPage.deliveryUpdateSuccess"), "success");
  };

  const handleCancelSuccess = (cancelledOrder) => {
    setIsCancelModalOpen(false);
    setCancelModalOrder(null);

    setOrders((prev) =>
      prev.map((item) =>
        item.id === cancelledOrder.id ? { ...item, ...cancelledOrder } : item
      )
    );

    setAllOrdersCache((prev) =>
      Array.isArray(prev)
        ? prev.map((item) =>
            item.id === cancelledOrder.id
              ? { ...item, ...cancelledOrder }
              : item
          )
        : prev
    );

    if (selectedOrder?.id === cancelledOrder.id) {
      setSelectedOrder((prev) =>
        prev ? { ...prev, ...cancelledOrder } : cancelledOrder
      );
    }

    showToast(t("pharmacistOrdersPage.deliveryCancelSuccess"), "success");
  };

  const sourceList = useMemo(() => {
    if (hasActiveFilter && Array.isArray(allOrdersCache)) {
      return allOrdersCache;
    }
    return orders;
  }, [hasActiveFilter, allOrdersCache, orders]);

  const availableStatuses = useMemo(() => {
    const set = new Set(KNOWN_DELIVERY_STATUSES);
    sourceList.forEach((o) => {
      if (o.status) set.add(String(o.status).toLowerCase());
    });
    return Array.from(set);
  }, [sourceList]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceList.filter((order) => {
      const ordStatus = String(order.status || "").toLowerCase();
      if (statusFilter !== "all" && ordStatus !== statusFilter) return false;

      if (!query) return true;
      const fields = [
        order.order_number,
        order.customer_name,
        order.customer_phone,
        order.customer?.name,
        order.customer?.phone,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return fields.some((field) => field.includes(query));
    });
  }, [sourceList, searchQuery, statusFilter]);

  const perPage = pagination.per_page || 10;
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
    <>
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("pharmacistOrdersPage.deliverySearchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("pharmacistOrdersPage.deliverySearchPlaceholder")}
          />
        </div>

        <div className="delivery-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("pharmacistOrdersPage.deliveryFilterByStatus")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">
              {t("pharmacistOrdersPage.allDeliveryStatuses")}
            </option>
            {availableStatuses.map((st) => (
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
          <p>{t("pharmacistOrdersPage.loadingDeliveryOrders")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={44} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchDeliveryOrders(currentPage, false)}
          >
            {t("pharmacistOrdersPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 ? (
        <div className="empty-state-card">
          <FiSend size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistOrdersPage.deliveryEmptyTitle")}</h3>
          <p>{t("pharmacistOrdersPage.deliveryEmptySubtitle")}</p>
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
              setSearchPage(1);
              setCurrentPage(1);
            }}
          >
            {t("pharmacistOrdersPage.clearFilters")}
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
            onEditOrder={(ord) => {
              setEditModalOrder(ord);
              setIsEditModalOpen(true);
            }}
            onCancelOrder={(ord) => {
              setCancelModalOrder(ord);
              setIsCancelModalOpen(true);
            }}
            language={language}
          />

          <DeliveryOrderCardMobile
            orders={displayedOrders}
            onViewDetails={(ord) => {
              setSelectedOrder(ord);
              setIsDetailsOpen(true);
            }}
            onEditOrder={(ord) => {
              setEditModalOrder(ord);
              setIsEditModalOpen(true);
            }}
            onCancelOrder={(ord) => {
              setCancelModalOrder(ord);
              setIsCancelModalOpen(true);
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
        <DeliveryOrderDetailsModal
          key={selectedOrder.id}
          order={selectedOrder}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedOrder(null);
          }}
          onEditOrder={(ord) => {
            setEditModalOrder(ord);
            setIsEditModalOpen(true);
          }}
          onCancelOrder={(ord) => {
            setCancelModalOrder(ord);
            setIsCancelModalOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {isCreateModalOpen && (
        <DeliveryOrderFormModal
          key="create-delivery-order"
          isOpen={isCreateModalOpen}
          mode="create"
          order={null}
          onClose={onCloseCreateModal}
          onSuccess={handleFormSuccess}
          token={token}
          language={language}
        />
      )}

      {isEditModalOpen && editModalOrder && (
        <DeliveryOrderFormModal
          key={`edit-delivery-order-${editModalOrder.id}-${editModalOrder.updated_at || ""}`}
          isOpen={isEditModalOpen}
          mode="edit"
          order={editModalOrder}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditModalOrder(null);
          }}
          onSuccess={handleFormSuccess}
          token={token}
          language={language}
        />
      )}

      {isCancelModalOpen && cancelModalOrder && (
        <CancelDeliveryOrderModal
          key={`cancel-delivery-order-${cancelModalOrder.id}`}
          order={cancelModalOrder}
          isOpen={isCancelModalOpen}
          onClose={() => {
            setIsCancelModalOpen(false);
            setCancelModalOrder(null);
          }}
          onSuccess={handleCancelSuccess}
          token={token}
          language={language}
        />
      )}
    </>
  );
}
