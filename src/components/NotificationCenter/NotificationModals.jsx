import { useEffect } from "react";
import { createPortal } from "react-dom";
import { FiAlertTriangle, FiExternalLink, FiTrash2, FiX } from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import {
  formatNotificationDate,
  getNotificationTypeMeta,
  resolveValidActionRoute,
} from "./notificationHelpers";

export function NotificationDetailsModal({
  notification,
  isOpen,
  onClose,
  userRole,
  onNavigateRoute,
}) {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !notification) return null;

  const { Icon, variant } = getNotificationTypeMeta(notification.type);
  const validRoute = resolveValidActionRoute(notification.action_url, userRole);

  return createPortal(
    <div
      className="notif-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="notif-modal-container"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-details-title"
      >
        <div className="notif-modal-header">
          <div className="notif-modal-title-group">
            <span className={`notif-type-icon ${variant}`}>
              <Icon size={18} />
            </span>
            <h3 id="notif-details-title">
              {t("notificationsPage.detailsTitle")}
            </h3>
          </div>
          <button
            type="button"
            className="notif-modal-close-btn"
            onClick={onClose}
            aria-label={t("notificationsPage.close")}
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="notif-modal-body">
          <div className="notif-detail-heading">{notification.title}</div>
          <p className="notif-detail-body">{notification.body}</p>

          <div className="notif-detail-meta-grid">
            <div className="notif-detail-meta-item">
              <span className="label">{t("notificationsPage.readStatus")}</span>
              <span
                className={`notif-read-pill ${
                  notification.is_read ? "read" : "unread"
                }`}
              >
                {notification.is_read
                  ? t("notificationsPage.statusRead")
                  : t("notificationsPage.statusUnread")}
              </span>
            </div>

            <div className="notif-detail-meta-item">
              <span className="label">{t("notificationsPage.createdAt")}</span>
              <span className="value">
                {formatNotificationDate(notification.created_at, isRTL)}
              </span>
            </div>

            {notification.read_at && (
              <div className="notif-detail-meta-item">
                <span className="label">{t("notificationsPage.readAt")}</span>
                <span className="value">
                  {formatNotificationDate(notification.read_at, isRTL)}
                </span>
              </div>
            )}

            {notification.entity_type && (
              <div className="notif-detail-meta-item">
                <span className="label">
                  {t("notificationsPage.entityType")}
                </span>
                <span className="value">{notification.entity_type}</span>
              </div>
            )}

            {notification.entity_id !== null &&
              notification.entity_id !== undefined && (
                <div className="notif-detail-meta-item">
                  <span className="label">
                    {t("notificationsPage.entityId")}
                  </span>
                  <span className="value" dir="ltr">
                    #{notification.entity_id}
                  </span>
                </div>
              )}
          </div>
        </div>

        <div className="notif-modal-footer">
          {validRoute && (
            <button
              type="button"
              className="notif-primary-btn"
              onClick={() => {
                onClose();
                onNavigateRoute(validRoute);
              }}
            >
              <FiExternalLink size={15} />
              <span>{t("notificationsPage.goToPage")}</span>
            </button>
          )}
          <button
            type="button"
            className="notif-secondary-btn"
            onClick={onClose}
          >
            {t("notificationsPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function NotificationDeleteModal({
  isOpen,
  isDeleting,
  onConfirm,
  onCancel,
}) {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isDeleting) onCancel();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDeleting, onCancel]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="notif-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div
        className="notif-modal-container notif-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-delete-title"
      >
        <div className="notif-modal-header">
          <div className="notif-modal-title-group">
            <span className="notif-type-icon danger">
              <FiAlertTriangle size={18} />
            </span>
            <h3 id="notif-delete-title">
              {t("notificationsPage.confirmDeleteTitle")}
            </h3>
          </div>
          <button
            type="button"
            className="notif-modal-close-btn"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label={t("notificationsPage.close")}
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="notif-modal-body">
          <p className="notif-confirm-text">
            {t("notificationsPage.confirmDeleteMessage")}
          </p>
        </div>

        <div className="notif-modal-footer">
          <button
            type="button"
            className="notif-secondary-btn"
            onClick={onCancel}
            disabled={isDeleting}
          >
            {t("notificationsPage.cancelBtn")}
          </button>
          <button
            type="button"
            className="notif-danger-btn"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            <FiTrash2 size={15} />
            <span>{t("notificationsPage.confirmDeleteBtn")}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
