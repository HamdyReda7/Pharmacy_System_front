import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import { router } from "./router/Router";
import LanguageProvider from "./context/LanguageContext";
import { CartProvider } from "react-use-cart";
import { WishlistProvider } from "./context/WishlistContext";
import { AuthProvider } from "./context/AuthContext";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <LanguageProvider>
            <CartProvider>
                <WishlistProvider>
                    <AuthProvider>
                        <RouterProvider router={router} />
                    </AuthProvider>
                </WishlistProvider>
            </CartProvider>
        </LanguageProvider>
    </React.StrictMode>
);