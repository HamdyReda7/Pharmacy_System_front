export const getEmploymentStatusLabel = (status, language) => {
  if (!status) return "—";
  const map = {
    active: language === "ar" ? "نشط" : "Active",
    on_leave: language === "ar" ? "في إجازة" : "On Leave",
    suspended: language === "ar" ? "معلّق" : "Suspended",
    terminated: language === "ar" ? "منتهي الخدمة" : "Terminated",
    probation: language === "ar" ? "تحت التجربة" : "Probation",
  };
  return map[String(status).toLowerCase()] || status;
};

export const getRoleLabel = (role, language) => {
  if (!role) return "—";
  const map = {
    pharmacist: language === "ar" ? "صيدلي" : "Pharmacist",
    cashier: language === "ar" ? "كاشير" : "Cashier",
    admin: language === "ar" ? "مدير" : "Admin",
    manager: language === "ar" ? "مشرف" : "Manager",
  };
  return map[String(role).toLowerCase()] || role;
};

export const formatDate = (dateString, language) => {
  if (!dateString) return "—";
  try {
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(dateString).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", options);
  } catch {
    return dateString;
  }
};

export const formatSalary = (salary) => {
  if (salary === null || salary === undefined || salary === "") return "—";
  const num = Number(salary);
  if (isNaN(num)) return salary;
  return `${num.toLocaleString()} EGP`;
};

