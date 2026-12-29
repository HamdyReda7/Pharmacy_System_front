import { userService } from "./userService";
import { employeeService } from "./employeeService";
import { supplierService } from "./supplierService";
import { productService } from "./productService";
import { categoryService } from "./categoryService";
import { batchService } from "./batchService";
import { invoiceService } from "./invoiceService";
import { purchaseService } from "./purchaseService";
import { salesReturnService } from "./salesReturnService";
import { stockMovementService } from "./stockMovementService";
import { deliveryOrderService } from "./deliveryOrderService";
import { prescriptionService } from "./prescriptionService";
import {
  invoiceNeedsHydration,
  salesReturnNeedsHydration,
} from "../pages/Dashboard/admin/Dashboard/dashboardProfitHelpers";

async function fetchAllPagesWithTotal(fetchPageFn, listKey, token, language) {
  try {
    const firstRes = await fetchPageFn(1, token, language);
    const firstItems = Array.isArray(firstRes?.[listKey])
      ? firstRes[listKey]
      : Array.isArray(firstRes?.data)
      ? firstRes.data
      : [];
    const lastPage = Math.max(
      1,
      Number(firstRes?.pagination?.last_page) || 1
    );
    const total = Number(firstRes?.pagination?.total ?? firstItems.length) || 0;

    let combined = [...firstItems];
    if (lastPage > 1) {
      const promises = [];
      for (let p = 2; p <= lastPage; p += 1) {
        promises.push(fetchPageFn(p, token, language));
      }
      const rest = await Promise.all(promises);
      rest.forEach((r) => {
        const items = Array.isArray(r?.[listKey])
          ? r[listKey]
          : Array.isArray(r?.data)
          ? r.data
          : [];
        combined = combined.concat(items);
      });
    }
    return { items: combined, total: Math.max(total, combined.length) };
  } catch (err) {
    console.error(`Error fetching all pages for ${listKey}:`, err);
    return { items: [], total: 0 };
  }
}

async function fetchAllPages(fetchPageFn, listKey, token, language) {
  const { items } = await fetchAllPagesWithTotal(
    fetchPageFn,
    listKey,
    token,
    language
  );
  return items;
}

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

async function hydrateInvoicesWithBatchDetails(invoices = [], token, language) {
  const uniqueInvoices = deduplicateById(invoices);
  const targets = uniqueInvoices.filter(
    (inv) =>
      inv?.id !== undefined && inv?.id !== null && invoiceNeedsHydration(inv)
  );

  if (targets.length === 0) {
    return uniqueInvoices;
  }

  const detailsById = new Map();
  const chunkSize = 8;
  for (let i = 0; i < targets.length; i += chunkSize) {
    const chunk = targets.slice(i, i + chunkSize);
    const settled = await Promise.allSettled(
      chunk.map((inv) =>
        invoiceService.getAdminInvoiceById(inv.id, token, language)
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

  return uniqueInvoices.map((inv) => {
    const detail =
      inv?.id !== undefined && inv?.id !== null
        ? detailsById.get(String(inv.id))
        : null;
    return detail ? { ...inv, ...detail } : inv;
  });
}

async function hydrateSalesReturnsWithDetails(returns = [], token, language) {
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
        salesReturnService.getAdminSalesReturnById(ret.id, token, language)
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

export const dashboardService = {
  /**
   * Fetches dashboard overview totals and full financial/activity datasets
   * (invoices, purchases, sales returns) for date/month filtering.
   * @param {string} token - Bearer authentication token
   * @param {string} role - Logged-in user's role ("admin")
   * @param {string} [language="ar"] - Active UI language
   * @returns {Promise<Object>} Statistics totals and datasets
   */
  async getDashboardData(token, role, language = "ar") {
    const fetchTotal = async (promise, extractor) => {
      try {
        const result = await promise;
        return extractor(result);
      } catch (e) {
        console.error("Error fetching statistic:", e);
        return 0;
      }
    };

    const [
      products,
      categories,
      storeUsers,
      directCustomers,
      employees,
      suppliers,
      deliveryOrdersRes,
      storeOrdersRes,
      prescriptionsRes,
      rawInvoices,
      purchases,
      rawSalesReturns,
      batches,
      stockMovements,
    ] = await Promise.all([
      fetchTotal(
        productService.getAdminProducts(1, token, language),
        (r) => r.pagination?.total ?? 0
      ),
      fetchTotal(
        categoryService.getCategories(1, token, language),
        (r) => r.pagination?.total ?? 0
      ),
      fetchTotal(
        userService.getUsers(1, token, "", language),
        (r) => r.pagination?.total ?? 0
      ),
      fetchTotal(
        userService.getDirectCustomers(1, token, language),
        (r) => r.pagination?.total ?? 0
      ),
      fetchTotal(
        employeeService.getEmployees(1, token, ""),
        (r) => r.pagination?.total ?? (Array.isArray(r.data) ? r.data.length : 0)
      ),
      fetchTotal(
        supplierService.getSuppliers({ page: 1 }, token),
        (r) =>
          r.pagination?.total ??
          r.data?.pagination?.total ??
          (Array.isArray(r.data) ? r.data.length : 0)
      ),
      fetchAllPagesWithTotal(
        deliveryOrderService.getAdminDeliveryOrders,
        "orders",
        token,
        language
      ),
      fetchAllPagesWithTotal(
        deliveryOrderService.getAdminStoreOrders,
        "orders",
        token,
        language
      ),
      fetchAllPagesWithTotal(
        (page, tok, lang) =>
          prescriptionService.getAdminPrescriptions(page, tok, lang, 100),
        "prescriptions",
        token,
        language
      ),
      fetchAllPages(invoiceService.getAdminInvoices, "invoices", token, language),
      fetchAllPages(
        (page, tok) => purchaseService.getPurchases({ page }, tok),
        "data",
        token,
        language
      ),
      fetchAllPages(
        salesReturnService.getAdminSalesReturns,
        "returns",
        token,
        language
      ),
      fetchAllPages(batchService.getAdminBatches, "batches", token, language),
      fetchAllPages(
        stockMovementService.getAdminStockMovements,
        "movements",
        token,
        language
      ),
    ]);

    const [invoices, salesReturns] = await Promise.all([
      hydrateInvoicesWithBatchDetails(rawInvoices, token, language),
      hydrateSalesReturnsWithDetails(rawSalesReturns, token, language),
    ]);

    const pharmacistOrders = deduplicateById(deliveryOrdersRes.items || []);
    const storeOrders = deduplicateById(storeOrdersRes.items || []);
    const allPrescriptions = prescriptionsRes.items || [];

    return {
      totals: {
        products,
        categories,
        customers: Number(storeUsers || 0) + Number(directCustomers || 0),
        employees: Number(employees || 0),
        suppliers: Number(suppliers || 0),
        orders: Number(deliveryOrdersRes.total || 0),
        prescriptions: Number(prescriptionsRes.total || 0),
      },
      orders: pharmacistOrders,
      storeOrders,
      prescriptions: allPrescriptions,
      invoices,
      purchases,
      salesReturns,
      batches,
      stockMovements,
    };
  },
};
