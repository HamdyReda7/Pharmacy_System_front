import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiBell,
  FiCheck,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiExternalLink,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { notificationService } from "../../../../services/notificationService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatNotificationDate,
  getNotificationTypeMeta,
  resolveValidActionRoute,
} from "../../../../components/NotificationCenter/notificationHelpers";
import {
  NotificationDeleteModal,
  NotificationDetailsModal,
} from "../../../../components/NotificationCenter/NotificationModals";
import "./Notifications.css";

const PAGE_SIZE = 15;

export default function Notifications() {
  const { token, user } = useAuth();
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const isRTL = language === "ar";

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: PAGE_SIZE,
    total: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [selectedNotification, setSelectedNotification] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimeoutRef.current);
  }, []);

  const fetchNotifications = useCallback(
    async (isRefresh = false) => {
      if (!token) {
        setNotifications([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await notificationService.getNotifications(
          {
            page: currentPage,
            per_page: PAGE_SIZE,
            unread_only: unreadOnly,
          },
          token,
          language
        );

        if (res?.success !== false) {
          setNotifications(Array.isArray(res.data) ? res.data : []);
          if (res.unread_count !== undefined) {
            setUnreadCount(Number(res.unread_count) || 0);
          }
          setPagination(
            res.pagination || {
              current_page: currentPage,
              last_page: 1,
              per_page: PAGE_SIZE,
              total: Array.isArray(res.data) ? res.data.length : 0,
            }
          );
        } else {
          throw new Error(
            resolveLocalizedMessage(
              res?.message,
              language === "ar"
                ? "حدث خطأ أثناء تحميل الإشعارات."
                : "Failed to load notifications.",
              language
            )
          );
        }
      } catch (err) {
        console.error("Error fetching notifications page:", err);
        const msg = resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "حدث خطأ أثناء تحميل الإشعارات."
            : "Failed to load notifications.",
          language
        );
        if (isRefresh) {
          showToast(msg, "error");
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, language, currentPage, unreadOnly, showToast]
  );

  useEffect(() => {
    fetchNotifications(false);
  }, [fetchNotifications]);

  // API 3: Mark Single as Read (ONLY via Mark as Read button)
  const handleMarkAsRead = async (notif, e) => {
    e.stopPropagation();
    if (!notif?.id || notif.is_read || busyId || markingAll) return;

    setBusyId(notif.id);
    try {
      const res = await notificationService.markAsRead(
        notif.id,
        token,
        language
      );
      if (res?.success) {
        const updatedItem = res.data || {};
        setNotifications((prev) => {
          const next = prev.map((item) =>
            item.id === notif.id
              ? {
                  ...item,
                  is_read: true,
                  read_at: updatedItem.read_at ?? item.read_at,
                }
              : item
          );
          return unreadOnly ? next.filter((item) => !item.is_read) : next;
        });
        if (res.unread_count !== undefined) {
          setUnreadCount(Number(res.unread_count) || 0);
        }
        showToast(
          resolveLocalizedMessage(
            res.message,
            language === "ar"
              ? "تم تحديد الإشعار كمقروء بنجاح."
              : "Notification marked as read.",
            language
          ),
          "success"
        );
      } else {
        throw new Error(res?.message);
      }
    } catch (err) {
      const fallback =
        err?.response?.status === 404
          ? t("notificationsPage.notFoundError")
          : t("notificationsPage.markReadError");
      showToast(
        resolveLocalizedMessage(err?.response?.data?.message, fallback, language),
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  // API 4: Mark All as Read
  const handleMarkAllAsRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);

    try {
      const res = await notificationService.markAllAsRead(token, language);
      if (res?.success) {
        const nowIso = new Date().toISOString();
        if (unreadOnly) {
          setNotifications([]);
        } else {
          setNotifications((prev) =>
            prev.map((item) => ({
              ...item,
              is_read: true,
              read_at: item.read_at || nowIso,
            }))
          );
        }
        setUnreadCount(
          res.unread_count !== undefined ? Number(res.unread_count) || 0 : 0
        );
        showToast(
          resolveLocalizedMessage(
            res.message,
            language === "ar"
              ? "تم تحديد جميع الإشعارات كمقروءة بنجاح."
              : "All notifications marked as read.",
            language
          ),
          "success"
        );
      } else {
        throw new Error(res?.message);
      }
    } catch (err) {
      showToast(
        resolveLocalizedMessage(
          err?.response?.data?.message,
          t("notificationsPage.markAllReadError"),
          language
        ),
        "error"
      );
    } finally {
      setMarkingAll(false);
    }
  };

  // API 5: Delete Notification
  const handleConfirmDelete = async () => {
    if (!pendingDeleteId || deletingId) return;
    const targetId = pendingDeleteId;
    setDeletingId(targetId);

    try {
      const res = await notificationService.deleteNotification(
        targetId,
        token,
        language
      );
      if (res?.success) {
        const wasLastOnPage = notifications.length <= 1 && currentPage > 1;
        setNotifications((prev) => prev.filter((n) => n.id !== targetId));
        if (res.unread_count !== undefined) {
          setUnreadCount(Number(res.unread_count) || 0);
        }
        setPendingDeleteId(null);
        showToast(
          resolveLocalizedMessage(
            res.message,
            language === "ar"
              ? "تم حذف الإشعار بنجاح."
              : "Notification deleted successfully.",
            language
          ),
          "success"
        );
        if (wasLastOnPage) {
          setCurrentPage((p) => Math.max(1, p - 1));
        }
      } else {
        throw new Error(res?.message);
      }
    } catch (err) {
      const fallback =
        err?.response?.status === 404
          ? t("notificationsPage.notFoundError")
          : t("notificationsPage.deleteError");
      showToast(
        resolveLocalizedMessage(err?.response?.data?.message, fallback, language),
        "error"
      );
      setPendingDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const hasUnreadInList = notifications.some((n) => !n.is_read);
  const showMarkAllBtn = unreadCount > 0 || hasUnreadInList;

  return (
    <div className="notifications-page-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" style={{ color: "#10b981" }} />
            ) : (
              <FiAlertCircle className="toast-icon" style={{ color: "#ef4444" }} />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="notifications-page-header">
        <div>
          <div className="notifications-title-row">
            <h1 className="dashboard-page-title">
              {t("notificationsPage.title")}
            </h1>
            {unreadCount > 0 && (
              <span className="notifications-unread-pill">
                {unreadCount} {t("notificationsPage.unreadLabel")}
              </span>
            )}
          </div>
          <p className="dashboard-page-subtitle">
            {t("notificationsPage.subtitle")}
          </p>
        </div>

        {showMarkAllBtn && (
          <button
            type="button"
            className="notifications-mark-all-primary"
            onClick={handleMarkAllAsRead}
            disabled={markingAll || loading || refreshing}
          >
            <FiCheckCircle size={16} />
            <span>{t("notificationsPage.markAllAsRead")}</span>
          </button>
        )}
      </div>

      {/* Controls Container */}
      <div className="controls-row">
        <div className="notifications-filter-pills">
          <button
            type="button"
            className={`notifications-filter-pill ${
              !unreadOnly ? "active" : ""
            }`}
            onClick={() => {
              setUnreadOnly(false);
              setCurrentPage(1);
            }}
          >
            {t("notificationsPage.allTab")}
          </button>
          <button
            type="button"
            className={`notifications-filter-pill ${
              unreadOnly ? "active" : ""
            }`}
            onClick={() => {
              setUnreadOnly(true);
              setCurrentPage(1);
            }}
          >
            {t("notificationsPage.unreadTab")}
          </button>
        </div>

        <button
          type="button"
          className="dashboard-refresh-btn"
          onClick={() => fetchNotifications(true)}
          disabled={loading || refreshing}
        >
          <FiRefreshCw
            size={15}
            className={loading || refreshing ? "animate-spin" : ""}
          />
          <span>{t("notificationsPage.refresh")}</span>
        </button>
      </div>

      {/* Main Content */}
      {loading || refreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("notificationsPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchNotifications(false)}
          >
            {t("notificationsPage.retry")}
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="empty-state-card">
          <FiBell size={44} className="empty-icon-svg" />
          <h3>
            {unreadOnly
              ? t("notificationsPage.emptyUnreadTitle")
              : t("notificationsPage.emptyAllTitle")}
          </h3>
          <p>
            {unreadOnly
              ? t("notificationsPage.emptyUnreadSubtitle")
              : t("notificationsPage.emptyAllSubtitle")}
          </p>
        </div>
      ) : (
        <>
          <div className="notifications-list-card">
            {notifications.map((notif) => {
              const { Icon, variant } = getNotificationTypeMeta(notif.type);
              const isBusy = busyId === notif.id || deletingId === notif.id;
              const validRoute = resolveValidActionRoute(
                notif.action_url,
                user?.role
              );

              return (
                <div
                  key={notif.id}
                  className={`notification-page-row ${
                    !notif.is_read ? "unread" : ""
                  }`}
                  onClick={() => setSelectedNotification(notif)}
                >
                  <div className={`notif-type-icon ${variant}`}>
                    <Icon size={18} />
                  </div>

                  <div className="notification-page-content">
                    <div className="notification-page-top">
                      <span className="notification-page-title">
                        {notif.title}
                      </span>
                      <span
                        className={`notif-read-pill ${
                          notif.is_read ? "read" : "unread"
                        }`}
                      >
                        {notif.is_read
                          ? t("notificationsPage.statusRead")
                          : t("notificationsPage.statusUnread")}
                      </span>
                    </div>

                    <p className="notification-page-body">{notif.body}</p>

                    <div className="notification-page-meta">
                      <span>
                        {t("notificationsPage.createdAt")}:{" "}
                        {formatNotificationDate(notif.created_at, isRTL)}
                      </span>
                      {notif.read_at && (
                        <span>
                          • {t("notificationsPage.readAt")}:{" "}
                          {formatNotificationDate(notif.read_at, isRTL)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="notification-page-actions"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {validRoute && (
                      <button
                        type="button"
                        className="notif-item-action-btn"
                        onClick={() => navigate(validRoute)}
                        title={t("notificationsPage.goToPage")}
                      >
                        <FiExternalLink size={14} />
                      </button>
                    )}

                    {!notif.is_read && (
                      <button
                        type="button"
                        className="notif-item-action-btn mark-read"
                        onClick={(e) => handleMarkAsRead(notif, e)}
                        disabled={isBusy || markingAll}
                      >
                        <FiCheck size={14} />
                        <span>{t("notificationsPage.markAsRead")}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="notif-item-action-btn delete"
                      onClick={() => setPendingDeleteId(notif.id)}
                      disabled={isBusy || markingAll}
                    >
                      <FiTrash2 size={14} />
                      <span>{t("notificationsPage.delete")}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {pagination.last_page > 1 && (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                disabled={pagination.current_page <= 1}
                onClick={() => setCurrentPage(pagination.current_page - 1)}
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{t("notificationsPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("notificationsPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => setCurrentPage(pagination.current_page + 1)}
              >
                <span>{t("notificationsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      <NotificationDetailsModal
        notification={selectedNotification}
        isOpen={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        userRole={user?.role}
        onNavigateRoute={(route) => navigate(route)}
      />

      <NotificationDeleteModal
        isOpen={Boolean(pendingDeleteId)}
        isDeleting={Boolean(deletingId)}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
