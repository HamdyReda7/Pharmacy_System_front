import { createBrowserRouter, Outlet } from "react-router-dom";
import AllHome from "../pages/Home/AllHome";
import Login from "../pages/Login/Login";
import CreateAccount from "../pages/CreateaAccount/CreateAccount";
import DashboardLayout from "../pages/Dashboard/DashboardLayout/DashboardLayout";
import Dashboard from "../pages/Dashboard/Dashboard/Dashboard";
import Orders from "../pages/Dashboard/Orders/Orders";
import Users from "../pages/Dashboard/Users/Users";
import Products from "../pages/Dashboard/Products/Products";
import Categories from "../pages/Dashboard/Categories/Categories";
import Subscriptions from "../pages/Dashboard/Subscriptions/Subscriptions";
import Profile from "../pages/Dashboard/Profile/Profile";
import Admins from "../pages/Dashboard/Admins/Admins";
import Offer from "../pages/Offer/Offer";
import Shop from "../pages/Shop/Shop";
import Card from "../pages/Card/Card";
import Wishlist from "../pages/Wishlist/Wishlist";
import { LoadingProvider } from "../context/LoadingContext";
import PageLoader from "../components/PageLoader/PageLoader";
import ProtectedRoute from "../components/ProtectedRoute";
import UserProfile from "../pages/Profile/Profile";
import ProductDetails from "../pages/ProductDetails/ProductDetails";
import Checkout from "../pages/Checkout/Checkout";
import OrderSuccess from "../pages/OrderSuccess/OrderSuccess";

// Global Root Layout defining global loaders and page loaders
function RootLayout() {
    return (
        <LoadingProvider>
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
                index: true,
                element: <AllHome />,
            },
            {
                path: "login",
                element: <Login />,
            },
            {
                path: "Offer",
                element: <Offer />,
            },
            {
                path: "CreateAccount",
                element: <CreateAccount />,
            },
            {
                path: "shop",
                element: <Shop />,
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
                path: "dashboard",
                element: (
                    <ProtectedRoute roles={["admin", "manager"]}>
                        <DashboardLayout />
                    </ProtectedRoute>
                ),
                children: [
                    {
                        index: true,
                        element: <Dashboard />,
                    },
                    {
                        path: "orders",
                        element: <Orders />,
                    },
                    {
                        path: "customers",
                        element: <Users />,
                    },
                    {
                        path: "admins",
                        element: (
                            <ProtectedRoute roles={["manager"]}>
                                <Admins />
                            </ProtectedRoute>
                        ),
                    },
                    {
                        path: "products",
                        element: <Products />,
                    },
                    {
                        path: "categories",
                        element: <Categories />,
                    },
                    {
                        path: "subscriptions",
                        element: <Subscriptions />,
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