import { createBrowserRouter, Outlet } from "react-router-dom";
import AllHome from "../pages/Home/AllHome";
import Login from "../pages/Login/Login";
import CreateAccount from "../pages/CreateaAccount/CreateAccount";
import DashboardLayout from "../pages/Dashboard/DashboardLayout/DashboardLayout";
import Dashboard from "../pages/Dashboard/Dashboard/Dashboard";
import Orders from "../pages/Dashboard/Orders/Orders";
import Customers from "../pages/Dashboard/Customers/Customers";
import Products from "../pages/Dashboard/Products/Products";
import Categories from "../pages/Dashboard/Categories/Categories";
import Subscriptions from "../pages/Dashboard/Subscriptions/Subscriptions";
import Profile from "../pages/Dashboard/Profile/Profile";
import Offer from "../pages/Offer/Offer";
import Shop from "../pages/Shop/Shop";
import Card from "../pages/Card/Card";
import Wishlist from "../pages/Wishlist/Wishlist";
import { LoadingProvider } from "../context/LoadingContext";
import PageLoader from "../components/PageLoader/PageLoader";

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
                path: "dashboard",
                element: <DashboardLayout />,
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
                        element: <Customers />,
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