import { createBrowserRouter, Outlet } from "react-router-dom";
import AllHome from "../pages/Home/AllHome";
import Login from "../pages/Login/Login";
import ForgotPassword from "../pages/ForgotPassword/ForgotPassword";
import VerifyOtp from "../pages/VerifyOtp/VerifyOtp";
import ResetPassword from "../pages/ResetPassword/ResetPassword";
import CreateAccount from "../pages/CreateaAccount/CreateAccount";
import DashboardLayout from "../pages/Dashboard/DashboardLayout/DashboardLayout";
import Dashboard from "../pages/Dashboard/admin/Dashboard/Dashboard";
import DeliveryOrders from "../pages/Dashboard/admin/DeliveryOrders/DeliveryOrders";
import Prescriptions from "../pages/Dashboard/admin/Prescriptions/Prescriptions";
import SalesReturns from "../pages/Dashboard/admin/SalesReturns/SalesReturns";
import Notifications from "../pages/Dashboard/Shared/Notifications/Notifications";
import Users from "../pages/Dashboard/admin/Users/Users";
import Suppliers from "../pages/Dashboard/admin/Suppliers/Suppliers";
import Purchases from "../pages/Dashboard/admin/Purchases/Purchases";
import Employees from "../pages/Dashboard/admin/Employees/Employees";
import Salaries from "../pages/Dashboard/admin/Salaries/Salaries";
import Products from "../pages/Dashboard/admin/Products/Products";
import Batches from "../pages/Dashboard/admin/Batches/Batches";
import OfflineInvoices from "../pages/Dashboard/admin/OfflineInvoices/OfflineInvoices";
import Categories from "../pages/Dashboard/admin/Categories/Categories";
import Profile from "../pages/Dashboard/Shared/Profile/Profile";
import PharmacySettings from "../pages/Dashboard/admin/Settings/Settings";
import PharmacistLayout from "../pages/Dashboard/pharmacist/PharmacistLayout";
import PharmacistDashboard from "../pages/Dashboard/pharmacist/PharmacistDashboard";
import PharmacistProducts from "../pages/Dashboard/pharmacist/Products/Products";
import PharmacistCategories from "../pages/Dashboard/pharmacist/Categories/Categories";
import PharmacistPurchases from "../pages/Dashboard/pharmacist/Purchases/Purchases";
import PharmacistSuppliers from "../pages/Dashboard/pharmacist/Purchases/Suppliers";
import PharmacistBatches from "../pages/Dashboard/pharmacist/Batches/Batches";
import PharmacistStockMovements from "../pages/Dashboard/pharmacist/StockMovements/StockMovements";
import PharmacistOrders from "../pages/Dashboard/pharmacist/Orders/Orders";
import PharmacistPrescriptions from "../pages/Dashboard/pharmacist/Prescriptions/Prescriptions";
import CashierLayout from "../pages/Dashboard/cashier/CashierLayout";
import CashierDashboard from "../pages/Dashboard/cashier/CashierDashboard";
import CashierInvoices from "../pages/Dashboard/cashier/Invoices/CashierInvoices";
import CashierDeliveryOrders from "../pages/Dashboard/cashier/DeliveryOrders/CashierDeliveryOrders";
import CashierSalesReturns from "../pages/Dashboard/cashier/SalesReturns/CashierSalesReturns";
import Offer from "../pages/Offer/Offer";
import Shop from "../pages/Shop/Shop";
import CategoryProducts from "../pages/CategoryProducts/CategoryProducts";
import Card from "../pages/Card/Card";
import Wishlist from "../pages/Wishlist/Wishlist";
import { LoadingProvider } from "../context/LoadingContext";
import PageLoader from "../components/PageLoader/PageLoader";
import ScrollToTop from "../components/ScrollToTop/ScrollToTop";
import PublicStorefrontLayout from "../layouts/PublicStorefrontLayout";
import ProtectedRoute from "../components/ProtectedRoute";
import UserProfile from "../pages/Profile/Profile";
import MyOrdersPage from "../pages/MyOrders/MyOrdersPage";
import ProductDetails from "../pages/ProductDetails/ProductDetails";
import Checkout from "../pages/Checkout/Checkout";
import OrderSuccess from "../pages/OrderSuccess/OrderSuccess";
import FAQ from "../pages/FAQ/FAQ";
import ShippingPolicy from "../pages/ShippingPolicy/ShippingPolicy";
import ReturnsPolicy from "../pages/ReturnsPolicy/ReturnsPolicy";
import Blog from "../pages/Blog/Blog";
import PrivacyPolicy from "../pages/PrivacyPolicy/PrivacyPolicy";
import TermsOfService from "../pages/TermsOfService/TermsOfService";

// Global Root Layout defining global loaders and page loaders
function RootLayout() {
    return (
        <LoadingProvider>
            <ScrollToTop />
            <PageLoader />
            <Outlet />
        </LoadingProvider>
    );
}

