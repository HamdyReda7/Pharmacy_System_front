import { userService } from "./userService";
import { productService } from "./productService";
import { categoryService } from "./categoryService";
import { orderService } from "./orderService";
import { adminService } from "./adminService";

export const dashboardService = {
  /**
   * Fetches dashboard statistics using Promise.all() in parallel
   * @param {string} token - Bearer authentication token
   * @param {string} role - Logged-in user's role ("manager" or "admin")
   * @returns {Promise<Object>} Statistics totals
   */
  async getDashboardStatistics(token, role) {
    const fetchTotal = async (promise, extractor) => {
      try {
        const result = await promise;
        return extractor(result);
      } catch (e) {
        console.error("Error fetching statistic:", e);
        return "--";
      }
    };

    const isManager = role === "manager";

    const promises = [
      fetchTotal(productService.getAdminProducts(1, token), r => r.pagination?.total ?? "--"),
      fetchTotal(categoryService.getCategories(1, token), r => r.pagination?.total ?? "--"),
      fetchTotal(userService.getUsers(1, token), r => r.pagination?.total ?? "--"),
      fetchTotal(orderService.getAllOrders(1, token), r => r.pagination?.total ?? "--"),
      isManager 
        ? fetchTotal(adminService.getAdmins(1, token), r => r.pagination?.total ?? "--")
        : Promise.resolve("--")
    ];

    const [products, categories, users, orders, admins] = await Promise.all(promises);

    return {
      products,
      categories,
      users,
      orders,
      admins
    };
  }
};
