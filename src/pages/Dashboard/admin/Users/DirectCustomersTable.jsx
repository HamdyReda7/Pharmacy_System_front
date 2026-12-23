import { useState, useRef } from "react";
import { FiEye, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import { formatInvoiceDate } from "../OfflineInvoices/invoiceHelpers";

function DirectCustomerRow({ customer, isRTL, t, onViewDetails }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const initials = customer.name
    ? customer.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "CU";

  return (
    <tr>
      {/* 1. Name + Avatar Initials */}
      <td>
        <div className="user-user-cell">
          <div className="user-avatar-placeholder">{initials}</div>
          <div className="user-name-sub">
            <span className="user-full-name">{customer.name || "—"}</span>
          </div>
        </div>
      </td>

      {/* 2. Phone */}
      <td className="nowrap-cell">
        <span className="ltr-inline" dir="ltr">
          {customer.phone || "—"}
        </span>
      </td>

      {/* 3. Address */}
      <td>{customer.address || "—"}</td>

      {/* 4. Invoices Count */}
      <td className="qty-cell">
        <span className="invoices-count-badge">
          {customer.invoices_count ?? 0}
        </span>
      </td>

      {/* 5. Created At */}
      <td className="nowrap-cell">
        {formatInvoiceDate(customer.created_at, isRTL, true)}
      </td>

      {/* 6. Actions */}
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
            aria-label={t("customersPage.actions")}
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
                onViewDetails(customer);
              }}
            >
              <FiEye size={15} />
              <span>{t("customersPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function DirectCustomersTable({
  customers,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="table-responsive-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table
        className="dashboard-users-table direct-customers-table"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <thead>
          <tr>
            <th>{t("customersPage.name")}</th>
            <th>{t("customersPage.phone")}</th>
            <th>{t("customersPage.address")}</th>
            <th>{t("customersPage.invoicesCount")}</th>
            <th>{t("customersPage.createdAt")}</th>
            <th>{t("customersPage.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <DirectCustomerRow
              key={customer.id}
              customer={customer}
              isRTL={isRTL}
              t={t}
              onViewDetails={onViewDetails}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