export const router = createBrowserRouter([
    {
        path: "/",
        element: <RootLayout />,
        children: [
            {
                element: <PublicStorefrontLayout />,
                children: [
                    {
                        index: true,
                        element: <AllHome />,
                    },
                    {
                        path: "Offer",
                        element: <Offer />,
                    },
                    {
                        path: "shop",
                        element: <Shop />,
                    },
                    {
                        path: "categories/:slug",
                        element: <CategoryProducts />,
                    },
                    {
                        path: "cart",
                        element: <Card />,
                    },
                    {
                        path: "wishlist",
                        element: <Wishlist />,
                    },
                    {
                        path: "profile",
                        element: (
                            <ProtectedRoute>
                                <UserProfile />
                            </ProtectedRoute>
                        ),
                    },
                    {
                        path: "my-orders",
                        element: (
                            <ProtectedRoute>
                                <MyOrdersPage />
                            </ProtectedRoute>
                        ),
                    },
                    {
                        path: "checkout",
                        element: (
                            <ProtectedRoute roles={["user"]}>
                                <Checkout />
                            </ProtectedRoute>
                        ),
                    },
                    {
                        path: "order-success",
                        element: (
                            <ProtectedRoute roles={["user"]}>
                                <OrderSuccess />
                            </ProtectedRoute>
                        ),
                    },
                    {
                        path: "product/:id",
                        element: <ProductDetails />,
                    },
                    {
                        path: "faq",
                        element: <FAQ />,
                    },
                    {
                        path: "shipping",
                        element: <ShippingPolicy />,
                    },
                    {
                        path: "returns",
                        element: <ReturnsPolicy />,
                    },
                    {
                        path: "blog",
                        element: <Blog />,
                    },
                    {
                        path: "privacy",
                        element: <PrivacyPolicy />,
                    },
                    {
                        path: "terms",
                        element: <TermsOfService />,
                    },
                ],
            },
            {
                path: "login",
                element: <Login />,
            },
            {
                path: "forgot-password",
                element: <ForgotPassword />,
            },
            {
                path: "verify-otp",
                element: <VerifyOtp />,
            },
            {
                path: "reset-password",
                element: <ResetPassword />,
            },
            {
                path: "CreateAccount",
                element: <CreateAccount />,
            },
            {
                path: "dashboard",
                element: (
                    <ProtectedRoute roles={["admin"]}>
                        <DashboardLayout />
                    </ProtectedRoute>
                ),
                children: [
                    {
                        index: true,
                        element: <Dashboard />,
                    },
                    {
                        path: "delivery-orders",
                        element: <DeliveryOrders />,
                    },
                    {
                        path: "prescriptions",
                        element: <Prescriptions />,
                    },
                    {
                        path: "sales-returns",
                        element: <SalesReturns />,
                    },
                    {
                        path: "notifications",
                        element: <Notifications />,
                    },
                    {
                        path: "customers",
                        element: <Users />,
                    },
                    {
                        path: "suppliers",
                        element: <Suppliers />,
                    },
                    {
                        path: "purchases",
                        element: <Purchases />,
                    },
                    {
                        path: "employees",
                        element: <Employees />,
                    },
                    {
                        path: "salaries",
                        element: <Salaries />,
                    },
                    {
                        path: "products",
                        element: <Products />,
                    },
                    {
                        path: "batches",
                        element: <Batches />,
                    },
                    {
                        path: "offline-invoices",
                        element: <OfflineInvoices />,
                    },
                    {
                        path: "categories",
                        element: <Categories />,
                    },
                    {
                        path: "profile",
                        element: <Profile />,
                    },
                    {
                        path: "settings",
                        element: <PharmacySettings />,
                    },
                ],
            },
            {
                path: "pharmacist-dashboard",
                element: (
                    <ProtectedRoute roles={["pharmacist"]}>
                        <PharmacistLayout />
                    </ProtectedRoute>
                ),
                children: [
                    {
                        index: true,
                        element: <PharmacistDashboard />,
                    },
                    {
                        path: "products",
                        element: <PharmacistProducts />,
                    },
                    {
                        path: "categories",
                        element: <PharmacistCategories />,
                    },
                    {
                        path: "purchases",
                        element: <PharmacistPurchases />,
                    },
                    {
                        path: "suppliers",
                        element: <PharmacistSuppliers />,
                    },
                    {
                        path: "batches",
                        element: <PharmacistBatches />,
                    },
                    {
                        path: "stock-movements",
                        element: <PharmacistStockMovements />,
                    },
                    {
                        path: "orders",
                        element: <PharmacistOrders />,
                    },
                    {
                        path: "prescriptions",
                        element: <PharmacistPrescriptions />,
                    },
                    {
                        path: "notifications",
                        element: <Notifications />,
                    },
                    {
                        path: "profile",
                        element: <Profile />,
                    },
                ],
            },
            {
                path: "cashier-dashboard",
                element: (
                    <ProtectedRoute roles={["cashier"]}>
                        <CashierLayout />
                    </ProtectedRoute>
                ),
                children: [
                    {
                        index: true,
                        element: <CashierDashboard />,
                    },
                    {
                        path: "invoices",
                        element: <CashierInvoices />,
                    },
                    {
                        path: "delivery-orders",
                        element: <CashierDeliveryOrders />,
                    },
                    {
                        path: "sales-returns",
                        element: <CashierSalesReturns />,
                    },
                    {
                        path: "notifications",
                        element: <Notifications />,
                    },
                    {
                        path: "profile",
                        element: <Profile />,
                    },
                ],
            },
        ],
    },
]);