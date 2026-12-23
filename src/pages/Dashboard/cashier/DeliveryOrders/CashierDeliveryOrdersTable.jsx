import { useRef, useState } from "react";
import { FiCreditCard, FiEye, FiFilePlus, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import { canIssueDeliveryOrderInvoice } from "../Invoices/cashierInvoiceHelpers";

function CashierDeliveryOrderRow({
  order,
  isRTL,
  t,
  onViewDetails,
  onIssueInvoice,
  onViewIssuedInvoice,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const currency = t("orders.currency");
  const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
  const customerName = order.customer_name || order.customer?.name || "—";
  const customerPhone = order.customer_phone || order.customer?.phone || "—";
  const deliveryAddress = order.delivery_address || "—";
  const itemsCount = Array.isArray(order.items)
    ? order.items.length
    : order.items_count ?? 0;

  const canIssue = canIssueDeliveryOrderInvoice(order);
  const linkedInvoiceId = order.invoice_id ?? order.invoice?.id ?? null;
  const hasLinkedInvoice =
    linkedInvoiceId !== null &&
    linkedInvoiceId !== undefined &&
    linkedInvoiceId !== "";
  const linkedInvoiceLabel =
    order.invoice?.invoice_number ||
    (hasLinkedInvoice ? `#${linkedInvoiceId}` : null);

  return (
    <tr>
      {/* 1. Order Number */}
      <td>
        <span className="delivery-order-number-cell" dir="ltr">
          {order.order_number || `#${order.id}`}
        </span>
      </td>

      {/* 2. Customer Name */}
      <td>
        <span className="delivery-customer-name">{customerName}</span>
      </td>

      {/* 3. Customer Phone */}
      <td className="nowrap-cell">
        <span className="ltr-inline" dir="ltr">
          {customerPhone}
        </span>
      </td>

      {/* 4. Delivery Address */}
      <td className="delivery-address-cell">{deliveryAddress}</td>

      {/* 5. Items Count */}
      <td className="qty-cell">
        <span className="items-count-badge">{itemsCount}</span>
      </td>

      {/* 6. Total Amount */}
      <td className="amount-cell total-amount-cell">
        {formatDeliveryOrderMoney(order.total_amount, currency)}
      </td>

      {/* 7. Status */}
      <td>
        <span className={`delivery-status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 8. Linked Invoice */}
      <td className="nowrap-cell">
        {hasLinkedInvoice ? (
          <button
            type="button"
            className="cashier-delivery-invoice-chip-btn"
            dir="ltr"
            onClick={() =>
              onViewIssuedInvoice(
                order.invoice || {
                  id: linkedInvoiceId,
                  invoice_number: order.invoice?.invoice_number,
                }
              )
            }
          >
            <FiCreditCard size={13} />
            <span>{linkedInvoiceLabel}</span>
          </button>
        ) : (
          <span className="muted-text">—</span>
        )}
      </td>

      {/* 9. Created At */}
      <td className="nowrap-cell">
        {formatDeliveryOrderDate(order.created_at, isRTL, true)}
      </td>

      {/* 10. Actions */}
      <td>
        <div className="actions-menu-container">
          <button
            ref={triggerRef}
            type="button"
            className="actions-trigger-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown((prev) => !prev);
            }}
            aria-label={t("deliveryOrdersPage.actions")}
          >
            <FiMoreVertical size={17} />
          </button>

          <FloatingDropdown
            triggerRef={triggerRef}
            isOpen={showDropdown}
            onClose={() => setShowDropdown(false)}
            dir={isRTL ? "rtl" : "ltr"}
          >
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onViewDetails(order);
              }}
            >
              <FiEye size={15} />
              <span>{t("cashierDeliveryOrdersPage.viewDetails")}</span>
            </button>

            {canIssue && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  onIssueInvoice(order);
                }}
              >
                <FiFilePlus size={15} />
                <span>{t("cashierDeliveryOrdersPage.issueInvoiceAction")}</span>
              </button>
            )}

            {hasLinkedInvoice && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  onViewIssuedInvoice(
                    order.invoice || {
                      id: linkedInvoiceId,
                      invoice_number: order.invoice?.invoice_number,
                    }
                  );
                }}
              >
                <FiCreditCard size={15} />
                <span>{t("cashierDeliveryOrdersPage.viewIssuedInvoice")}</span>
              </button>
            )}
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function CashierDeliveryOrdersTable({
  orders,
  onViewDetails,
  onIssueInvoice,
  onViewIssuedInvoice,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="delivery-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table className="admin-delivery-orders-table" dir={isRTL ? "rtl" : "ltr"}>
        <thead>
          <tr>
            <th>{t("cashierDeliveryOrdersPage.orderNumberCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.customerCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.customerPhoneCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.deliveryAddressCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.itemsCountCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.totalAmountCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.statusCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.invoiceCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.createdAtCol")}</th>
            <th>{t("cashierDeliveryOrdersPage.actionsCol")}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <CashierDeliveryOrderRow
              key={order.id}
              order={order}
              isRTL={isRTL}
              t={t}
              onViewDetails={onViewDetails}
              onIssueInvoice={onIssueInvoice}
              onViewIssuedInvoice={onViewIssuedInvoice}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
