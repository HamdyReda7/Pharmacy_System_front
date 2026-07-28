import React from "react";
import { FiX } from "react-icons/fi";

export default function OrderDetailsModal({ order, isOpen, onClose, language, t }) {
  if (!isOpen || !order) return null;

  const currencySymbol = language === "ar" ? "ج.م" : "EGP";

  const getStatusText = (status) => {
    switch (status.toLowerCase()) {
      case "pending":
        return t("orders.statusPending");
      case "confirmed":
        return t("orders.statusConfirmed");
      case "processing":
        return t("orders.statusProcessing");
      case "completed":
        return t("orders.statusCompleted");
      case "cancelled":
        return t("orders.statusCancelled");
      default:
        return status;
    }
  };

  return (
    <div className="modal-backdrop-overlay" onClick={onClose}>
      <div className="details-modal-window" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header-row">
          <h3>{t("orders.title")} - {order.orderNumber}</h3>
          <button className="modal-close-icon-btn" onClick={onClose} aria-label="Close modal">
            <FiX size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="modal-scrollable-body">
          {/* Order Summary Block */}
          <div className="info-section-block">
            <h4 className="section-block-title">{language === "ar" ? "ملخص الطلب" : "Order Summary"}</h4>
            <div className="details-info-grid">
              <div className="detail-data-item">
                <span className="data-label">{t("orders.orderNumber")}</span>
                <span className="data-value">{order.orderNumber}</span>
              </div>
              <div className="detail-data-item">
                <span className="data-label">{t("orders.status")}</span>
                <span className={`data-value order-status-badge ${order.status.toLowerCase()}`}>
                  {getStatusText(order.status)}
                </span>
              </div>
              <div className="detail-data-item">
                <span className="data-label">{t("orders.date")}</span>
                <span className="data-value">{order.createdAt}</span>
              </div>
              <div className="detail-data-item">
                <span className="data-label">{t("orders.totalPrice")}</span>
                <span className="data-value price">
                  {order.totalPrice.toFixed(2)} {currencySymbol}
                </span>
              </div>
            </div>
          </div>

          {/* Customer Info Block */}
          <div className="info-section-block">
            <h4 className="section-block-title">{t("orders.customerInfo") || (language === "ar" ? "بيانات العميل" : "Customer Information")}</h4>
            <div className="details-info-grid">
              <div className="detail-data-item">
                <span className="data-label">{t("orders.customerName") || (language === "ar" ? "الاسم" : "Name")}</span>
                <span className="data-value">{order.customerName}</span>
              </div>
              <div className="detail-data-item">
                <span className="data-label">{t("orders.phone") || (language === "ar" ? "الهاتف" : "Phone")}</span>
                <span className="data-value">{order.customerPhone}</span>
              </div>
              <div className="detail-data-item">
                <span className="data-label">{t("orders.governorate") || (language === "ar" ? "المحافظة" : "Governorate")}</span>
                <span className="data-value">{order.governorate}</span>
              </div>
              <div className="detail-data-item">
                <span className="data-label">{t("orders.address") || (language === "ar" ? "العنوان" : "Address")}</span>
                <span className="data-value">{order.address}</span>
              </div>
              {order.notes && order.notes.trim() !== "" && (
                <div className="detail-data-item span-full">
                  <span className="data-label">{t("orders.notes")}</span>
                  <span className="data-value" style={{ fontWeight: "normal", color: "var(--text-secondary)" }}>
                    {order.notes}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Products List Block */}
          <div className="info-section-block">
            <h4 className="section-block-title">{t("orders.products")}</h4>
            <div className="modal-products-list">
              {order.items.map((item, idx) => {
                const name = item.name[language] || item.name.en || "";
                return (
                  <div key={item.id || idx} className="modal-product-item-row">
                    <img
                      src={item.thumbnail}
                      alt={name}
                      className="modal-product-img"
                      loading="lazy"
                    />
                    <div className="modal-product-info">
                      <h5 className="modal-product-name" title={name}>{name}</h5>
                      <span className="modal-product-meta">
                        {item.quantity} x {item.price.toFixed(2)} {currencySymbol}
                      </span>
                    </div>
                    <span className="modal-product-total-val">
                      {item.total.toFixed(2)} {currencySymbol}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="modal-footer-row">
          <button className="modal-close-btn-footer" onClick={onClose}>
            {language === "ar" ? "إغلاق" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
