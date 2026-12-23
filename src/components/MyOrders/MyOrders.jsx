import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiPackage,
  FiRefreshCw,
} from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import useTranslation from "../../hooks/useTranslation";
import { orderService } from "../../services/orderService";
import {
  canCancelCustomerOrder,
  extractCustomerOrderDetails,
  extractCustomerOrdersList,
  extractCustomerOrdersPagination,
  mergeCancelledOrderState,
} from "./customerOrderHelpers";
import OrderCard from "./OrderCard";
import "./MyOrders.css";

function resolveApiErrorMessage(err, fallback, t) {
  if (err?.response) {
    const status = err.response.status;
    if (status === 401) return t("orders.sessionExpired");
    if (err.response.data?.message) return err.response.data.message;
    if (status === 404) return t("orders.notFoundError");
    if (status >= 500) return t("orders.serverError");
    return fallback;
  }
  if (err?.request) {
    return t("orders.networkError");
  }
  return err?.message || fallback;
}

export default function MyOrders({ showToast }) {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const tRef = useRef(t);
  const languageRef = useRef(language);
  const inFlightDetailsRef = useRef(new Set());
  const cancellingRef = useRef(false);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [expandedOrderIds, setExpandedOrderIds] = useState(() => new Set());
  const [detailsById, setDetailsById] = useState({});
  const [loadingDetailsIds, setLoadingDetailsIds] = useState(() => new Set());
  const [detailsErrorById, setDetailsErrorById] = useState({});

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);

  const fetchOrdersPage = useCallback(
    async (page = 1, { silent = false } = {}) => {
      if (!token) {
        setOrders([]);
        setPagination({ current_page: 1, last_page: 1, per_page: 10, total: 0 });
        setIsLoading(false);
        return;
      }

      if (!silent) {
        setIsLoading(true);
      }
      setError("");

      try {
        const resData = await orderService.getCustomerOrders(
          page,
          token,
          languageRef.current
        );
        const list = extractCustomerOrdersList(resData);
        const pag = extractCustomerOrdersPagination(resData, page, list.length);
        setOrders(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching customer orders:", err);
        if (!silent) {
          setError(
            resolveApiErrorMessage(err, tRef.current("orders.errorLoading"), tRef.current)
          );
        }
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [token]
  );

  useEffect(() => {
    fetchOrdersPage(currentPage);
  }, [fetchOrdersPage, currentPage]);

  useEffect(() => {
    if (!cancelTarget) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape" && !cancellingRef.current) {
        setCancelTarget(null);
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [cancelTarget]);

  const fetchOrderDetails = useCallback(
    async (orderId, { force = false } = {}) => {
      if (!token || orderId === undefined || orderId === null) return;
      const key = String(orderId);

      if (!force && detailsById[key]) return;
      if (inFlightDetailsRef.current.has(key)) return;

      inFlightDetailsRef.current.add(key);
      setLoadingDetailsIds((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
      setDetailsErrorById((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });

      try {
        const resData = await orderService.getCustomerOrderById(
          orderId,
          token,
          languageRef.current
        );
        const detailObj = extractCustomerOrderDetails(resData);
        if (!detailObj) {
          throw new Error(tRef.current("orders.errorLoadingDetails"));
        }
        setDetailsById((prev) => ({
          ...prev,
          [key]: detailObj,
        }));
      } catch (err) {
        console.error("Error fetching customer order details:", err);
        setDetailsErrorById((prev) => ({
          ...prev,
          [key]: resolveApiErrorMessage(
            err,
            tRef.current("orders.errorLoadingDetails"),
            tRef.current
          ),
        }));
      } finally {
        inFlightDetailsRef.current.delete(key);
        setLoadingDetailsIds((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    },
    [token, detailsById]
  );

  const handleToggleDetails = (orderId) => {
    const key = String(orderId);
    const willExpand = !expandedOrderIds.has(key);

    setExpandedOrderIds((prev) => {
      const next = new Set(prev);
      if (willExpand) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });

    if (willExpand && !detailsById[key]) {
      fetchOrderDetails(orderId);
    }
  };

  const handleRetryDetails = (orderId) => {
    fetchOrderDetails(orderId, { force: true });
  };

  const handleRequestCancel = (order) => {
    if (!canCancelCustomerOrder(order)) {
      showToast?.(t("orders.cannotCancel"), "error");
      return;
    }
    setCancelTarget(order);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !token || cancellingRef.current) return;
    if (!canCancelCustomerOrder(cancelTarget)) {
      setCancelTarget(null);
      showToast?.(t("orders.cannotCancel"), "error");
      return;
    }

    const targetId = cancelTarget.id;
    const key = String(targetId);
    cancellingRef.current = true;
    setCancellingOrderId(key);

    try {
      const resData = await orderService.cancelCustomerOrder(
        targetId,
        token,
        languageRef.current
      );

      // Immediately reflect cancelled state in list and open details cache
      setOrders((prev) =>
        prev.map((item) =>
          String(item.id) === key
            ? mergeCancelledOrderState(item, resData)
            : item
        )
      );
      setDetailsById((prev) => {
        if (!prev[key]) return prev;
        return {
          ...prev,
          [key]: mergeCancelledOrderState(prev[key], resData),
        };
      });

      const successMsg =
        resData?.message || tRef.current("orders.cancelSuccess");
      showToast?.(successMsg, "success");
      setCancelTarget(null);

      // Sync current page silently from Backend without full reload
      fetchOrdersPage(currentPage, { silent: true });
    } catch (err) {
      console.error("Error cancelling customer order:", err);
      const errMsg = resolveApiErrorMessage(
        err,
        tRef.current("orders.cancelError"),
        tRef.current
      );
      showToast?.(errMsg, "error");
      setCancelTarget(null);
    } finally {
      cancellingRef.current = false;
      setCancellingOrderId(null);
    }
  };

  const handlePageChange = (nextPage) => {
    if (
      isLoading ||
      nextPage < 1 ||
      nextPage > pagination.last_page ||
      nextPage === currentPage
    ) {
      return;
    }
    setExpandedOrderIds(new Set());
    setCurrentPage(nextPage);
  };

  return (
    <section
      className="my-orders-section"
      dir={isRTL ? "rtl" : "ltr"}
      aria-label={t("orders.title")}
    >
      <div className="my-orders-header">
        <div className="my-orders-title-group">
          <h2 className="my-orders-title">{t("orders.title")}</h2>
          {!isLoading && !error && (
            <span className="my-orders-count-pill">
              {t("orders.totalOrdersLabel").replace(
                "{total}",
                String(pagination.total)
              )}
            </span>
          )}
        </div>

        {!isLoading && token && (
          <button
            type="button"
            className="orders-refresh-btn"
            onClick={() => fetchOrdersPage(currentPage)}
            aria-label={t("orders.retry")}
          >
            <FiRefreshCw size={15} />
          </button>
        )}
      </div>

      {isLoading && (
        <div className="orders-loading-card">
          <FiActivity size={40} className="animate-spin loading-icon" />
          <p>{t("orders.loading")}</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="orders-error-card" role="alert">
          <FiAlertCircle size={40} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="orders-retry-btn"
            onClick={() => fetchOrdersPage(currentPage)}
          >
            <FiRefreshCw size={15} />
            <span>{t("orders.retry")}</span>
          </button>
        </div>
      )}

      {!isLoading && !error && orders.length === 0 && (
        <div className="orders-empty-state">
          <div className="empty-state-icon-circle" aria-hidden="true">
            <FiPackage size={32} />
          </div>
          <h3 className="empty-state-title">{t("orders.noOrdersYet")}</h3>
          <p className="empty-state-subtitle">{t("orders.noOrdersSubtitle")}</p>
          <Link to="/shop" className="orders-start-shopping-btn">
            {t("orders.startShopping")}
          </Link>
        </div>
      )}

      {!isLoading && !error && orders.length > 0 && (
        <>
          <div className="my-orders-list">
            {orders.map((order) => {
              const key = String(order.id);
              return (
                <OrderCard
                  key={key}
                  order={order}
                  details={detailsById[key] || null}
                  isExpanded={expandedOrderIds.has(key)}
                  isLoadingDetails={loadingDetailsIds.has(key)}
                  detailsError={detailsErrorById[key] || ""}
                  isCancelling={cancellingOrderId === key}
                  language={language}
                  t={t}
                  onToggleDetails={handleToggleDetails}
                  onRetryDetails={handleRetryDetails}
                  onRequestCancel={handleRequestCancel}
                />
              );
            })}
          </div>

          {/* Real Backend Pagination */}
          {pagination.last_page > 1 && (
            <nav
              className="orders-pagination"
              aria-label={t("orders.title")}
            >
              <button
                type="button"
                className="orders-pagination-btn"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1 || isLoading}
              >
                {isRTL ? (
                  <FiChevronRight size={17} />
                ) : (
                  <FiChevronLeft size={17} />
                )}
                <span>{t("orders.prevPage")}</span>
              </button>

              <span className="orders-pagination-info">
                {t("orders.paginationInfo")
                  .replace("{current}", String(pagination.current_page))
                  .replace("{last}", String(pagination.last_page))}
              </span>

              <button
                type="button"
                className="orders-pagination-btn"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= pagination.last_page || isLoading}
              >
                <span>{t("orders.nextPage")}</span>
                {isRTL ? (
                  <FiChevronLeft size={17} />
                ) : (
                  <FiChevronRight size={17} />
                )}
              </button>
            </nav>
          )}
        </>
      )}

      {/* Cancel Order Confirmation Dialog */}
      {cancelTarget &&
        createPortal(
          <div
            className="modal-overlay"
            dir={isRTL ? "rtl" : "ltr"}
            role="dialog"
            aria-modal="true"
            onClick={() => !cancellingOrderId && setCancelTarget(null)}
          >
            <div
              className="modal-content danger-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>{t("orders.cancelConfirmTitle")}</h3>
              </div>
              <div className="modal-body">
                <p>
                  {t("orders.cancelConfirmMessage").replace(
                    "{order}",
                    cancelTarget.order_number || `#${cancelTarget.id}`
                  )}
                </p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setCancelTarget(null)}
                  disabled={Boolean(cancellingOrderId)}
                >
                  {t("orders.keepOrder")}
                </button>
                <button
                  type="button"
                  className="modal-delete-btn order-confirm-cancel-btn"
                  onClick={handleConfirmCancel}
                  disabled={Boolean(cancellingOrderId)}
                >
                  {cancellingOrderId && (
                    <FiActivity size={16} className="animate-spin" />
                  )}
                  <span>
                    {cancellingOrderId
                      ? t("orders.cancelling")
                      : t("orders.confirmCancel")}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
