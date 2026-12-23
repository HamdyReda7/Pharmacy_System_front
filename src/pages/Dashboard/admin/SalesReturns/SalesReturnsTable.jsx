import { useState, useRef } from "react";
import { FiEye, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatSalesReturnDate,
  getSalesReturnStatusMeta,
} from "./salesReturnHelpers";

function SalesReturnRow({ item, isRTL, t, onViewDetails }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const statusMeta = getSalesReturnStatusMeta(item.status, t);

  return (
    <tr>
      {/* 1. Return Number */}
      <td>
        <span className="return-number-cell" dir="ltr">
          {item.return_number || "—"}
        </span>
      </td>

      {/* 2. Cashier */}
      <td>
        <span className="return-cashier-name">
          {item.cashier?.name || "—"}
        </span>
      </td>

      {/* 3. Items Count */}
      <td className="qty-cell">
        <span className="items-count-badge">{item.items_count ?? 0}</span>
      </td>

      {/* 4. Total Returned Quantity */}
      <td className="qty-cell">
        <span className="returned-qty-badge">
          {item.total_returned_quantity ?? 0}
        </span>
      </td>

      {/* 5. Status */}
      <td>
        <span className={`return-status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 6. Notes */}
      {/* <td className="return-notes-cell">{item.notes || "—"}</td> */}

      {/* 7. Created At */}
      <td className="nowrap-cell">
        {formatSalesReturnDate(item.created_at, isRTL, true)}
      </td>

      {/* 8. Actions */}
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
            aria-label={t("salesReturnsPage.actions")}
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
                onViewDetails(item);
              }}
            >
              <FiEye size={15} />
              <span>{t("salesReturnsPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function SalesReturnsTable({
  returns,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="returns-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table className="admin-returns-table" dir={isRTL ? "rtl" : "ltr"}>
        <thead>
          <tr>
            <th>{t("salesReturnsPage.returnNumber")}</th>
            <th>{t("salesReturnsPage.cashier")}</th>
            <th>{t("salesReturnsPage.itemsCount")}</th>
            <th>{t("salesReturnsPage.totalReturnedQty")}</th>
            <th>{t("salesReturnsPage.status")}</th>
            {/* <th>{t("salesReturnsPage.notes")}</th> */}
            <th>{t("salesReturnsPage.createdAt")}</th>
            <th>{t("salesReturnsPage.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {returns.map((item) => (
            <SalesReturnRow
              key={item.id}
              item={item}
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
