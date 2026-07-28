import React, { useState } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";

export default function OrderCard({ order, language, t }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusTextAndClass = (status) => {
    switch (status.toLowerCase()) {
      case "pending":
        return { text: t("orders.statusPending"), className: "pending" };
      case "confirmed":
        return { text: t("orders.statusConfirmed"), className: "confirmed" };
      case "processing":
        return { text: t("orders.statusProcessing"), className: "processing" };
      case "completed":
        return { text: t("orders.statusCompleted"), className: "completed" };
      case "cancelled":
        return { text: t("orders.statusCancelled"), className: "cancelled" };
      default:
        return { text: status, className: "pending" };
    }
  };

  const statusInfo = getStatusTextAndClass(order.status);
  const currencySymbol = language === "ar" ? "ج.م" : "EGP";

  return (
    <div className="order-card">
      {/* Header section (Number, Status, Date) */}
      <div className="order-card-header">
        <div className="order-info-block">
          <span className="order-num-label">{t("orders.orderNumber")}</span>
          <span className="order-num-val">{order.orderNumber}</span>
        </div>
        <div className="order-header-right">
          <span className={`order-status-badge ${statusInfo.className}`}>
            {statusInfo.text}
          </span>
        </div>
      </div>

      {/* Summary section (Date, Total, View Details Button) */}
      <div className="order-card-summary">
        <div className="order-meta-grid">
          <div className="order-meta-item">
            <span className="meta-label">{t("orders.date")}</span>
            <span className="meta-value">{order.createdAt}</span>
          </div>
          <div className="order-meta-item">
            <span className="meta-label">{t("orders.totalPrice")}</span>
            <span className="meta-value price">
              {order.totalPrice.toFixed(2)} {currencySymbol}
            </span>
          </div>
        </div>
        <button
          className="order-details-toggle-btn"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
        >
          <span>{isExpanded ? t("orders.hideDetails") : t("orders.viewDetails")}</span>
          {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
        </button>
      </div>

      {/* Expanded details section */}
      {isExpanded && (
        <div className="order-details-expanded">
          {/* Notes */}
          {order.notes && order.notes.trim() !== "" && (
            <div className="order-notes-block">
              <div className="notes-label">{t("orders.notes")}</div>
              <p className="notes-text">{order.notes}</p>
            </div>
          )}

          {/* Products */}
          <div className="order-products-section">
            <h4 className="products-section-title">{t("orders.products")}</h4>
            <div className="products-list-wrapper">
              {order.items.map((item, idx) => {
                const productName = item.name[language] || item.name.en || "";
                return (
                  <div key={item.id || idx} className="order-product-row">
                    <img
                      src={item.thumbnail}
                      alt={productName}
                      className="product-row-image"
                      loading="lazy"
                    />
                    <div className="product-row-info">
                      <h5 className="product-row-name" title={productName}>
                        {productName}
                      </h5>
                      <span className="product-row-meta">
                        <span className="meta-qty">
                          {t("orders.quantity")}: {item.quantity}
                        </span>
                        <span className="meta-sep">•</span>
                        <span className="meta-price">
                          {item.price.toFixed(2)} {currencySymbol}
                        </span>
                      </span>
                    </div>
                    <span className="product-row-total">
                      {item.total.toFixed(2)} {currencySymbol}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
