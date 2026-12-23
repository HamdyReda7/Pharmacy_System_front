import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import { router } from "./router/Router";
import LanguageProvider from "./context/LanguageContext";
import { PublicPharmacyProvider } from "./context/PublicPharmacyContext";
import { PublicCategoriesProvider } from "./context/PublicCategoriesContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { AuthProvider } from "./context/AuthContext";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <LanguageProvider>
            <PublicPharmacyProvider>
                <PublicCategoriesProvider>
                    <CartProvider>
                        <AuthProvider>
                            <WishlistProvider>
                                <RouterProvider router={router} />
                            </WishlistProvider>
                        </AuthProvider>
                    </CartProvider>
                </PublicCategoriesProvider>
            </PublicPharmacyProvider>
        </LanguageProvider>
    </React.StrictMode>
);