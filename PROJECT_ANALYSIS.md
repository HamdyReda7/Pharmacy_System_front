# Comprehensive Project Architecture & Analysis: Pharmacy (PharmaCare)

> **Document Version:** 1.0.0  
> **Date of Analysis:** 2026-10-29  
> **Status:** Static Codebase & Architectural Inspection Complete  
> **Author:** Senior Full-Stack Software Engineer & Software Architect  
> **Target System:** `d:\project\snaabble\pharmacy`

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Technology Stack and Architecture](#2-technology-stack-and-architecture)
3. [Project Folder Structure](#3-project-folder-structure)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Backend Architecture](#5-backend-architecture)
6. [Database Schema and Relationships](#6-database-schema-and-relationships)
7. [Pharmacy Features and Their Implementation Status](#7-pharmacy-features-and-their-implementation-status)
8. [API Endpoint Documentation](#8-api-endpoint-documentation)
9. [Authentication and Authorization](#9-authentication-and-authorization)
10. [How to Run the Project](#10-how-to-run-the-project)
11. [Confirmed Issues and Potential Risks](#11-confirmed-issues-and-potential-risks)
12. [Dependencies and Configuration](#12-dependencies-and-configuration)
13. [Prioritized List of Recommended Improvements](#13-prioritized-list-of-recommended-improvements)
14. [Important Files to Understand Before Modifications](#14-important-files-to-understand-before-modifications)
15. [Complete Application Workflow](#15-complete-application-workflow)

---

## 1. Executive Summary

The **pharmacy** project (internally branded in UI as **PharmaCare** or **snaabble**) is a single-page web client built with **React 19**, **Vite 8**, and **React Router 7**.

### Key Findings
- **Frontend-Only Repository:** The workspace contains **strictly the client-side Single Page Application (SPA)**. There is no local backend server code, no local database engine, and no database migration files in this repository.
- **External Backend Integration:** The application connects over HTTP via [Axios](file:///d:/project/snaabble/pharmacy/src/services/api.js) to an external REST API backend configured via `VITE_API_URL` (currently pointed to a private LAN address: `http://10.73.153.40:8000/api`). The backend response signatures (`data`, `errors`, `status`, pagination structure) and route naming indicate that the API is powered by a **Laravel** application.
- **Bilingual Support (Arabic & English):** The entire application features full English and Arabic localization with bidirectional UI switching (`ltr` and `rtl`), custom CSS rules, and localized error messages.
- **Role-Based Workflows:** The system differentiates between standard customers (`user`), store administrators (`admin`), and managers (`manager`). Role-based access control (RBAC) gates access to the administrative dashboard and user-only checkout routes.
- **E-Commerce & Pharmacy Capabilities:** The project features a product catalog, category listings, keyword search, multi-criteria sorting, shopping cart, customer checkout, user profile management, customer order history, and administrative dashboards for orders, categories, products, customer accounts, and sub-administrators.
- **Zero Source Modifications:** This analysis strictly inspected existing source files. No source code was modified, refactored, or committed.

---

## 2. Technology Stack and Architecture

### 2.1 Core Technologies & Libraries

| Category | Technology / Library | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime / Library** | React | `^19.2.6` | Modern UI component rendering |
| **Virtual DOM Driver** | React DOM | `^19.2.6` | Client DOM binding |
| **Build & Bundler** | Vite | `^8.0.12` | Next-gen lightning-fast dev server and Rolldown/Rollup bundler |
| **Routing** | React Router DOM | `^7.18.0` | Client-side routing, nested routes, and navigation guards |
| **HTTP Client** | Axios | `^1.18.1` | REST API communication and response interception |
| **Cart Management** | `react-use-cart` | `^1.14.0` | LocalStorage-backed cart state, item counting, and total prices |
| **Icons** | `react-icons` (Feather Icons `fi`) | `^5.6.0` | Feather icon set |
| **Animations** | AOS (Animate On Scroll) | `^2.3.4` | On-scroll animation triggers |
| **Linter** | ESLint | `^10.3.0` | Code quality and React Hooks rules |

### 2.2 System Architecture Overview

```mermaid
graph TD
    User([Customer / Admin User Browser])
    
    subgraph Frontend ["React 19 SPA (Vite 8)"]
        Router["React Router 7 (/src/router/Router.jsx)"]
        Guards["ProtectedRoute (RBAC: user / admin / manager)"]
        State["Context Layer (Auth, Wishlist, Language, Loading)"]
        CartLib["react-use-cart (LocalStorage)"]
        Services["Services Layer (/src/services/*.js)"]
        AxiosInst["Axios Instance (/src/services/api.js)"]
    end
    
    subgraph ExternalBackend ["Remote API (Laravel REST Backend @ VITE_API_URL)"]
        AuthRoutes["Auth Endpoints (/login, /register, /logout)"]
        CustomerRoutes["Customer Endpoints (/products, /order, /my-orders)"]
        AdminRoutes["Admin Endpoints (/admin/*)"]
        ManagerRoutes["Manager Endpoints (/manager/*)"]
        RemoteDB[(Database: MySQL / PostgreSQL)]
    end
    
    User --> Router
    Router --> Guards
    Guards --> State
    State --> CartLib
    Router --> Services
    Services --> AxiosInst
    AxiosInst -->|HTTP JSON / Multipart| ExternalBackend
    ExternalBackend --> RemoteDB
```

---

## 3. Project Folder Structure

```
d:\project\snaabble\pharmacy
├── .env                       # Environment configuration (VITE_API_URL)
├── .env.example               # Example template for environment configuration
├── .gitignore                 # Git ignore configuration
├── eslint.config.js           # ESLint flat config
├── index.html                 # Single page application HTML template
├── package.json               # Project manifest, dependencies, scripts
├── package-lock.json          # Deterministic dependency tree lock
├── README.md                  # Default Vite template documentation
├── vite.config.js             # Vite build configuration (React plugin)
├── public/                    # Static assets served untouched
│   └── vite.svg
└── src/
    ├── App.jsx                # Placeholder root App component
    ├── main.jsx               # Application entry point: initializes React root & Context Providers
    ├── assets/
    │   └── images/            # Static image assets (header.jpg, section_home.jpg)
    ├── components/
    │   ├── ProtectedRoute.jsx # Route authentication & RBAC authorization guard
    │   ├── FloatingDropdown/  # Portal-based action dropdown menu
    │   ├── Footer/            # Footer component with quick links & info
    │   ├── MyOrders/          # Customer orders listing & order card component
    │   ├── Navbar/            # Navigation header with cart/wishlist counters & drawer
    │   ├── PageLoader/        # Top loading indicator component
    │   ├── ProductCard/       # Reusable product grid card component
    │   └── QuickViewModal/    # Product quick-preview modal with cart/wishlist integration
    ├── context/
    │   ├── AuthContext.jsx    # Session storage auth state, token monitoring, login/logout
    │   ├── LanguageContext.jsx# Language selector (ar/en), document.dir (rtl/ltr) management
    │   ├── LoadingContext.jsx # Global loading coordinator (navigation & fetch interceptor)
    │   └── WishlistContext.jsx# LocalStorage wishlist provider
    ├── hooks/
    │   ├── useLoading.js      # Hook to trigger manual global loading
    │   └── useTranslation.js  # Localization hook resolving dictionary keys
    ├── locales/
    │   ├── ar.js              # Arabic translation dictionary
    │   ├── en.js              # English translation dictionary
    │   └── index.js           # Translation export hub
    ├── pages/
    │   ├── Card/              # Shopping Cart page (Card.jsx, Card.css)
    │   ├── Checkout/          # Order checkout & delivery form (Checkout.jsx)
    │   ├── CreateaAccount/    # Customer registration page (CreateAccount.jsx)
    │   ├── Dashboard/         # Management dashboard sub-application
    │   │   ├── Admins/        # Manager-only admin account management
    │   │   ├── Categories/    # Category CRUD table and modals
    │   │   ├── Customers/     # Customers view placeholder
    │   │   ├── Dashboard/     # Main dashboard statistics widgets
    │   │   ├── DashboardLayout/# Sidebar, top navigation, and dashboard outlet
    │   │   ├── Orders/        # Admin orders management, status updates, order details modal
    │   │   ├── Products/      # Product inventory CRUD, multipart uploads, modals
    │   │   ├── Profile/       # Admin profile view
    │   │   ├── Subscriptions/ # Subscriptions view placeholder
    │   │   └── Users/         # Customer account listing and details modal
    │   ├── Home/              # Landing page sections (Header, Category, Why, Subscription)
    │   ├── Login/             # Authentication login screen
    │   ├── Offer/             # Discounted deals and special offers page
    │   ├── OrderSuccess/      # Post-checkout order confirmation screen
    │   ├── ProductDetails/    # In-depth single product page with image zoom
    │   ├── Profile/           # User profile editor, password/account deletion, order history
    │   ├── Shop/              # Products catalog with search, filter, sort, pagination
    │   └── Wishlist/          # Favorited products collection
    ├── router/
    │   └── Router.jsx         # React Router 7 route definitions & layouts
    ├── services/
    │   ├── adminService.js    # Manager admin user management API calls
    │   ├── api.js             # Axios instance & 401/403 session clearing interceptor
    │   ├── authService.js     # Login, registration, profile update, account deletion
    │   ├── categoryService.js # Category listings & admin CRUD operations
    │   ├── dashboardService.js# Parallel aggregation of dashboard counts
    │   ├── orderService.js    # Customer order checkout, my orders, admin order management
    │   ├── productService.js  # Product fetch, detail fetch, admin product CRUD
    │   └── userService.js     # User customer listing and user details for admin
    └── utils/
        ├── authSession.js     # SessionStorage token and user serializer/deserializer
        └── roleRedirect.js    # Role-based route redirection resolver
```

---

## 4. Frontend Analysis

### 4.1 Application Initialization & Startup
1. **Entry Point:** [index.html](file:///d:/project/snaabble/pharmacy/index.html) loads the root `div#root` and triggers the module [src/main.jsx](file:///d:/project/snaabble/pharmacy/src/main.jsx).
2. **Provider Hierarchy:**
   ```jsx
   <React.StrictMode>
     <LanguageProvider>      {/* Manages ar/en, sets document.dir and document.lang */}
       <CartProvider>         {/* Manages shopping cart items, counts, subtotals */}
         <WishlistProvider>   {/* Manages favorite products */}
           <AuthProvider>     {/* Loads session token, listens for session changes */}
             <RouterProvider router={router} />
           </AuthProvider>
         </WishlistProvider>
       </CartProvider>
     </LanguageProvider>
   </React.StrictMode>
   ```
3. **Router Root Layout:** Inside [src/router/Router.jsx](file:///d:/project/snaabble/pharmacy/src/router/Router.jsx), all routes are wrapped with `<RootLayout />`, which mounts `<LoadingProvider />`, `<PageLoader />`, and `<Outlet />`.

### 4.2 Routing & Navigation Structure

| Path | Component | Protected / Role Requirements | Description |
| :--- | :--- | :--- | :--- |
| `/` | `AllHome` | Public | Landing homepage with hero, bento grid, categories banner, perks |
| `/login` | `Login` | Public (auto-redirects if already logged in) | User and admin authentication login |
| `/CreateAccount` | `CreateAccount` | Public | Customer account registration |
| `/Offer` | `Offer` | Public | Filtered list of discounted products |
| `/shop` | `Shop` | Public | Main product catalog with filters, search, and pagination |
| `/cart` | `Card` | Public | Shopping cart inspection, quantity manipulation, subtotaling |
| `/wishlist` | `Wishlist` | Public | Favorite products list |
| `/product/:id` | `ProductDetails` | Public | Single product deep-dive with image zoom & usage info |
| `/profile` | `UserProfile` | Authenticated (`user`, `admin`, `manager`) | User profile settings, updates, order history |
| `/checkout` | `Checkout` | Authenticated (`user` only) | Delivery address form & order placement |
| `/order-success` | `OrderSuccess` | Authenticated (`user` only) | Post-order thank you screen |
| `/dashboard` | `DashboardLayout` | Authenticated (`admin`, `manager`) | Administrative portal container |
| `/dashboard/` | `Dashboard` | Authenticated (`admin`, `manager`) | High-level business metric statistics widgets |
| `/dashboard/orders` | `Orders` | Authenticated (`admin`, `manager`) | Order management, status transitions, item modals |
| `/dashboard/customers`| `Users` | Authenticated (`admin`, `manager`) | Registered customer directory and detail modal |
| `/dashboard/products` | `Products` | Authenticated (`admin`, `manager`) | Catalog inventory table, modal-based CRUD |
| `/dashboard/categories`| `Categories`| Authenticated (`admin`, `manager`) | Category table, image upload, modal-based CRUD |
| `/dashboard/admins` | `Admins` | Authenticated (`manager` only) | Administrator team management |
| `/dashboard/subscriptions`| `Subscriptions`| Authenticated (`admin`, `manager`) | Subscriptions page placeholder |
| `/dashboard/profile` | `Profile` | Authenticated (`admin`, `manager`) | Admin dashboard profile view |

### 4.3 State Management & Data Sharing

| Scope | Mechanism | Description |
| :--- | :--- | :--- |
| **Authentication & Session** | `AuthContext` + `sessionStorage` | Keeps `user` object and Bearer `token`. Auto-syncs and listens to storage changes to force logout if token is removed. |
| **Language & Direction** | `LanguageContext` + `localStorage` | Toggles between `en` (LTR) and `ar` (RTL). Adjusts HTML attributes `document.documentElement.lang` and `dir`. |
| **Shopping Cart** | `react-use-cart` + `localStorage` | Handles item addition, quantity increments/decrements, item removal, and grand total calculations. |
| **Wishlist** | `WishlistContext` + `localStorage` | Stores favorited product objects and IDs with instant toggle feedback. |
| **Product Caching** | Memory Cache (`productCache`) | [productService.js](file:///d:/project/snaabble/pharmacy/src/services/productService.js) caches loaded product details by ID in-memory to prevent repeated network trips. |
| **Global Loading** | `LoadingContext` | Detects route changes and intercepts `window.fetch` requests to display a top progress bar. |

### 4.4 Form Handling, Validation, and Error Handling
- **Forms:** Handled as controlled React inputs (`useState`).
- **Validation:** Client-side custom validation handles email regexes, required fields, password confirmation matching, price constraint checks (`price_after <= price_before`), and minimum image requirements.
- **Server Errors:** Laravel validation responses (`HTTP 422`) returning `error.response.data.errors` are parsed in `Login`, `CreateAccount`, `Profile`, `AddProductModal`, and `AddAdminModal`, mapping backend field errors directly underneath their respective inputs.

---

## 5. Backend Analysis

*(Based strictly on client-side API contracts, request payloads, response schemas, and error handling)*

### 5.1 Architecture & Remote Framework
- **Framework Signature:** The backend exhibits the hallmarks of a **Laravel 10/11 REST API** using Laravel Sanctum for API token issuance and Laravel FormRequest validation.
- **Base URL:** Resolved from `import.meta.env.VITE_API_URL` (`http://10.73.153.40:8000/api`).
- **Response Format:** Uniform JSON envelope structure:
  ```json
  {
    "status": true,
    "message": "Success message",
    "data": { ... },
    "pagination": {
      "current_page": 1,
      "last_page": 5,
      "total": 48,
      "per_page": 10
    }
  }
  ```
  Or for collections:
  ```json
  {
    "status": true,
    "data": [ ... ],
    "pagination": { ... }
  }
  ```
  On validation errors (`422 Unprocessable Entity`):
  ```json
  {
    "message": "The given data was invalid.",
    "errors": {
      "email": ["The email has already been taken."]
    }
  }
  ```

### 5.2 Request Lifecycle & Security Interceptors
1. **Request Outbound:** Axios instance configured in [src/services/api.js](file:///d:/project/snaabble/pharmacy/src/services/api.js) sends `Accept: application/json` and `Content-Type: application/json` (or `multipart/form-data` for file uploads).
2. **Authorization Header:** Authenticated requests manually inject `Authorization: Bearer <token>` from the session state.
3. **Response Inbound & Auto-Logout:** An Axios interceptor traps HTTP `401 Unauthorized` and `403 Forbidden` responses, clears local session storage via `clearSession()`, and forces a page redirect to `/login`.

---

## 6. Database Analysis

*(Inferred from backend models, API serializers, and request payloads)*

Because this repository contains only the frontend application, the database schema is deduced from the active REST API payload contracts:

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places"
    CATEGORIES ||--o{ PRODUCTS : "contains"
    PRODUCTS ||--o{ ORDER_ITEMS : "included in"
    ORDERS ||--|{ ORDER_ITEMS : "consists of"

    USERS {
        bigint id PK
        string name
        string email
        string phone
        string role "user | admin | manager"
        boolean status
        string image
        timestamp created_at
    }

    CATEGORIES {
        bigint id PK
        string name "Arabic name"
        string name_en "English name"
        string image_path
        boolean status
        int products_count
        timestamp created_at
    }

    PRODUCTS {
        bigint id PK
        bigint category_id FK
        string title_ar
        string title_en
        text description_ar
        text description_en
        decimal price_before
        decimal price_after
        int quantity
        boolean status
        json images
        timestamp created_at
    }

    ORDERS {
        bigint id PK
        bigint user_id FK
        string order_number
        string name
        string phone
        string governorate
        text address
        text notes
        string status "pending | processing | completed | cancelled"
        decimal total_price
        timestamp created_at
    }

    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        int quantity
        decimal price
        decimal total
    }
```

### 6.1 Database Columns & Foreign Key Schema
- **`users`:** `id`, `name`, `email`, `phone`, `password`, `role` (`user`, `admin`, `manager`), `status` (1/0), `image`, `created_at`.
- **`categories`:** `id`, `name` (Arabic), `name_en` (English), `image` / `image_path`, `status`, `products_count`, `created_at`.
- **`products`:** `id`, `category_id` (FK referencing `categories.id`), `title_ar`, `title_en`, `description_ar`, `description_en`, `price_before`, `price_after`, `quantity`, `status`, `images` (array of image URLs or file paths), `created_at`.
- **`orders`:** `id`, `user_id` (FK referencing `users.id`), `order_number`, `name`, `phone`, `governorate`, `address`, `notes`, `status` (`pending`, `processing`, `completed`, `cancelled`), `total_price`, `created_at`.
- **`order_items`:** `id`, `order_id` (FK referencing `orders.id`), `product_id` (FK referencing `products.id`), `quantity`, `price`, `total`.

### 6.2 Data Integrity Risks & Missing Backend Relationships
1. **Category Deletion Cascade Risk:** When deleting a category via `DELETE /admin/delete/category/:id`, if foreign keys in `products` are not configured with `ON DELETE RESTRICT` or `SET NULL`, products could become orphaned or trigger unhandled server foreign key constraint errors (SQL 500).
2. **Product Deletion with Existing Orders:** Deleting a product via `DELETE /admin/delete/product/:id` that belongs to past orders will fail or corrupt order line item records unless the backend uses soft deletes (`SoftDeletes`).
3. **Cart Concurrency & Inventory Lock:** The frontend places orders using product IDs and quantities without a prior stock check or reservation. If stock drops between cart addition and checkout, the backend could fail with an unhandled exception.

---

## 7. Pharmacy Features and Their Implementation Status

| Feature Area | Status | Evidence & Actual Code Implementation |
| :--- | :--- | :--- |
| **Medicines & Product Catalog** | **Fully Implemented** | Full browsing, catalog view, detailed product pages with zoomable galleries, specifications, stock flags. ([Shop.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Shop/Shop.jsx), [ProductDetails.jsx](file:///d:/project/snaabble/pharmacy/src/pages/ProductDetails/ProductDetails.jsx)). |
| **Categories & Categorization** | **Fully Implemented** | Dynamic category filter in shop; admin category CRUD with multipart image uploads. ([Categories.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Dashboard/Categories/Categories.jsx)). |
| **Inventory & Stock Management** | **Partially Implemented** | Products display `stock`, `quantity`, and `in_stock` flags. Stock is decremented upon order creation on backend. However, low-stock warnings, inventory re-order alerts, and automated stock logs are not present. |
| **Medicine Prices & Discounts** | **Fully Implemented** | Supports `price_before`, `price_after`, calculated `discount_percentage`, dedicated `/Offer` page, and savings calculation in cart. |
| **Expiry Dates & Batch Tracking** | **Missing** | Neither the UI nor the product CRUD modals or data models include batch numbers, manufacturing dates, or expiration date tracking. |
| **Shopping Cart & Checkout** | **Fully Implemented** | Persistent cart (`react-use-cart`), subtotaling, shipping cost calculation, delivery details form (Governorate, Address, Notes), submission to `POST /order`. ([Checkout.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Checkout/Checkout.jsx)). |
| **Orders & Order Status** | **Fully Implemented** | Customer order history in Profile ([MyOrders.jsx](file:///d:/project/snaabble/pharmacy/src/components/MyOrders/MyOrders.jsx)); Admin order management with status dropdown updates (`pending`, `processing`, `completed`, `cancelled`) and modal review ([Orders.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Dashboard/Orders/Orders.jsx)). |
| **Customers & User Accounts** | **Fully Implemented** | Customer registration, login, profile editing with avatar upload, account deletion, and admin customer table inspection. |
| **Admin Dashboard & RBAC** | **Fully Implemented** | Dedicated dashboard layout with RBAC route protection. Admins manage products, orders, categories, customers. Managers additionally manage sub-admins. |
| **Search, Filtering, and Sorting** | **Fully Implemented** | Client-side keyword search (Arabic and English), category filtering, sort by price (asc/desc), rating, newest, and offers. |
| **Payments & Online Gateway** | **Partially Implemented** | Only **Cash on Delivery (COD)** checkout is supported. No payment gateway integration (Stripe, Fawry, Paymob, PayPal) exists in the code. |
| **Reports, Analytics & Sales** | **Partially Implemented** | Dashboard displays aggregated counts for products, categories, users, orders, and admins ([dashboardService.js](file:///d:/project/snaabble/pharmacy/src/services/dashboardService.js)). Detailed financial analytics, revenue charts, and exportable reports are missing. |
| **Prescription Upload** | **Partially Implemented / UI Only** | Homepage Hero features a prescription upload dropzone UI banner ([Header.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Home/Header/Header.jsx#L44-L55)), but it is not connected to any backend endpoint or upload handler. |
| **Subscriptions** | **Stub / Incomplete** | Route `/dashboard/subscriptions` exists, but the component [Subscriptions.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Dashboard/Subscriptions/Subscriptions.jsx) is an empty title placeholder. |

---

## 8. API Endpoint Documentation

*(All endpoints verified directly from the service layer implementation)*

### 8.1 Authentication Endpoints ([src/services/authService.js](file:///d:/project/snaabble/pharmacy/src/services/authService.js))

| Method | Endpoint | Purpose | Auth Required | Request Payload | Response Schema |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/register` | Register new customer account | No | `{ name, email, phone, password, password_confirmation }` | `{ success: true, data: User, token: string }` |
| `POST` | `/login` | Authenticate customer/admin | No | `{ email, password }` | `{ success: true, data: User, token: string }` |
| `POST` | `/logout` | Invalidate current user token | Bearer Token | None (`{}`) | `{ success: true, message: string }` |
| `POST` | `/update-profile` | Update profile details and avatar | Bearer Token | `FormData` (`name`, `email`, `phone`, optional `image`) | `{ success: true, data: User, message: string }` |
| `DELETE`| `/delete-account` | Permanently delete user account | Bearer Token | None | `{ success: true, message: string }` |

### 8.2 Product Endpoints ([src/services/productService.js](file:///d:/project/snaabble/pharmacy/src/services/productService.js))

| Method | Endpoint | Purpose | Auth Required | Request Parameters / Payload | Response Schema |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/products` | List all active store products | No | None | `{ status: true, data: Product[] }` |
| `GET` | `/show/product/:id` | Get single product details | No | URL parameter `id` | `{ status: true, data: Product }` |
| `GET` | `/product/offers` | Get products flagged with discounts | No | None | `{ status: true, data: Product[] }` |
| `GET` | `/admin/products?page=:page` | Admin paginated product list | Bearer (Admin) | Query parameter `page` | `{ status: true, data: Product[], pagination: Pagination }` |
| `POST` | `/admin/create/product` | Create a new product | Bearer (Admin) | `FormData` (`category_id`, `title_ar`, `title_en`, `description_ar`, `description_en`, `price_before`, `price_after`, `quantity`, `images[]`) | `{ status: true, message: string, data: Product }` |
| `POST` | `/admin/update/product/:id` | Update existing product | Bearer (Admin) | `FormData` (fields above + `delete_images[]`) | `{ status: true, message: string, data: Product }` |
| `DELETE`| `/admin/delete/product/:id` | Delete product from store | Bearer (Admin) | URL parameter `id` | `{ status: true, message: string }` |

### 8.3 Category Endpoints ([src/services/categoryService.js](file:///d:/project/snaabble/pharmacy/src/services/categoryService.js))

| Method | Endpoint | Purpose | Auth Required | Request Parameters / Payload | Response Schema |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/admin/categories?page=:page` | Paginated list of categories | Bearer (Admin) | Query parameter `page` | `{ status: true, data: Category[], pagination: Pagination }` |
| `POST` | `/admin/create/category` | Create new product category | Bearer (Admin) | `FormData` (`name_ar`, `name_en`, `image`) | `{ status: true, message: string, data: Category }` |
| `POST` | `/admin/update/category/:id` | Update existing category | Bearer (Admin) | `FormData` (`name_ar`, `name_en`, optional `image`) | `{ status: true, message: string, data: Category }` |
| `DELETE`| `/admin/delete/category/:id` | Delete category | Bearer (Admin) | URL parameter `id` | `{ status: true, message: string }` |

### 8.4 Order Endpoints ([src/services/orderService.js](file:///d:/project/snaabble/pharmacy/src/services/orderService.js))

| Method | Endpoint | Purpose | Auth Required | Request Parameters / Payload | Response Schema |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/order` | Place a checkout order | Bearer (User) | `{ name, phone, governorate, address, notes, items: [{ product_id, quantity }] }` | `{ status: true, message: string, data: Order }` |
| `GET` | `/my-orders` | Get orders for logged-in user | Bearer (User) | None | `{ status: true, data: Order[] }` |
| `GET` | `/admin/all/orders?page=:page` | Get all orders in dashboard | Bearer (Admin) | Query parameter `page` | `{ status: true, data: Order[], pagination: Pagination }` |
| `POST` | `/admin/update/order/:id/status`| Update status of an order | Bearer (Admin) | `{ status: "pending"\|"processing"\|"completed"\|"cancelled" }` | `{ status: true, message: string }` |

### 8.5 User & Admin Management Endpoints

| Method | Endpoint | Purpose | Auth Required | Request Parameters / Payload | Service File |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/admin/users?page=:page` | List registered customer users | Bearer (Admin) | Query parameter `page` | [userService.js](file:///d:/project/snaabble/pharmacy/src/services/userService.js) |
| `GET` | `/admin/show/user/:id` | Get customer user details | Bearer (Admin) | URL parameter `id` | [userService.js](file:///d:/project/snaabble/pharmacy/src/services/userService.js) |
| `GET` | `/manager/all-admin?page=:page` | List all administrators | Bearer (Manager)| Query parameter `page` | [adminService.js](file:///d:/project/snaabble/pharmacy/src/services/adminService.js) |
| `POST` | `/manager/add-admin` | Create new administrator | Bearer (Manager)| `FormData` (`name`, `email`, `phone`, `password`, `password_confirmation`, `role`, optional `image`) | [adminService.js](file:///d:/project/snaabble/pharmacy/src/services/adminService.js) |
| `POST` | `/manager/update-admin/:id`| Update administrator profile | Bearer (Manager)| `FormData` (`name`, `email`, `phone`, optional `password`, `role`, `status`, optional `image`) | [adminService.js](file:///d:/project/snaabble/pharmacy/src/services/adminService.js) |
| `DELETE`| `/manager/delete-admin/:id`| Delete administrator account | Bearer (Manager)| URL parameter `id` | [adminService.js](file:///d:/project/snaabble/pharmacy/src/services/adminService.js) |
| `GET` | `/manager/show-admin/:id` | View administrator details | Bearer (Manager)| URL parameter `id` | [adminService.js](file:///d:/project/snaabble/pharmacy/src/services/adminService.js) |

---

## 9. Authentication and Authorization

### 9.1 Authentication Strategy
- **Token Mechanism:** Bearer Tokens issued by the backend upon calling `POST /login` or `POST /register`.
- **Storage:** Persisted in browser `sessionStorage` under keys `snaabble_token` and `snaabble_user` ([authSession.js](file:///d:/project/snaabble/pharmacy/src/utils/authSession.js)).
- **Session Liveness Enforcement:** [AuthContext.jsx](file:///d:/project/snaabble/pharmacy/src/context/AuthContext.jsx#L23-L41) runs a periodic 1-second interval timer and listens to window `focus` events. If the token in `sessionStorage` is altered or removed, the user is immediately signed out and redirected to `/login`.

### 9.2 Authorization & Role-Based Access Control (RBAC)
Role control is enforced using the `<ProtectedRoute roles={[...]} />` guard component ([ProtectedRoute.jsx](file:///d:/project/snaabble/pharmacy/src/components/ProtectedRoute.jsx)):
- **Roles Defined:**
  - `user`: Standard customer. Authorized for `/checkout`, `/order-success`, and `/profile`. Denied access to `/dashboard/*`.
  - `admin`: Store administrator. Authorized for `/dashboard`, `/dashboard/orders`, `/dashboard/products`, `/dashboard/categories`, `/dashboard/customers`. Denied access to `/dashboard/admins`.
  - `manager`: Super administrator. Authorized for all `/dashboard/*` routes, including `/dashboard/admins` to create, modify, and delete admin accounts.
- **Redirection Logic:** [roleRedirect.js](file:///d:/project/snaabble/pharmacy/src/utils/roleRedirect.js) dynamically redirects users upon login: `user` goes to `/profile`, while `admin` and `manager` are routed to `/dashboard`.

---

## 10. How to Run the Project

### 10.1 Required Software
- **Node.js:** v18.0.0 or higher (v20+ recommended).
- **npm:** v9.0.0 or higher.
- **Backend API:** An active instance of the Pharmacy REST API accessible via HTTP.

### 10.2 Installation Steps
1. Open a terminal in the project directory:
   ```powershell
   cd d:\project\snaabble\pharmacy
   ```
2. Install npm dependencies:
   ```powershell
   npm install
   ```

### 10.3 Environment Configuration
1. Inspect the `.env` file in the root directory:
   ```env
   VITE_API_URL=http://10.73.153.40:8000/api
   ```
2. If running against a local Laravel server, update `.env` to:
   ```env
   VITE_API_URL=http://localhost:8000/api
   ```

### 10.4 Startup Commands
- **Start Development Server:**
  ```powershell
  npm run dev
  ```
  Vite will launch the local development server (typically at `http://localhost:5173/`).

- **Production Build:**
  ```powershell
  npm run build
  ```
  Compiles and minifies assets into the `dist/` folder.

- **Preview Production Bundle:**
  ```powershell
  npm run preview
  ```

- **Run Linter:**
  ```powershell
  npm run lint
  ```

---

## 11. Confirmed Issues and Potential Risks

### 11.1 Confirmed Code Issues (Bugs & Technical Debt)
1. **Ineffective Global Fetch Interceptor in `LoadingContext.jsx`:**  
   [LoadingContext.jsx](file:///d:/project/snaabble/pharmacy/src/context/LoadingContext.jsx#L22-L44) overrides `window.fetch` to toggle the loading state. However, the entire application uses **Axios** ([api.js](file:///d:/project/snaabble/pharmacy/src/services/api.js)), not `window.fetch`. Consequently, API calls do not automatically trigger the global page loader.
2. **Unimplemented Stub Method in `authService.js`:**  
   `authService.getProfile()` throws `new Error("getProfile() not implemented yet.")` ([authService.js](file:///d:/project/snaabble/pharmacy/src/services/authService.js#L41-L44)). If called anywhere, it will cause an unhandled runtime error.
3. **Empty Dashboard Sub-Pages:**  
   [Subscriptions.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Dashboard/Subscriptions/Subscriptions.jsx) and [Customers.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Dashboard/Customers/Customers.jsx) are bare title stubs. While the router uses `Users.jsx` for `/dashboard/customers`, `Customers.jsx` remains dead code.
4. **Dead Links in Home Sections:**  
   [Category.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Home/Category/Category.jsx#L22-L76) links to `/categories/medicine`, `/categories/vitamins`, etc. These routes are **not defined** in [Router.jsx](file:///d:/project/snaabble/pharmacy/src/router/Router.jsx), resulting in blank screens or uncaught fallback behavior when clicked.
5. **SessionStorage vs Multi-Tab Experience:**  
   Tokens are stored in `sessionStorage` rather than `localStorage`. If a user opens a link in a new tab, their session is lost, forcing them to re-login.

### 11.2 Potential Architecture & Security Risks
1. **Local Network IP Hardcoded in `.env`:**  
   `VITE_API_URL` points to `http://10.73.153.40:8000/api`. If the server host changes DHCP IP on the local network, all API calls will immediately fail with connection timeouts.
2. **Single Bundle Size Warning:**  
   The minified vendor JavaScript bundle is `661.73 kB` (exceeds the 500 kB limit). Lack of code-splitting (`React.lazy` / dynamic imports) impairs first-contentful-paint (FCP) on mobile connections.
3. **Absence of Rate Limiting / Debounce in Table Searches:**  
   Dashboard searches filter in-memory, but when page pagination is combined with search, excessive state recalculations occur.
4. **No SSL on Dev / Backend Endpoint:**  
   Traffic to `http://10.73.153.40:8000` is unencrypted HTTP, transmitting Bearer tokens and personal customer addresses in plaintext across the local network.

---

## 12. Dependencies and Configuration

### Dependencies Analysis (`package.json`)
- `react` & `react-dom` (`^19.2.6`): Using the latest major release of React 19.
- `react-router-dom` (`^7.18.0`): Modern v7 router using declarative route configurations.
- `axios` (`^1.18.1`): Stable promise-based HTTP client.
- `react-use-cart` (`^1.14.0`): Lightweight cart manager, works seamlessly with React 19.
- `react-icons` (`^5.6.0`): Feather icon suite.
- `aos` (`^2.3.4`): Scroll animations.

### Scripts
- `npm run dev`: Runs `vite` development server.
- `npm run build`: Runs `vite build` production bundler.
- `npm run lint`: Runs `eslint .` across all files.
- `npm run preview`: Runs `vite preview` to inspect build artifacts.

---

## 13. Prioritized List of Recommended Improvements

### Priority 1: High (Stability & Navigation Fixes)
1. **Route Fixes for Homepage Categories:** Update [Category.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Home/Category/Category.jsx) to link to `/shop?category=<slug>` instead of non-existent `/categories/<name>` routes.
2. **Fix Global PageLoader Integration:** Hook Axios interceptors in [api.js](file:///d:/project/snaabble/pharmacy/src/services/api.js) directly into `LoadingContext` so network activity triggers the loading bar rather than relying on `window.fetch`.
3. **Environment Host Configuration:** Configure an environment fallback or proxy in `vite.config.js` to avoid broken builds if `10.73.153.40` is unreachable.

### Priority 2: Medium (Architecture & Performance)
1. **Implement Route-Based Code Splitting:** Wrap heavy pages (`Dashboard`, `Shop`, `Checkout`, `ProductDetails`) in `React.lazy()` and `<Suspense>` to reduce bundle size from `661 kB` to smaller sub-chunks.
2. **Complete Prescription Flow:** Connect the Homepage Prescription upload banner to an actual file upload modal and backend endpoint.
3. **Integrate Real Payment Gateway:** Implement a payment step in checkout (e.g., Paymob, Stripe, or Fawry) alongside Cash on Delivery.

### Priority 3: Low (Feature Enhancements & Polish)
1. **Pharmacy-Specific Features:** Introduce expiration date tracking, batch number displays, and active pharmaceutical ingredient search.
2. **Dashboard Analytics Charts:** Integrate chart libraries (e.g., Chart.js or Recharts) into `/dashboard` to display revenue and order trend lines.
3. **Clean Up Unused Stubs:** Remove unused components like `Customers.jsx` and either implement or deprecate `Subscriptions.jsx`.

---

## 14. Important Files to Understand Before Modifications

Before implementing any changes, developers should review these 5 critical files:

1. [src/router/Router.jsx](file:///d:/project/snaabble/pharmacy/src/router/Router.jsx): Controls the entire page hierarchy, route guards, layouts, and access rules.
2. [src/services/api.js](file:///d:/project/snaabble/pharmacy/src/services/api.js): Central Axios instance managing API base URLs, headers, and authentication error redirects.
3. [src/context/AuthContext.jsx](file:///d:/project/snaabble/pharmacy/src/context/AuthContext.jsx): Central auth state controlling user roles, token persistence, and session termination.
4. [src/services/productService.js](file:///d:/project/snaabble/pharmacy/src/services/productService.js): Contains product normalization (`mapApiProductToUI`), caching, and all store catalog queries.
5. [src/pages/Checkout/Checkout.jsx](file:///d:/project/snaabble/pharmacy/src/pages/Checkout/Checkout.jsx): Connects customer cart state, delivery validation, and backend order creation.

---

## 15. Complete Application Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer / User
    participant Browser as React Frontend
    participant Cart as Cart Context
    participant Auth as Auth Context
    participant API as Axios / API Service
    participant Backend as Remote Laravel Backend
    participant DB as Remote Database

    %% Browse & Add to Cart
    Customer->>Browser: Opens /shop
    Browser->>API: GET /products
    API->>Backend: HTTP GET /api/products
    Backend->>DB: SELECT * FROM products WHERE status=1
    DB-->>Backend: Records
    Backend-->>API: JSON { status: true, data: [...] }
    API-->>Browser: Normalized Products
    Browser-->>Customer: Renders Product Cards
    Customer->>Browser: Clicks "Add to Cart"
    Browser->>Cart: addItem(product) -> LocalStorage Updated

    %% Checkout
    Customer->>Browser: Navigates to /checkout
    Browser->>Auth: Verifies isAuthenticated & role == "user"
    Auth-->>Browser: Authorized
    Customer->>Browser: Fills delivery details & clicks "Place Order"
    Browser->>API: POST /order { items, name, phone, address, ... }
    API->>Backend: HTTP POST /api/order (Authorization: Bearer <token>)
    Backend->>DB: INSERT INTO orders & order_items, decrement inventory
    DB-->>Backend: Order Created (ORD-XXXX)
    Backend-->>API: JSON { status: true, message: "Order placed" }
    API-->>Browser: Success Response
    Browser->>Cart: emptyCart()
    Browser-->>Customer: Redirects to /order-success

    %% Admin Management
    actor Admin as Store Admin
    Admin->>Browser: Logs in at /login with Admin credentials
    Browser->>API: POST /login { email, password }
    API->>Backend: HTTP POST /api/login
    Backend-->>API: { success: true, token: "...", data: { role: "admin" } }
    API-->>Browser: Token & Admin Data
    Browser->>Auth: login(userData, token) -> sessionStorage
    Browser->>Browser: roleRedirect -> /dashboard
    Admin->>Browser: Navigates to /dashboard/orders
    Browser->>API: GET /admin/all/orders?page=1
    API->>Backend: HTTP GET /api/admin/all/orders
    Backend-->>Browser: Returns Orders List
    Admin->>Browser: Changes order status to "completed"
    Browser->>API: POST /admin/update/order/:id/status { status: "completed" }
    API->>Backend: HTTP POST /api/admin/update/order/:id/status
    Backend->>DB: UPDATE orders SET status='completed'
    Backend-->>Browser: Status updated confirmation
