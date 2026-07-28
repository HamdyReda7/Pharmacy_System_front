/**
 * Helper to determine where to redirect the user based on their authenticated role.
 *
 * @param {string} role - The user's role (e.g. 'admin', 'user', 'pharmacist', 'manager')
 * @returns {string} The path to redirect to.
 */
export function getRoleRedirectPath(role) {
  switch (role) {
    case "admin":
      return "/dashboard";
    case "user":
      return "/profile";
    case "pharmacist":
      return "/dashboard";
    case "manager":
      return "/dashboard";
    default:
      return "/profile";
  }
}
