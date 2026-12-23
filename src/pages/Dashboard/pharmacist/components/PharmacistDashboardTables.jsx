import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiArrowRight,
  FiClock,
  FiEye,
  FiPackage,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import { getPaymentStatusMeta } from "../../admin/OfflineInvoices/invoiceHelpers";
import {
  formatPrescriptionDate,
  getPharmacistPrescriptionStatusMeta,
} from "../Prescriptions/pharmacistPrescriptionHelpers";

export function RecentOrdersSection({
  orders,
  hasError,
  onRetry,
  onViewOrder,
  limit,
  onChangeLimit,
  isRTL,
}) {
  const { t } = useTranslation();
  const currency = t("orders.currency");

  return (
    <div className="dashboard-section-block">
      <div className="pharmacist-section-header">
        <h2 className="dashboard-section-heading">
          {t("pharmacistDashboardOverview.recentOrdersTitle")}
        </h2>

        <div className="pharmacist-section-actions">
          <div className="pharmacist-limit-toggle">
            <button
              type="button"
              className={`pharmacist-limit-btn ${limit === 5 ? "active" : ""}`}
              onClick={() => onChangeLimit(5)}
            >
              {t("pharmacistDashboardOverview.showLatest5")}
            </button>
            <button
              type="button"
              className={`pharmacist-limit-btn ${limit === 10 ? "active" : ""}`}
              onClick={() => onChangeLimit(10)}
            >
              {t("pharmacistDashboardOverview.showLatest10")}
            </button>
          </div>

          <Link
            to="/pharmacist-dashboard/orders"
            className="pharmacist-view-all-link"
          >
            <span>{t("pharmacistDashboardOverview.viewAllOrders")}</span>
            {isRTL ? <FiArrowLeft size={14} /> : <FiArrowRight size={14} />}
          </Link>
        </div>
      </div>

      {hasError ? (
        <div className="pharmacist-section-error-card">
          <span>{t("pharmacistDashboardOverview.sectionError")}</span>
          <button type="button" className="retry-action-btn" onClick={onRetry}>
            {t("pharmacistDashboardOverview.retry")}
          </button>
        </div>
      ) : (
        <div className="dashboard-table-card">
          {orders.length === 0 ? (
            <p className="dashboard-empty-msg">
              {t("pharmacistDashboardOverview.recentOrdersEmpty")}
            </p>
          ) : (
            <div className="dashboard-table-wrapper">
              <table
                className="dashboard-report-table"
                dir={isRTL ? "rtl" : "ltr"}
              >
                <thead>
                  <tr>
                    <th>{t("pharmacistDashboardOverview.orderNumberCol")}</th>
                    <th>{t("pharmacistDashboardOverview.customerCol")}</th>
                    <th>{t("pharmacistDashboardOverview.itemsCountCol")}</th>
                    <th>{t("pharmacistDashboardOverview.totalValueCol")}</th>
                    <th>{t("pharmacistDashboardOverview.orderStatusCol")}</th>
                    <th>{t("pharmacistDashboardOverview.paymentStatusCol")}</th>
                    <th>{t("pharmacistDashboardOverview.orderDateCol")}</th>
                    <th>{t("pharmacistDashboardOverview.actionsCol")}</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const statusMeta = getDeliveryOrderStatusMeta(
                      order.status,
                      t
                    );
                    const paymentMeta = getPaymentStatusMeta(
                      order.payment_status,
                      t
                    );
                    const itemsCount = Array.isArray(order.items)
                      ? order.items.length
                      : order.items_count ?? 0;

                    return (
                      <tr key={order.id}>
                        <td>
                          <span className="mono-chip" dir="ltr">
                            {order.order_number || `#${order.id}`}
                          </span>
                        </td>
                        <td className="bold-cell">
                          {order.customer?.name || order.customer_name || "—"}
                        </td>
                        <td>{itemsCount}</td>
                        <td className="amount-highlight">
                          {formatDeliveryOrderMoney(
                            order.total_amount,
                            currency
                          )}
                        </td>
                        <td>
                          <span
                            className={`delivery-status-badge ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`payment-status-badge ${paymentMeta.badgeClass}`}
                          >
                            {paymentMeta.label}
                          </span>
                        </td>
                        <td>
                          {formatDeliveryOrderDate(
                            order.created_at,
                            isRTL,
                            true
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="pharmacist-table-detail-btn"
                            onClick={() => onViewOrder(order)}
                          >
                            <FiEye size={14} />
                            <span>
                              {t("pharmacistDashboardOverview.viewDetails")}
                            </span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function RecentPrescriptionsSection({
  prescriptions,
  hasError,
  onRetry,
  onViewPrescription,
  limit,
  onChangeLimit,
  isRTL,
}) {
  const { t } = useTranslation();

  return (
    <div className="dashboard-section-block">
      <div className="pharmacist-section-header">
        <h2 className="dashboard-section-heading">
          {t("pharmacistDashboardOverview.recentPrescriptionsTitle")}
        </h2>

        <div className="pharmacist-section-actions">
          <div className="pharmacist-limit-toggle">
            <button
              type="button"
              className={`pharmacist-limit-btn ${limit === 5 ? "active" : ""}`}
              onClick={() => onChangeLimit(5)}
            >
              {t("pharmacistDashboardOverview.showLatest5")}
            </button>
            <button
              type="button"
              className={`pharmacist-limit-btn ${limit === 10 ? "active" : ""}`}
              onClick={() => onChangeLimit(10)}
            >
              {t("pharmacistDashboardOverview.showLatest10")}
            </button>
          </div>

          <Link
            to="/pharmacist-dashboard/prescriptions"
            className="pharmacist-view-all-link"
          >
            <span>{t("pharmacistDashboardOverview.viewAllPrescriptions")}</span>
            {isRTL ? <FiArrowLeft size={14} /> : <FiArrowRight size={14} />}
          </Link>
        </div>
      </div>

      {hasError ? (
        <div className="pharmacist-section-error-card">
          <span>{t("pharmacistDashboardOverview.sectionError")}</span>
          <button type="button" className="retry-action-btn" onClick={onRetry}>
            {t("pharmacistDashboardOverview.retry")}
          </button>
        </div>
      ) : (
        <div className="dashboard-table-card">
          {prescriptions.length === 0 ? (
            <p className="dashboard-empty-msg">
              {t("pharmacistDashboardOverview.recentPrescriptionsEmpty")}
            </p>
          ) : (
            <div className="dashboard-table-wrapper">
              <table
                className="dashboard-report-table"
                style={{ minWidth: "540px" }}
                dir={isRTL ? "rtl" : "ltr"}
              >
                <thead>
                  <tr>
                    <th>
                      {t("pharmacistDashboardOverview.prescriptionNumberCol")}
                    </th>
                    <th>{t("pharmacistDashboardOverview.customerCol")}</th>
                    <th>
                      {t("pharmacistDashboardOverview.prescriptionDateCol")}
                    </th>
                    <th>
                      {t("pharmacistDashboardOverview.prescriptionStatusCol")}
                    </th>
                    <th>{t("pharmacistDashboardOverview.actionsCol")}</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((rx) => {
                    const statusMeta = getPharmacistPrescriptionStatusMeta(
                      rx.status,
                      t
                    );
                    return (
                      <tr key={rx.id}>
                        <td>
                          <span className="mono-chip" dir="ltr">
                            {rx.prescription_number || `#${rx.id}`}
                          </span>
                        </td>
                        <td className="bold-cell">{rx.customer_name || "—"}</td>
                        <td>
                          {formatPrescriptionDate(rx.created_at, isRTL, true)}
                        </td>
                        <td>
                          <span
                            className={`prescription-status-badge ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="pharmacist-table-detail-btn"
                            onClick={() => onViewPrescription(rx)}
                          >
                            <FiEye size={14} />
                            <span>
                              {t("pharmacistDashboardOverview.viewDetails")}
                            </span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function InventoryAlertsSection({
  alerts,
  hasProductsError,
  hasBatchesError,
  onRetry,
  onViewProduct,
  isRTL,
}) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("out_of_stock");

  const {
    outOfStockAlerts = [],
    lowStockAlerts = [],
    expiryAlerts = [],
  } = alerts;

  const getProductName = (prod) => {
    if (!prod) return "—";
    return isRTL
      ? prod.name_ar || prod.name_en || prod.name || "—"
      : prod.name_en || prod.name_ar || prod.name || "—";
  };

  return (
    <div className="dashboard-section-block">
      <div className="pharmacist-section-header">
        <h2 className="dashboard-section-heading">
          {t("pharmacistDashboardOverview.alertsSection")}
        </h2>

        <div className="pharmacist-section-actions">
          <Link
            to="/pharmacist-dashboard/products"
            className="pharmacist-view-all-link"
          >
            <span>{t("pharmacistDashboardOverview.manageProducts")}</span>
            {isRTL ? <FiArrowLeft size={14} /> : <FiArrowRight size={14} />}
          </Link>
          <Link
            to="/pharmacist-dashboard/batches"
            className="pharmacist-view-all-link"
          >
            <span>{t("pharmacistDashboardOverview.manageBatches")}</span>
            {isRTL ? <FiArrowLeft size={14} /> : <FiArrowRight size={14} />}
          </Link>
        </div>
      </div>

      {hasProductsError && hasBatchesError ? (
        <div className="pharmacist-section-error-card">
          <span>{t("pharmacistDashboardOverview.sectionError")}</span>
          <button type="button" className="retry-action-btn" onClick={onRetry}>
            {t("pharmacistDashboardOverview.retry")}
          </button>
        </div>
      ) : (
        <div className="pharmacist-alerts-card">
          <div className="dashboard-tabs-row">
            <div className="dashboard-tabs-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "out_of_stock"}
                className={`dashboard-tab-btn ${
                  activeTab === "out_of_stock" ? "active" : ""
                }`}
                onClick={() => setActiveTab("out_of_stock")}
              >
                <FiAlertTriangle size={14} />
                <span>{t("pharmacistDashboardOverview.outOfStockTab")}</span>
                <span className="pharmacist-tab-count">
                  {outOfStockAlerts.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "low_stock"}
                className={`dashboard-tab-btn ${
                  activeTab === "low_stock" ? "active" : ""
                }`}
                onClick={() => setActiveTab("low_stock")}
              >
                <FiPackage size={14} />
                <span>{t("pharmacistDashboardOverview.lowStockTab")}</span>
                <span className="pharmacist-tab-count">
                  {lowStockAlerts.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "expiry"}
                className={`dashboard-tab-btn ${
                  activeTab === "expiry" ? "active" : ""
                }`}
                onClick={() => setActiveTab("expiry")}
              >
                <FiClock size={14} />
                <span>{t("pharmacistDashboardOverview.expiryTab")}</span>
                <span className="pharmacist-tab-count">
                  {expiryAlerts.length}
                </span>
              </button>
            </div>
          </div>

          {activeTab === "out_of_stock" &&
            (outOfStockAlerts.length === 0 ? (
              <p className="dashboard-empty-msg">
                {t("pharmacistDashboardOverview.noOutOfStockAlerts")}
              </p>
            ) : (
              <div className="pharmacist-alerts-list">
                {outOfStockAlerts.map((item) => (
                  <div
                    key={item.product.id}
                    className="pharmacist-alert-item is-danger"
                  >
                    <div className="pharmacist-alert-top">
                      <span className="pharmacist-alert-name">
                        {getProductName(item.product)}
                      </span>
                      <span className="pharmacist-alert-badge danger">
                        {t("pharmacistDashboardOverview.outOfStockBadge")}
                      </span>
                    </div>
                    <div className="pharmacist-alert-meta">
                      <span>
                        {t("pharmacistDashboardOverview.currentQtyLabel")}:{" "}
                        <strong>{item.currentQuantity}</strong>
                      </span>
                      <span>
                        {t("pharmacistDashboardOverview.minStockLabel")}:{" "}
                        <strong>{item.minStockLevel}</strong>
                      </span>
                    </div>
                    <div className="pharmacist-alert-footer">
                      <button
                        type="button"
                        className="pharmacist-table-detail-btn"
                        onClick={() => onViewProduct(item.product)}
                      >
                        <FiEye size={14} />
                        <span>
                          {t("pharmacistDashboardOverview.viewProductDetails")}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {activeTab === "low_stock" &&
            (lowStockAlerts.length === 0 ? (
              <p className="dashboard-empty-msg">
                {t("pharmacistDashboardOverview.noLowStockAlerts")}
              </p>
            ) : (
              <div className="pharmacist-alerts-list">
                {lowStockAlerts.map((item) => (
                  <div
                    key={item.product.id}
                    className="pharmacist-alert-item is-warning"
                  >
                    <div className="pharmacist-alert-top">
                      <span className="pharmacist-alert-name">
                        {getProductName(item.product)}
                      </span>
                      <span className="pharmacist-alert-badge warning">
                        {t("pharmacistDashboardOverview.lowStockBadge")}
                      </span>
                    </div>
                    <div className="pharmacist-alert-meta">
                      <span>
                        {t("pharmacistDashboardOverview.currentQtyLabel")}:{" "}
                        <strong>{item.currentQuantity}</strong>
                      </span>
                      <span>
                        {t("pharmacistDashboardOverview.minStockLabel")}:{" "}
                        <strong>{item.minStockLevel}</strong>
                      </span>
                    </div>
                    <div className="pharmacist-alert-footer">
                      <button
                        type="button"
                        className="pharmacist-table-detail-btn"
                        onClick={() => onViewProduct(item.product)}
                      >
                        <FiEye size={14} />
                        <span>
                          {t("pharmacistDashboardOverview.viewProductDetails")}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {activeTab === "expiry" &&
            (hasBatchesError ? (
              <div className="pharmacist-section-error-card">
                <span>{t("pharmacistDashboardOverview.sectionError")}</span>
                <button
                  type="button"
                  className="retry-action-btn"
                  onClick={onRetry}
                >
                  {t("pharmacistDashboardOverview.retry")}
                </button>
              </div>
            ) : expiryAlerts.length === 0 ? (
              <p className="dashboard-empty-msg">
                {t("pharmacistDashboardOverview.noExpiryAlerts")}
              </p>
            ) : (
              <div className="pharmacist-alerts-list">
                {expiryAlerts.map((item) => {
                  const isExpired = item.alertType === "expired";
                  return (
                    <div
                      key={item.batch.id}
                      className={`pharmacist-alert-item ${
                        isExpired ? "is-danger" : "is-warning"
                      }`}
                    >
                      <div className="pharmacist-alert-top">
                        <span className="pharmacist-alert-name">
                          {getProductName(item.product)}
                        </span>
                        <span
                          className={`pharmacist-alert-badge ${
                            isExpired ? "danger" : "warning"
                          }`}
                        >
                          {isExpired
                            ? t("pharmacistDashboardOverview.expiredBadge")
                            : t(
                                "pharmacistDashboardOverview.expiringSoonBadge"
                              )}
                        </span>
                      </div>
                      <div className="pharmacist-alert-meta">
                        <span>
                          {t("pharmacistDashboardOverview.currentQtyLabel")}:{" "}
                          <strong>{item.currentQuantity}</strong>
                        </span>
                        {item.batch?.batch_number && (
                          <span>
                            {t("pharmacistDashboardOverview.batchLabel")}:{" "}
                            <strong dir="ltr">{item.batch.batch_number}</strong>
                          </span>
                        )}
                        {item.expiryDate && (
                          <span>
                            {t("pharmacistDashboardOverview.expiryDateLabel")}:{" "}
                            <strong>
                              {formatPrescriptionDate(item.expiryDate, isRTL)}
                            </strong>
                          </span>
                        )}
                        {!isExpired && item.daysRemaining !== null && (
                          <span>
                            {t(
                              "pharmacistDashboardOverview.daysRemainingLabel"
                            ).replace("{days}", item.daysRemaining)}
                          </span>
                        )}
                      </div>
                      {(item.product?.id || item.productId) && (
                        <div className="pharmacist-alert-footer">
                          <button
                            type="button"
                            className="pharmacist-table-detail-btn"
                            onClick={() =>
                              onViewProduct(
                                item.product || { id: item.productId }
                              )
                            }
                          >
                            <FiEye size={14} />
                            <span>
                              {t(
                                "pharmacistDashboardOverview.viewProductDetails"
                              )}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
