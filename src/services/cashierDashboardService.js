import { cashierInvoiceService } from "./cashierInvoiceService";
import { cashierSalesReturnService } from "./cashierSalesReturnService";
import { salesReturnNeedsHydration } from "../pages/Dashboard/cashier/cashierDashboardHelpers";

function deduplicateById(items = []) {
  const seen = new Set();
  const result = [];
  (Array.isArray(items) ? items : []).forEach((item) => {
    if (item && item.id !== undefined && item.id !== null) {
      const key = String(item.id);
      if (seen.has(key)) return;
      seen.add(key);
    }
    result.push(item);
  });
  return result;
}

async function hydrateCashierSalesReturns(returns = [], token, language) {
  const uniqueReturns = deduplicateById(returns);
  const targets = uniqueReturns.filter(
    (ret) =>
      ret?.id !== undefined &&
      ret?.id !== null &&
      salesReturnNeedsHydration(ret)
  );

  if (targets.length === 0) {
    return uniqueReturns;
  }

  const detailsById = new Map();
  const chunkSize = 8;
  for (let i = 0; i < targets.length; i += chunkSize) {
    const chunk = targets.slice(i, i + chunkSize);
    const settled = await Promise.allSettled(
      chunk.map((ret) =>
        cashierSalesReturnService.getSalesReturnById(ret.id, token, language)
      )
    );
    settled.forEach((res, idx) => {
      if (res.status !== "fulfilled") return;
      const payload = res.value;
      const detail = payload?.data?.data || payload?.data || payload;
      if (detail && typeof detail === "object") {
        detailsById.set(String(chunk[idx].id), detail);
      }
    });
  }

  return uniqueReturns.map((ret) => {
    const detail =
      ret?.id !== undefined && ret?.id !== null
        ? detailsById.get(String(ret.id))
        : null;
    return detail ? { ...ret, ...detail } : ret;
  });
}

/**
 * Fetches existing authenticated Cashier datasets for dashboard statistics
 * using documented endpoints ONLY:
 * - GET /api/cashier/invoices?page=
 * - GET /api/cashier/sales-returns?page=
 * - GET /api/cashier/sales-returns/{id} (only when approved return lacks `items`)
 */
export const cashierDashboardService = {
  async getCashierDashboardData(token, language = "ar") {
    const [invoicesRes, returnsRes] = await Promise.all([
      cashierInvoiceService.getAllInvoices(token, language),
      cashierSalesReturnService.getAllSalesReturns(token, language),
    ]);

    const rawInvoices = Array.isArray(invoicesRes?.invoices)
      ? invoicesRes.invoices
      : [];
    const rawReturns = Array.isArray(returnsRes?.returns)
      ? returnsRes.returns
      : [];

    const [invoices, salesReturns] = await Promise.all([
      Promise.resolve(deduplicateById(rawInvoices)),
      hydrateCashierSalesReturns(rawReturns, token, language),
    ]);

    return {
      invoices,
      salesReturns,
    };
  },
};

export default cashierDashboardService;
