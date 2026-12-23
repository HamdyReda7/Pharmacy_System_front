import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiChevronLeft,
  FiChevronRight,
  FiDollarSign,
  FiMessageSquare,
  FiPackage,
  FiRefreshCw,
  FiTruck,
  FiUser,
} from "react-icons/fi";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryDiscountTypeLabel,
  getDeliveryOrderStatusMeta,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import {
  canIssueDeliveryOrderInvoice,
  filterIssuableDeliveryOrders,
} from "./cashierInvoiceHelpers";
import "../DeliveryOrders/CashierDeliveryOrders.css";

/**
 * Delivery invoicing flow inside the Cashier "Create Invoice" modal.
 * - GET /api/cashier/delivery-orders?page={page}  -> list (real backend pagination), pending only shown as issuable
 * - GET /api/cashier/delivery-orders/{id}         -> preview of the selected order
 * Issuing itself (POST /api/cashier/delivery-orders/{id}/invoice, no body) is triggered by the parent modal footer.
 */
export default function CashierDeliveryInvoicePanel({
  token,
  language,
  t,
  isRTL,
  disabled = false,
  onDetailsChange,
}) {
  const currency = t("orders.currency");
  const languageRef = useRef(language);
  const listSeqRef = useRef(0);
  const detailsSeqRef = useRef(0);
  const onDetailsChangeRef = useRef(onDetailsChange);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    onDetailsChangeRef.current = onDetailsChange;
  }, [onDetailsChange]);

  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [listReloadKey, setListReloadKey] = useState(0);

  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const notifyDetails = useCallback((nextDetails, loadingFlag = false) => {
    onDetailsChangeRef.current?.(nextDetails, loadingFlag);
  }, []);

  // 1. Pending delivery orders list (GET /api/cashier/delivery-orders?page=)
  useEffect(() => {
    if (!token) return undefined;
    const seq = ++listSeqRef.current;
    let ignore = false;

    Promise.resolve().then(async () => {
      if (ignore) return;
      setListLoading(true);
      setListError("");
      try {
        const res = await cashierInvoiceService.getDeliveryOrders(
          page,
          token,
          languageRef.current
        );
        if (ignore || seq !== listSeqRef.current) return;
        setOrders(
          filterIssuableDeliveryOrders(Array.isArray(res?.orders) ? res.orders : [])
        );
        if (res?.pagination) {
          setPagination(res.pagination);
        }
      } catch (err) {
        if (ignore || seq !== listSeqRef.current) return;
        console.error("Error loading cashier pending delivery orders:", err);
        setListError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            t("cashierInvoicesPage.loadDeliveryOrdersError"),
            languageRef.current
          )
        );
      } finally {
        if (!ignore && seq === listSeqRef.current) {
          setListLoading(false);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [token, page, listReloadKey, t]);

  // 2. Selected order details (GET /api/cashier/delivery-orders/{id})
  const loadDetails = useCallback(
    async (orderId) => {
      const seq = ++detailsSeqRef.current;
      if (!orderId || !token) return;

      setDetailsLoading(true);
      setDetailsError("");
      setDetails(null);
      notifyDetails(null, true);

      try {
        const response = await cashierInvoiceService.getDeliveryOrderById(
          orderId,
          token,
          languageRef.current
        );
        if (seq !== detailsSeqRef.current) return;
        const data =
          response?.data && typeof response.data === "object"
            ? response.data
            : response;
        setDetails(data);
        notifyDetails(data, false);
      } catch (err) {
        if (seq !== detailsSeqRef.current) return;
        console.error("Error loading cashier delivery order details:", err);
        setDetailsError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            t("cashierInvoicesPage.loadDeliveryDetailsError"),
            languageRef.current
          )
        );
        notifyDetails(null, false);
      } finally {
        if (seq === detailsSeqRef.current) {
          setDetailsLoading(false);
        }
      }
    },
    [token, t, notifyDetails]
  );

  const handleSelectOrder = (order) => {
    if (disabled || !order?.id) return;
    if (String(order.id) === String(selectedId) && details) return;
    setSelectedId(order.id);
    loadDetails(order.id);
  };

  const handlePageChange = (nextPage) => {
    const lastPage = Math.max(1, Number(pagination.last_page) || 1);
    if (
      disabled ||
      listLoading ||
      nextPage < 1 ||
      nextPage > lastPage ||
      nextPage === page
    ) {
      return;
    }
    setPage(nextPage);
  };

  const handleReloadList = () => {
    if (listLoading || disabled) return;
    setListReloadKey((k) => k + 1);
  };

  const currentPage = Math.max(1, Number(pagination.current_page) || page);
  const lastPage = Math.max(1, Number(pagination.last_page) || 1);

  const previewItems = Array.isArray(details?.items) ? details.items : [];
  const previewIssuable = details ? canIssueDeliveryOrderInvoice(details) : false;
  const previewStatusMeta = details
    ? getDeliveryOrderStatusMeta(details.status, t)
    : null;
  const previewCustomerName =
    details?.customer_name || details?.customer?.name || "—";
  const previewCustomerPhone =
    details?.customer_phone || details?.customer?.phone || "—";
  const previewNotes = details?.customer_notes
    ? String(details.customer_notes).trim()
    : "";

  return (
    <>
      {/* Pending Delivery Orders List */}
      <div className="cashier-form-section">
        <div className="cashier-form-section-header">
          <h4 className="cashier-form-section-title">
            <FiTruck size={16} />
            <span>{t("cashierInvoicesPage.deliveryOrdersSection")}</span>
          </h4>
          <button
            type="button"
            className="cashier-add-product-btn"
            onClick={handleReloadList}
            disabled={listLoading || disabled}
          >
            <FiRefreshCw
              size={14}
              className={listLoading ? "animate-spin" : ""}
            />
            <span>{t("cashierDeliveryOrdersPage.refresh")}</span>
          </button>
        </div>

        <p className="cashier-summary-note">
          {t("cashierInvoicesPage.deliveryOrdersHint")}
        </p>

        {listLoading ? (
          <div className="delivery-modal-loading">
            <div className="delivery-spinner" />
            <p>{t("cashierDeliveryOrdersPage.loading")}</p>
          </div>
        ) : listError ? (
          <div className="cashier-form-banner-error" role="alert">
            <span>{listError}</span>{" "}
            <button
              type="button"
              className="retry-action-btn"
              onClick={handleReloadList}
            >
              {t("cashierDeliveryOrdersPage.retry")}
            </button>
          </div>
        ) : orders.length === 0 ? (
          <p className="delivery-no-items">
            {t("cashierInvoicesPage.noPendingDeliveryOrders")}
          </p>
        ) : (
          <div className="delivery-items-table-wrapper">
            <table
              className="delivery-items-table cashier-delivery-pick-table"
              dir={isRTL ? "rtl" : "ltr"}
            >
              <thead>
                <tr>
                  <th>{t("cashierDeliveryOrdersPage.orderNumberCol")}</th>
                  <th>{t("cashierDeliveryOrdersPage.customerCol")}</th>
                  <th>{t("cashierDeliveryOrdersPage.customerPhoneCol")}</th>
                  <th>{t("cashierDeliveryOrdersPage.deliveryAddressCol")}</th>
                  <th>{t("cashierDeliveryOrdersPage.totalAmountCol")}</th>
                  <th>{t("cashierDeliveryOrdersPage.createdAtCol")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => {
                  const isSelected = String(ord.id) === String(selectedId);
                  return (
                    <tr
                      key={ord.id}
                      className={`cashier-delivery-pick-row ${
                        isSelected ? "is-selected" : ""
                      }`}
                      onClick={() => handleSelectOrder(ord)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleSelectOrder(ord);
                        }
                      }}
                      tabIndex={disabled ? -1 : 0}
                      role="radio"
                      aria-checked={isSelected}
                    >
                      <td>
                        <span className="mono-ltr" dir="ltr">
                          {ord.order_number || `#${ord.id}`}
                        </span>
                      </td>
                      <td className="item-name-cell">
                        {ord.customer_name || ord.customer?.name || "—"}
                      </td>
                      <td>
                        <span className="mono-ltr" dir="ltr">
                          {ord.customer_phone || ord.customer?.phone || "—"}
                        </span>
                      </td>
                      <td className="cashier-delivery-address-cell">
                        {ord.delivery_address || "—"}
                      </td>
                      <td className="amount-cell total-amount-cell">
                        {formatDeliveryOrderMoney(ord.total_amount, currency)}
                      </td>
                      <td>{formatDeliveryOrderDate(ord.created_at, isRTL)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!listError && lastPage > 1 && (
          <div className="pagination-row cashier-delivery-pick-pagination">
            <button
              type="button"
              className="pagination-btn"
              disabled={listLoading || disabled || currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
              <span>{t("cashierDeliveryOrdersPage.prevPage")}</span>
            </button>
            <span className="pagination-info">
              {t("cashierDeliveryOrdersPage.paginationInfo")
                .replace("{current}", String(currentPage))
                .replace("{last}", String(lastPage))
                .replace("{total}", String(pagination.total ?? 0))}
            </span>
            <button
              type="button"
              className="pagination-btn"
              disabled={listLoading || disabled || currentPage >= lastPage}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <span>{t("cashierDeliveryOrdersPage.nextPage")}</span>
              {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
            </button>
          </div>
        )}
      </div>

      {/* Selected Order Preview */}
      {!selectedId ? (
        <div className="cashier-delivery-type-note">
          <FiTruck size={15} />
          <span>{t("cashierInvoicesPage.selectDeliveryOrderHint")}</span>
        </div>
      ) : detailsLoading ? (
        <div className="cashier-form-section">
          <div className="delivery-modal-loading">
            <div className="delivery-spinner" />
            <p>{t("cashierDeliveryOrdersPage.loadingDetails")}</p>
          </div>
        </div>
      ) : detailsError ? (
        <div className="cashier-form-section">
          <div className="delivery-modal-error">
            <FiAlertTriangle size={26} />
            <p>{detailsError}</p>
            <button
              type="button"
              className="retry-action-btn"
              onClick={() => loadDetails(selectedId)}
            >
              {t("cashierDeliveryOrdersPage.retry")}
            </button>
          </div>
        </div>
      ) : details ? (
        <>
          {!previewIssuable && (
            <div className="cashier-form-banner-error" role="alert">
              {t("cashierDeliveryOrdersPage.alreadyInvoicedError")}
            </div>
          )}

          {/* Customer & Delivery */}
          <div className="cashier-form-section">
            <div className="cashier-form-section-header">
              <h4 className="cashier-form-section-title">
                <FiUser size={16} />
                <span>{t("cashierDeliveryOrdersPage.customerInfoSection")}</span>
              </h4>
              <span className="mono-ltr" dir="ltr">
                {details.order_number || `#${details.id}`}
              </span>
            </div>
            <div className="delivery-details-grid">
              <div className="delivery-detail-item">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.customerCol")}
                </span>
                <span className="value">{previewCustomerName}</span>
              </div>
              <div className="delivery-detail-item">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.customerPhoneCol")}
                </span>
                <span className="value ltr-value" dir="ltr">
                  {previewCustomerPhone}
                </span>
              </div>
              <div className="delivery-detail-item">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.statusCol")}
                </span>
                <span
                  className={`delivery-status-badge ${previewStatusMeta?.badgeClass || ""}`}
                >
                  {previewStatusMeta?.label}
                </span>
              </div>
              <div className="delivery-detail-item">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatDeliveryOrderDate(details.created_at, isRTL, true)}
                </span>
              </div>
              <div className="delivery-detail-item delivery-detail-full">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.deliveryAddressCol")}
                </span>
                <span className="value">{details.delivery_address || "—"}</span>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="cashier-form-section">
            <h4 className="cashier-form-section-title">
              <FiPackage size={16} />
              <span>
                {t("cashierDeliveryOrdersPage.itemsSection")} ({previewItems.length})
              </span>
            </h4>
            {previewItems.length === 0 ? (
              <p className="delivery-no-items">
                {t("cashierDeliveryOrdersPage.noItems")}
              </p>
            ) : (
              <div className="delivery-items-table-wrapper">
                <table
                  className="delivery-items-table"
                  dir={isRTL ? "rtl" : "ltr"}
                >
                  <thead>
                    <tr>
                      <th>{t("offlineInvoicesPage.productName")}</th>
                      <th>{t("offlineInvoicesPage.barcode")}</th>
                      <th>{t("offlineInvoicesPage.quantity")}</th>
                      <th>{t("offlineInvoicesPage.unitPrice")}</th>
                      <th>{t("offlineInvoicesPage.lineTotal")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewItems.map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td className="item-name-cell">
                          {item.product_name ||
                            (isRTL
                              ? item.product?.name_ar || item.product?.name_en
                              : item.product?.name_en || item.product?.name_ar) ||
                            "—"}
                        </td>
                        <td>
                          <span className="mono-ltr" dir="ltr">
                            {item.barcode || item.product?.barcode || "—"}
                          </span>
                        </td>
                        <td className="qty-cell">{item.quantity ?? 0}</td>
                        <td className="amount-cell">
                          {formatDeliveryOrderMoney(item.unit_price, currency)}
                        </td>
                        <td className="amount-cell total-amount-cell">
                          {formatDeliveryOrderMoney(item.line_total, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Financial Summary */}
          <div className="cashier-summary-box">
            <h4 className="cashier-form-section-title">
              <FiDollarSign size={16} />
              <span>{t("offlineInvoicesPage.financialSummarySection")}</span>
            </h4>
            <div className="cashier-summary-row">
              <span>{t("offlineInvoicesPage.subtotal")}</span>
              <strong>{formatDeliveryOrderMoney(details.subtotal, currency)}</strong>
            </div>
            <div className="cashier-summary-row">
              <span>
                {t("offlineInvoicesPage.discountAmount")}
                {details.discount_type
                  ? ` (${getDeliveryDiscountTypeLabel(details.discount_type, t)}${
                      details.discount_value !== null &&
                      details.discount_value !== undefined
                        ? ` — ${details.discount_value}`
                        : ""
                    })`
                  : ""}
              </span>
              <strong className="discount-cell">
                {formatDeliveryOrderMoney(details.discount_amount, currency)}
              </strong>
            </div>
            <div className="cashier-summary-row">
              <span>{t("offlineInvoicesPage.shippingFee")}</span>
              <strong>
                {formatDeliveryOrderMoney(details.shipping_fee, currency)}
              </strong>
            </div>
            <div className="cashier-summary-row total-row">
              <span>{t("offlineInvoicesPage.totalAmount")}</span>
              <strong>
                {formatDeliveryOrderMoney(details.total_amount, currency)}
              </strong>
            </div>
            <p className="cashier-summary-note">
              {t("cashierDeliveryOrdersPage.issueConfirmationNote")}
            </p>
          </div>

          {previewNotes && (
            <div className="cashier-form-section">
              <h4 className="cashier-form-section-title">
                <FiMessageSquare size={16} />
                <span>{t("cashierDeliveryOrdersPage.customerNotes")}</span>
              </h4>
              <p className="cashier-delivery-notes-text">{previewNotes}</p>
            </div>
          )}
        </>
      ) : null}
    </>
  );
}
