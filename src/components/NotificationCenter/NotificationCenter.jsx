import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiBell,
  FiCheck,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiTrash2,
} from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import useTranslation from "../../hooks/useTranslation";
import { notificationService } from "../../services/notificationService";
import { resolveLocalizedMessage } from "../../services/categoryService";
import {
  formatNotificationDate,
  getNotificationTypeMeta,
  getNotificationsPageRoute,
  resolveValidActionRoute,
} from "./notificationHelpers";
import {
  NotificationDeleteModal,
  NotificationDetailsModal,
} from "./NotificationModals";
import "./NotificationCenter.css";

const POLL_INTERVAL_MS = 60000;
const POPOVER_PER_PAGE = 8;

export default function NotificationCenter({ showViewAll = false }) {
  const { token, user, isAuthenticated } = useAuth();
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const isRTL = language === "ar";

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: POPOVER_PER_PAGE,
    total: 0,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [selectedNotification, setSelectedNotification] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const containerRef = useRef(null);

  // Fetch unread count from API 2
  const fetchUnreadCount = useCallback(async () => {
    if (!token || !isAuthenticated) return;
    try {
      const res = await notificationService.getUnreadCount(token, language);
      if (res?.success && res?.data?.unread_count !== undefined) {
        setUnreadCount(Number(res.data.unread_count) || 0);
      }
    } catch (err) {
      console.error("Error fetching unread notifications count:", err);
    }
  }, [token, isAuthenticated, language]);

  // Fetch paginated notifications from API 1
  const fetchNotifications = useCallback(
    async (page = currentPage, onlyUnread = unreadOnly) => {
      if (!token || !isAuthenticated) return;
      setLoading(true);
      setError(null);
      setActionError(null);

      try {
        const res = await notificationService.getNotifications(
          {
            page,
            per_page: POPOVER_PER_PAGE,
            unread_only: onlyUnread,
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
              current_page: page,
              last_page: 1,
              per_page: POPOVER_PER_PAGE,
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
        console.error("Error fetching notifications:", err);
        setError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل الإشعارات."
              : "Failed to load notifications.",
            language
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [token, isAuthenticated, language, currentPage, unreadOnly]
  );

  // Initial unread count + reasonable 60s polling
  useEffect(() => {
    if (!token || !isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    fetchUnreadCount();
    const intervalId = setInterval(fetchUnreadCount, POLL_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [token, isAuthenticated, fetchUnreadCount]);

  // Fetch notifications and refresh unread count when popover opens or page/filter changes
  useEffect(() => {
    if (!isOpen) return;
    fetchUnreadCount();
    fetchNotifications(currentPage, unreadOnly);
  }, [isOpen, currentPage, unreadOnly, fetchUnreadCount, fetchNotifications]);

  // Close popover on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  if (!isAuthenticated || !token) return null;

  // API 3: Mark Single Notification as Read (ONLY via explicit Mark as Read button)
  const handleMarkAsRead = async (notification, e) => {
    e.stopPropagation();
    if (!notification?.id || notification.is_read || busyId || markingAll) return;

    setBusyId(notification.id);
    setActionError(null);

    try {
      const res = await notificationService.markAsRead(
        notification.id,
        token,
        language
      );
      if (res?.success) {
        const updatedItem = res.data || {};
        setNotifications((prev) => {
          const next = prev.map((item) =>
            item.id === notification.id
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
      } else {
        throw new Error(res?.message);
      }
    } catch (err) {
      const status = err?.response?.status;
      const fallback =
        status === 404
          ? t("notificationsPage.notFoundError")
          : t("notificationsPage.markReadError");
      setActionError(
        resolveLocalizedMessage(err?.response?.data?.message, fallback, language)
      );
    } finally {
      setBusyId(null);
    }
  };

  // API 4: Mark All Notifications as Read (Note: no `data` in response)
  const handleMarkAllAsRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setActionError(null);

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
      } else {
        throw new Error(res?.message);
      }
    } catch (err) {
      setActionError(
        resolveLocalizedMessage(
          err?.response?.data?.message,
          t("notificationsPage.markAllReadError"),
          language
        )
      );
    } finally {
      setMarkingAll(false);
    }
  };

  // API 5: Delete Notification (with confirmation dialog)
  const handleConfirmDelete = async () => {
    if (!pendingDeleteId || deletingId) return;
    const targetId = pendingDeleteId;
    setDeletingId(targetId);
    setActionError(null);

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
        if (wasLastOnPage) {
          setCurrentPage((p) => Math.max(1, p - 1));
        }
      } else {
        throw new Error(res?.message);
      }
    } catch (err) {
      const status = err?.response?.status;
      const fallback =
        status === 404
          ? t("notificationsPage.notFoundError")
          : t("notificationsPage.deleteError");
      setActionError(
        resolveLocalizedMessage(err?.response?.data?.message, fallback, language)
      );
      setPendingDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  // Clicking title/body opens details or navigates WITHOUT changing `is_read`
  const handleNotificationItemClick = (notification) => {
    const validRoute = resolveValidActionRoute(
      notification.action_url,
      user?.role
    );
    if (validRoute) {
      setIsOpen(false);
      navigate(validRoute);
      return;
    }
    setSelectedNotification(notification);
  };

  const hasUnreadInList = notifications.some((n) => !n.is_read);
  const showMarkAllBtn = unreadCount > 0 || hasUnreadInList;

  return (
    <div
      className="notification-center-wrapper"
      ref={containerRef}
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Bell Icon Trigger */}
      <button
        type="button"
        className={`notif-bell-btn ${isOpen ? "is-open" : ""}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("notificationsPage.title")}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <FiBell size={20} />
        {unreadCount > 0 && (
          <span className="notif-unread-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div
          className="notif-popover"
          role="dialog"
          aria-label={t("notificationsPage.title")}
        >
          <div className="notif-popover-header">
            <div className="notif-popover-title-row">
              <h3>{t("notificationsPage.title")}</h3>
              {unreadCount > 0 && (
                <span className="notif-count-pill">
                  {unreadCount} {t("notificationsPage.unreadLabel")}
                </span>
              )}
            </div>

            {showMarkAllBtn && (
              <button
                type="button"
                className="notif-mark-all-btn"
                onClick={handleMarkAllAsRead}
                disabled={markingAll || loading}
              >
                <FiCheckCircle size={14} />
                <span>{t("notificationsPage.markAllAsRead")}</span>
              </button>
            )}
          </div>

          {/* All / Unread Filter Tabs */}
          <div className="notif-filter-tabs">
            <button
              type="button"
              className={`notif-filter-tab ${!unreadOnly ? "active" : ""}`}
              onClick={() => {
                setUnreadOnly(false);
                setCurrentPage(1);
              }}
            >
              {t("notificationsPage.allTab")}
            </button>
            <button
              type="button"
              className={`notif-filter-tab ${unreadOnly ? "active" : ""}`}
              onClick={() => {
                setUnreadOnly(true);
                setCurrentPage(1);
              }}
            >
              {t("notificationsPage.unreadTab")}
            </button>
          </div>

          {actionError && (
            <div className="notif-action-error">
              <FiAlertCircle size={14} />
              <span>{actionError}</span>
            </div>
          )}

          {/* Body */}
          <div className="notif-popover-list">
            {loading ? (
              <div className="notif-state-box">
                <FiActivity size={28} className="notif-spin-icon animate-spin" />
                <p>{t("notificationsPage.loading")}</p>
              </div>
            ) : error ? (
              <div className="notif-state-box error">
                <FiAlertCircle size={28} />
                <p>{error}</p>
                <button
                  type="button"
                  className="notif-retry-btn"
                  onClick={() => fetchNotifications(currentPage, unreadOnly)}
                >
                  {t("notificationsPage.retry")}
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notif-state-box">
                <FiBell size={28} />
                <p className="notif-empty-title">
                  {unreadOnly
                    ? t("notificationsPage.emptyUnreadTitle")
                    : t("notificationsPage.emptyAllTitle")}
                </p>
                <span className="notif-empty-sub">
                  {unreadOnly
                    ? t("notificationsPage.emptyUnreadSubtitle")
                    : t("notificationsPage.emptyAllSubtitle")}
                </span>
              </div>
            ) : (
              notifications.map((notif) => {
                const { Icon, variant } = getNotificationTypeMeta(notif.type);
                const isBusy = busyId === notif.id || deletingId === notif.id;

                return (
                  <div
                    key={notif.id}
                    className={`notif-item ${!notif.is_read ? "unread" : ""}`}
                    onClick={() => handleNotificationItemClick(notif)}
                  >
                    <div className={`notif-type-icon ${variant}`}>
                      <Icon size={16} />
                    </div>

                    <div className="notif-item-content">
                      <div className="notif-item-top">
                        <span className="notif-item-title">{notif.title}</span>
                        {!notif.is_read && <span className="notif-unread-dot" />}
                      </div>
                      <p className="notif-item-body">{notif.body}</p>
                      <span className="notif-item-time">
                        {formatNotificationDate(notif.created_at, isRTL)}
                      </span>

                      <div className="notif-item-actions">
                        {!notif.is_read && (
                          <button
                            type="button"
                            className="notif-item-action-btn mark-read"
                            onClick={(e) => handleMarkAsRead(notif, e)}
                            disabled={isBusy || markingAll}
                          >
                            <FiCheck size={13} />
                            <span>{t("notificationsPage.markAsRead")}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="notif-item-action-btn delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteId(notif.id);
                          }}
                          disabled={isBusy || markingAll}
                        >
                          <FiTrash2 size={13} />
                          <span>{t("notificationsPage.delete")}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer: Pagination + View All */}
          {(pagination.last_page > 1 || showViewAll) && (
            <div className="notif-popover-footer">
              {pagination.last_page > 1 && (
                <div className="notif-mini-pagination">
                  <button
                    type="button"
                    className="notif-mini-page-btn"
                    disabled={pagination.current_page <= 1 || loading}
                    onClick={() =>
                      setCurrentPage(Math.max(1, pagination.current_page - 1))
                    }
                  >
                    {isRTL ? <FiChevronRight size={15} /> : <FiChevronLeft size={15} />}
                  </button>
                  <span className="notif-mini-page-info">
                    {pagination.current_page} / {pagination.last_page}
                  </span>
                  <button
                    type="button"
                    className="notif-mini-page-btn"
                    disabled={
                      pagination.current_page >= pagination.last_page || loading
                    }
                    onClick={() =>
                      setCurrentPage(
                        Math.min(
                          pagination.last_page,
                          pagination.current_page + 1
                        )
                      )
                    }
                  >
                    {isRTL ? <FiChevronLeft size={15} /> : <FiChevronRight size={15} />}
                  </button>
                </div>
              )}

              {showViewAll && (
                <button
                  type="button"
                  className="notif-view-all-btn"
                  onClick={() => {
                    setIsOpen(false);
                    navigate(getNotificationsPageRoute(user?.role));
                  }}
                >
                  {t("notificationsPage.viewAll")}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Details Modal */}
      <NotificationDetailsModal
        notification={selectedNotification}
        isOpen={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        userRole={user?.role}
        onNavigateRoute={(route) => {
          setIsOpen(false);
          navigate(route);
        }}
      />

      {/* Delete Confirmation Modal */}
      <NotificationDeleteModal
        isOpen={Boolean(pendingDeleteId)}
        isDeleting={Boolean(deletingId)}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
