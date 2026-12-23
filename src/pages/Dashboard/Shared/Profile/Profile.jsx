import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { authService } from "../../../../services/authService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import { getTranslatedRoleLabel } from "../../../../utils/roleRedirect";
import {
  FiActivity,
  FiAlertCircle,
  FiCamera,
  FiCheckCircle,
  FiLock,
  FiSave,
  FiUser,
} from "react-icons/fi";
import "./Profile.css";

export default function Profile() {
  const { token, user, updateUser } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit Profile Form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Toast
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

  const loadProfile = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await authService.getProfile(token, language);
      if (res && res.success !== false) {
        const data = res.data?.data || res.data || res;
        setProfile(data);
        setName(data.name || "");
        setEmail(data.email || "");
        setPhone(data.phone || "");
        setImagePreview(data.image || null);
        if (updateUser) {
          updateUser({ ...(user || {}), ...data });
        }
      } else {
        throw new Error(
          resolveLocalizedMessage(
            res?.message,
            language === "ar"
              ? "فشل تحميل بيانات الملف الشخصي."
              : "Failed to load profile details.",
            language
          )
        );
      }
    } catch (err) {
      console.error("Error fetching profile:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "فشل تحميل بيانات الملف الشخصي."
            : "Failed to load profile details.",
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [token, language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!token || savingProfile) return;

    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("email", email.trim());
      formData.append("phone", phone.trim());
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const response = await authService.updateProfile(
        formData,
        token,
        language
      );
      const resData = response?.data || response;

      if (resData && resData.success !== false) {
        const updated = resData.data || resData;
        setProfile(updated);
        setName(updated.name || "");
        setEmail(updated.email || "");
        setPhone(updated.phone || "");
        setImagePreview(updated.image || null);
        setImageFile(null);

        if (updateUser) {
          updateUser({ ...(user || {}), ...updated });
        }

        showToast(
          resolveLocalizedMessage(
            resData.message,
            t("adminProfilePage.updateSuccess"),
            language
          ),
          "success"
        );
      } else {
        throw new Error(
          resolveLocalizedMessage(
            resData?.message,
            t("adminProfilePage.updateError"),
            language
          )
        );
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        t("adminProfilePage.updateError");
      showToast(
        resolveLocalizedMessage(msg, t("adminProfilePage.updateError"), language),
        "error"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!token || savingPassword) return;

    if (newPassword !== confirmPassword) {
      showToast(t("adminProfilePage.passwordMismatch"), "error");
      return;
    }

    setSavingPassword(true);
    try {
      const resData = await authService.changePassword(
        {
          current_password: currentPassword,
          password: newPassword,
          password_confirmation: confirmPassword,
        },
        token,
        language
      );

      if (resData && resData.success !== false) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        showToast(
          resolveLocalizedMessage(
            resData.message,
            t("adminProfilePage.passwordSuccess"),
            language
          ),
          "success"
        );
      } else {
        throw new Error(
          resolveLocalizedMessage(
            resData?.message,
            t("adminProfilePage.passwordError"),
            language
          )
        );
      }
    } catch (err) {
      console.error("Error changing password:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        t("adminProfilePage.passwordError");
      showToast(
        resolveLocalizedMessage(
          msg,
          t("adminProfilePage.passwordError"),
          language
        ),
        "error"
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      return new Date(dateStr).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const current = profile || user || {};
  const isActive =
    current.is_active === true ||
    current.is_active === 1 ||
    current.status === true ||
    current.status === 1 ||
    current.status === "active";

  const rawRole =
    current.role ||
    (Array.isArray(current.roles)
      ? current.roles[0]?.name || current.roles[0]
      : "") ||
    user?.role;
  const roleText = getTranslatedRoleLabel(rawRole, t);

  return (
    <div className="admin-profile-container" dir={isRTL ? "rtl" : "ltr"}>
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
      <div className="admin-profile-header">
        <h1 className="dashboard-page-title">{t("dashboard.profile")}</h1>
        <p className="dashboard-page-subtitle">
          {t("dashboard.profileSubtitle")}
        </p>
      </div>

      {loading ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("adminProfilePage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={loadProfile}
          >
            {t("adminProfilePage.retry")}
          </button>
        </div>
      ) : (
        <div className="admin-profile-grid">
          {/* Left Column: Account Overview */}
          <div className="profile-card profile-overview-card">
            <h2 className="profile-card-title">
              <FiUser size={18} />
              <span>{t("adminProfilePage.accountOverview")}</span>
            </h2>

            <div className="profile-avatar-hero">
              <div className="profile-hero-circle">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt={current.name || roleText}
                    className="profile-hero-img"
                    onError={() => setImagePreview(null)}
                  />
                ) : (
                  <FiUser size={40} />
                )}
              </div>
              <h3 className="profile-hero-name">{current.name || "—"}</h3>
              <span className="profile-role-badge">{roleText}</span>
            </div>

            <div className="profile-meta-list">
              <div className="profile-meta-item">
                <span className="label">{t("adminProfilePage.emailLabel")}</span>
                <span className="value ltr-inline" dir="ltr">
                  {current.email || "—"}
                </span>
              </div>
              <div className="profile-meta-item">
                <span className="label">{t("adminProfilePage.phoneLabel")}</span>
                <span className="value ltr-inline" dir="ltr">
                  {current.phone || "—"}
                </span>
              </div>
              <div className="profile-meta-item">
                <span className="label">{t("adminProfilePage.statusLabel")}</span>
                <span
                  className={`profile-status-pill ${
                    isActive ? "active" : "inactive"
                  }`}
                >
                  {isActive
                    ? t("adminProfilePage.activeStatus")
                    : t("adminProfilePage.inactiveStatus")}
                </span>
              </div>
              <div className="profile-meta-item">
                <span className="label">
                  {t("adminProfilePage.createdAtLabel")}
                </span>
                <span className="value">{formatDate(current.created_at)}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Edit Profile & Change Password */}
          <div className="profile-forms-column">
            {/* Edit Profile Form */}
            <form
              className="profile-card profile-form-card"
              onSubmit={handleProfileSubmit}
            >
              <h2 className="profile-card-title">
                <FiUser size={18} />
                <span>{t("adminProfilePage.editProfileTitle")}</span>
              </h2>

              <div className="profile-photo-upload-row">
                <label className="profile-upload-btn">
                  <FiCamera size={16} />
                  <span>{t("adminProfilePage.changePhoto")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    hidden
                  />
                </label>
                {imageFile && (
                  <span className="selected-file-name">{imageFile.name}</span>
                )}
              </div>

              <div className="profile-form-grid">
                <div className="profile-form-field">
                  <label htmlFor="admin-profile-name">
                    {t("adminProfilePage.nameLabel")}
                  </label>
                  <input
                    id="admin-profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="profile-form-field">
                  <label htmlFor="admin-profile-email">
                    {t("adminProfilePage.emailLabel")}
                  </label>
                  <input
                    id="admin-profile-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="profile-form-field profile-form-field-full">
                  <label htmlFor="admin-profile-phone">
                    {t("adminProfilePage.phoneLabel")}
                  </label>
                  <input
                    id="admin-profile-phone"
                    type="text"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="profile-form-actions">
                <button
                  type="submit"
                  className="profile-primary-btn"
                  disabled={savingProfile}
                >
                  <FiSave size={16} />
                  <span>
                    {savingProfile
                      ? t("adminProfilePage.saving")
                      : t("adminProfilePage.saveChanges")}
                  </span>
                </button>
              </div>
            </form>

            {/* Change Password Form */}
            <form
              className="profile-card profile-form-card"
              onSubmit={handlePasswordSubmit}
            >
              <h2 className="profile-card-title">
                <FiLock size={18} />
                <span>{t("adminProfilePage.changePasswordTitle")}</span>
              </h2>

              <div className="profile-form-grid">
                <div className="profile-form-field profile-form-field-full">
                  <label htmlFor="admin-current-password">
                    {t("adminProfilePage.currentPassword")}
                  </label>
                  <input
                    id="admin-current-password"
                    type="password"
                    dir="ltr"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="profile-form-field">
                  <label htmlFor="admin-new-password">
                    {t("adminProfilePage.newPassword")}
                  </label>
                  <input
                    id="admin-new-password"
                    type="password"
                    dir="ltr"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="profile-form-field">
                  <label htmlFor="admin-confirm-password">
                    {t("adminProfilePage.confirmPassword")}
                  </label>
                  <input
                    id="admin-confirm-password"
                    type="password"
                    dir="ltr"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="profile-form-actions">
                <button
                  type="submit"
                  className="profile-primary-btn"
                  disabled={savingPassword}
                >
                  <FiLock size={16} />
                  <span>
                    {savingPassword
                      ? t("adminProfilePage.updatingPassword")
                      : t("adminProfilePage.updatePasswordBtn")}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
