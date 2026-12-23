import {
  FiAlertTriangle,
  FiBell,
  FiClipboard,
  FiCreditCard,
  FiFileText,
  FiPackage,
  FiRotateCcw,
  FiSend,
  FiShoppingBag,
  FiUserPlus,
} from "react-icons/fi";

const NOTIFICATION_TYPE_CONFIG = {
  new_customer: { Icon: FiUserPlus, variant: "customer" },
  new_order: { Icon: FiShoppingBag, variant: "order" },
  order_cancelled: { Icon: FiShoppingBag, variant: "danger" },
  order_status_changed: { Icon: FiShoppingBag, variant: "order" },
  order_payment_updated: { Icon: FiShoppingBag, variant: "success" },
  new_prescription: { Icon: FiClipboard, variant: "prescription" },
  prescription_confirmed: { Icon: FiClipboard, variant: "success" },
  prescription_delivered: { Icon: FiClipboard, variant: "success" },
  prescription_cancelled: { Icon: FiClipboard, variant: "danger" },
  new_delivery_order: { Icon: FiSend, variant: "delivery" },
  delivery_order_invoiced: { Icon: FiSend, variant: "success" },
  new_offline_invoice: { Icon: FiCreditCard, variant: "invoice" },
  invoice_payment_recorded: { Icon: FiCreditCard, variant: "success" },
  new_sales_return: { Icon: FiRotateCcw, variant: "warning" },
  new_purchase_draft: { Icon: FiFileText, variant: "purchase" },
  product_created: { Icon: FiPackage, variant: "product" },
  product_deactivated: { Icon: FiPackage, variant: "warning" },
  low_stock: { Icon: FiAlertTriangle, variant: "warning" },
  out_of_stock: { Icon: FiAlertTriangle, variant: "danger" },
  batch_near_expiry: { Icon: FiAlertTriangle, variant: "warning" },
  batch_expired: { Icon: FiAlertTriangle, variant: "danger" },
};

export function getNotificationTypeMeta(type) {
  const key = String(type || "").toLowerCase();
  return NOTIFICATION_TYPE_CONFIG[key] || { Icon: FiBell, variant: "default" };
}

export function formatNotificationDate(dateStr, isRTL) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleString(isRTL ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

const VALID_DASHBOARD_ROUTES = [
  "/dashboard",
  "/dashboard/delivery-orders",
  "/dashboard/prescriptions",
  "/dashboard/sales-returns",
  "/dashboard/customers",
  "/dashboard/suppliers",
  "/dashboard/purchases",
  "/dashboard/employees",
  "/dashboard/salaries",
  "/dashboard/products",
  "/dashboard/batches",
  "/dashboard/offline-invoices",
  "/dashboard/categories",
  "/dashboard/profile",
  "/dashboard/settings",
  "/dashboard/notifications",
];

const VALID_CASHIER_ROUTES = [
  "/cashier-dashboard",
  "/cashier-dashboard/delivery-orders",
  "/cashier-dashboard/invoices",
  "/cashier-dashboard/sales-returns",
  "/cashier-dashboard/notifications",
  "/cashier-dashboard/profile",
];

/**
 * Returns the full notifications page route for the given user role.
 */
export function getNotificationsPageRoute(userRole) {
  const role = String(userRole || "").toLowerCase();
  if (role === "cashier") return "/cashier-dashboard/notifications";
  if (role === "pharmacist") return "/pharmacist-dashboard/notifications";
  return "/dashboard/notifications";
}

/**
 * Validates and resolves backend `action_url` against actual React Router paths
 * and the current user's role. Never invents nonexistent routes.
 * Returns null if no valid route matches.
 */
export function resolveValidActionRoute(actionUrl, userRole) {
  if (!actionUrl || typeof actionUrl !== "string") return null;
  const clean = actionUrl.trim().split("?")[0].replace(/\/+$/, "");
  if (!clean) return null;

  const role = String(userRole || "").toLowerCase();
  const isDashboardRole = role === "admin";

  if (isDashboardRole) {
    if (VALID_DASHBOARD_ROUTES.includes(clean)) {
      return clean;
    }
    if (clean.startsWith("/admin/orders") || clean.startsWith("/admin/delivery-orders")) {
      return "/dashboard/delivery-orders";
    }
    if (clean.startsWith("/admin/prescriptions")) {
      return "/dashboard/prescriptions";
    }
    if (clean.startsWith("/admin/sales-returns")) {
      return "/dashboard/sales-returns";
    }
    if (clean.startsWith("/admin/invoices")) {
      return "/dashboard/offline-invoices";
    }
    if (clean.startsWith("/admin/purchases")) {
      return "/dashboard/purchases";
    }
    if (clean.startsWith("/admin/products")) {
      return "/dashboard/products";
    }
    if (clean.startsWith("/admin/batches")) {
      return "/dashboard/batches";
    }
    if (clean.startsWith("/admin/customers") || clean.startsWith("/admin/users")) {
      return "/dashboard/customers";
    }
    if (clean.startsWith("/admin/suppliers")) {
      return "/dashboard/suppliers";
    }
    if (clean.startsWith("/admin/categories")) {
      return "/dashboard/categories";
    }
    return null;
  }

  if (role === "cashier") {
    if (VALID_CASHIER_ROUTES.includes(clean)) {
      return clean;
    }
    if (
      clean.startsWith("/cashier/delivery-orders") ||
      clean.startsWith("/cashier/orders") ||
      clean.startsWith("/delivery-orders") ||
      clean.startsWith("/admin/delivery-orders") ||
      clean.startsWith("/dashboard/delivery-orders") ||
      clean.startsWith("/admin/orders")
    ) {
      return "/cashier-dashboard/delivery-orders";
    }
    if (
      clean.startsWith("/cashier/invoices") ||
      clean.startsWith("/cashier/offline-invoices") ||
      clean.startsWith("/invoices") ||
      clean.startsWith("/offline-invoices") ||
      clean.startsWith("/admin/invoices") ||
      clean.startsWith("/admin/offline-invoices") ||
      clean.startsWith("/dashboard/offline-invoices")
    ) {
      return "/cashier-dashboard/invoices";
    }
    if (
      clean.startsWith("/cashier/sales-returns") ||
      clean.startsWith("/sales-returns") ||
      clean.startsWith("/admin/sales-returns") ||
      clean.startsWith("/dashboard/sales-returns")
    ) {
      return "/cashier-dashboard/sales-returns";
    }
    if (
      clean.startsWith("/cashier/notifications") ||
      clean.startsWith("/notifications")
    ) {
      return "/cashier-dashboard/notifications";
    }
    if (clean.startsWith("/cashier/profile") || clean === "/profile") {
      return "/cashier-dashboard/profile";
    }
    return null;
  }

  if (role === "pharmacist") {
    return null;
  }

  // Customer ("user") role routes
  if (clean === "/profile" || clean.startsWith("/orders") || clean.startsWith("/my-orders")) {
    return "/profile";
  }
  if (clean === "/shop" || clean === "/cart" || clean === "/wishlist") {
    return clean;
  }
  if (/^\/product\/\d+$/.test(clean)) {
    return clean;
  }

  return null;
}
