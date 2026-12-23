/**
 * Normalize a role string from the backend API.
 *
 * @param {string|null|undefined} role
 * @returns {string}
 */
export function normalizeRole(role) {
  return String(role || "").trim().toLowerCase();
}

/**
 * Helper to determine where to redirect the user based on their authenticated role.
 * Supported roles: admin, pharmacist, cashier, user.
 *
 * @param {string} role - The user's role from the backend ('admin', 'pharmacist', 'cashier', 'user')
 * @returns {string} The path to redirect to.
 */
/**
 * Return the localized display label for an authenticated user role from the API.
 * Never returns a hardcoded fallback role when a role exists.
 *
 * @param {string|null|undefined} role
 * @param {Function} t - Translation lookup function
 * @returns {string}
 */
export function getTranslatedRoleLabel(role, t) {
  const normalized = normalizeRole(role);
  switch (normalized) {
    case "admin":
    case "super_admin":
      return t("adminProfilePage.systemAdmin");
    case "manager":
      return t("adminProfilePage.managerRole");
    case "pharmacist":
      return t("pharmacistDashboard.roleLabel");
    case "cashier":
      return t("adminProfilePage.cashierRole");
    case "user":
    case "customer":
      return t("adminProfilePage.customerRole");
    default:
      return role ? String(role).replace(/_/g, " ") : "—";
  }
}

export function getRoleRedirectPath(role) {
  switch (normalizeRole(role)) {
    case "admin":
      return "/dashboard";
    case "pharmacist":
      return "/pharmacist-dashboard";
    case "cashier":
      return "/cashier-dashboard";
    case "user":
      return "/profile";
    default:
      return "/profile";
  }
}
