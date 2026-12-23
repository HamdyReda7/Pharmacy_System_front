import { pharmacistOrderService } from "./pharmacistOrderService";
import { pharmacistPrescriptionService } from "./pharmacistPrescriptionService";
import { pharmacistBatchesService } from "./pharmacistBatchesService";

export const pharmacistDashboardService = {
  /**
   * Fetch all real Pharmacist datasets independently via Promise.allSettled
   * so partial failures in one section never crash the rest of the dashboard.
   */
  async getDashboardOverview(token, language = "ar") {
    if (!token) {
      return {
        orders: [],
        prescriptions: [],
        products: [],
        batches: [],
        sectionErrors: {
          orders: false,
          prescriptions: false,
          products: false,
          batches: false,
        },
      };
    }

    const [ordersRes, prescriptionsRes, productsRes, batchesRes] =
      await Promise.allSettled([
        pharmacistOrderService.getAllOrders(token, language),
        pharmacistPrescriptionService.getAllPrescriptions(token, language),
        pharmacistBatchesService.getAllProducts(token, language),
        pharmacistBatchesService.getAllBatches(token, language),
      ]);

    return {
      orders:
        ordersRes.status === "fulfilled" && Array.isArray(ordersRes.value)
          ? ordersRes.value
          : [],
      prescriptions:
        prescriptionsRes.status === "fulfilled" &&
        Array.isArray(prescriptionsRes.value)
          ? prescriptionsRes.value
          : [],
      products:
        productsRes.status === "fulfilled" && Array.isArray(productsRes.value)
          ? productsRes.value
          : [],
      batches:
        batchesRes.status === "fulfilled" && Array.isArray(batchesRes.value)
          ? batchesRes.value
          : [],
      sectionErrors: {
        orders: ordersRes.status === "rejected",
        prescriptions: prescriptionsRes.status === "rejected",
        products: productsRes.status === "rejected",
        batches: batchesRes.status === "rejected",
      },
    };
  },
};
