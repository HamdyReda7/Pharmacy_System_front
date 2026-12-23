/**
 * Utility functions for Salaries Management
 */

export const formatCurrency = (amount, language = "ar") => {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return `0.00 ${language === "ar" ? "ج.م" : "EGP"}`;
  }
  const formatted = Number(amount).toLocaleString(
    language === "ar" ? "ar-EG" : "en-US",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  );
  return `${formatted} ${language === "ar" ? "ج.م" : "EGP"}`;
};

export const formatDate = (dateString, language = "ar") => {
  if (!dateString) return "—";
  try {
    const options = {
      year: "numeric",
      month: "short",
      day: "numeric",
    };
    return new Date(dateString).toLocaleDateString(
      language === "ar" ? "ar-EG" : "en-US",
      options
    );
  } catch {
    return dateString;
  }
};

export const formatDateTime = (dateString, language = "ar") => {
  if (!dateString) return "—";
  try {
    const options = {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    return new Date(dateString).toLocaleDateString(
      language === "ar" ? "ar-EG" : "en-US",
      options
    );
  } catch {
    return dateString;
  }
};

export const formatSalaryMonth = (monthString, language = "ar") => {
  if (!monthString) return "—";
  try {
    // Expected format: YYYY-MM
    const parts = monthString.split("-");
    if (parts.length >= 2) {
      const year = parseInt(parts[0], 10);
      const monthIndex = parseInt(parts[1], 10) - 1;
      const date = new Date(year, monthIndex, 1);
      return date.toLocaleDateString(
        language === "ar" ? "ar-EG" : "en-US",
        { year: "numeric", month: "long" }
      );
    }
    return monthString;
  } catch {
    return monthString;
  }
};

export const getSalaryStatusBadge = (status, language = "ar") => {
  const norm = String(status || "").toLowerCase();
  switch (norm) {
    case "paid":
      return {
        label: language === "ar" ? "مدفوع بالكامل" : "Paid",
        className: "status-badge active",
        bgClass: "badge-salary-paid",
      };
    case "partially_paid":
      return {
        label: language === "ar" ? "مدفوع جزئياً" : "Partially Paid",
        className: "status-badge warning",
        bgClass: "badge-salary-partial",
      };
    case "pending":
    default:
      return {
        label: language === "ar" ? "معلق" : "Pending",
        className: "status-badge inactive",
        bgClass: "badge-salary-pending",
      };
  }
};

export const getPaymentMethodLabel = (method, language = "ar") => {
  const norm = String(method || "").toLowerCase();
  const map = {
    cash: language === "ar" ? "نقداً (Cash)" : "Cash",
    bank_transfer: language === "ar" ? "تحويل بنكي (Bank Transfer)" : "Bank Transfer",
    check: language === "ar" ? "شيك (Check)" : "Check",
    card: language === "ar" ? "بطاقة بنكية (Card)" : "Card",
    other: language === "ar" ? "أخرى (Other)" : "Other",
  };
  return map[norm] || method || "—";
};

