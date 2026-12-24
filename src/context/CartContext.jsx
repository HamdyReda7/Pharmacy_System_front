import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getCartItemStockIssue,
  getProductStockInfo,
} from "../utils/productStock";

const CartContext = createContext(null);

const LEGACY_STORAGE_KEY = "react-use-cart";

const toPositiveNumber = (val, fallback = 0) => {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
};

const toPositiveQuantity = (val) => {
  const num = Math.floor(Number(val));
  return Number.isFinite(num) && num > 0 ? num : 0;
};

/**
 * Pure in-memory Shopping Cart provider.
 * Intentionally does NOT read or write cart items to localStorage or sessionStorage.
 * Cart persists across SPA navigations within the current session and starts empty on reload.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Clear any leftover legacy react-use-cart key without touching any other localStorage data.
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const getItemQuantity = useCallback(
    (id) => {
      if (id === undefined || id === null) return 0;
      const found = items.find((item) => String(item.id) === String(id));
      return found ? toPositiveQuantity(found.quantity) : 0;
    },
    [items]
  );

  const addItem = useCallback((product, quantity = 1) => {
    if (!product || product.id === undefined || product.id === null) {
      return { ok: false, reason: "invalid", added: 0 };
    }
    const qtyToAdd = toPositiveQuantity(quantity);
    if (qtyToAdd <= 0) {
      return { ok: false, reason: "invalid", added: 0 };
    }

    const stockInfo = getProductStockInfo(product);
    if (stockInfo.isOutOfStock) {
      return { ok: false, reason: "out_of_stock", added: 0, available: 0 };
    }

    const idKey = String(product.id);
    const existing = itemsRef.current.find((item) => String(item.id) === idKey);
    const currentQty = existing ? toPositiveQuantity(existing.quantity) : 0;

    if (stockInfo.hasStockCount) {
      const remaining = Math.max(0, stockInfo.stock - currentQty);
      if (remaining <= 0) {
        return {
          ok: false,
          reason: "max_stock",
          added: 0,
          available: stockInfo.stock,
        };
      }
      if (qtyToAdd > remaining) {
        return {
          ok: false,
          reason: "insufficient",
          added: 0,
          available: stockInfo.stock,
          remaining,
        };
      }
    }

    const unitPrice = toPositiveNumber(product.final_price ?? product.price, 0);

    setItems((prev) => {
      const existingIdx = prev.findIndex((item) => String(item.id) === idKey);
      if (existingIdx !== -1) {
        const next = [...prev];
        const prevItem = next[existingIdx];
        const nextQty = toPositiveQuantity(prevItem.quantity) + qtyToAdd;
        next[existingIdx] = {
          ...prevItem,
          price: unitPrice,
          stock: stockInfo.stock,
          available_quantity: stockInfo.stock,
          in_stock: stockInfo.inStock,
          is_out_of_stock: stockInfo.isOutOfStock,
          is_active: stockInfo.active,
          quantity: nextQty,
          itemTotal: Number((unitPrice * nextQty).toFixed(2)),
        };
        return next;
      }

      return [
        ...prev,
        {
          ...product,
          price: unitPrice,
          stock: stockInfo.stock,
          available_quantity: stockInfo.stock,
          in_stock: stockInfo.inStock,
          is_out_of_stock: stockInfo.isOutOfStock,
          is_active: stockInfo.active,
          quantity: qtyToAdd,
          itemTotal: Number((unitPrice * qtyToAdd).toFixed(2)),
        },
      ];
    });

    return { ok: true, added: qtyToAdd, available: stockInfo.stock };
  }, []);

  const updateItemQuantity = useCallback((id, quantity) => {
    if (id === undefined || id === null) return { ok: false, reason: "invalid" };
    const idKey = String(id);
    const nextQty = Math.floor(Number(quantity));

    if (!Number.isFinite(nextQty) || nextQty <= 0) {
      setItems((prev) => prev.filter((item) => String(item.id) !== idKey));
      return { ok: true, quantity: 0 };
    }

    const existing = itemsRef.current.find((item) => String(item.id) === idKey);
    if (!existing) return { ok: false, reason: "not_found" };

    const stockInfo = getProductStockInfo({
      available_quantity: existing.available_quantity,
      stock_quantity: existing.stock_quantity,
      stock: existing.stock,
      in_stock: existing.in_stock,
      is_active: existing.is_active,
      status: existing.status,
    });

    // When increasing quantity, block if out of stock or exceeding available stock
    if (nextQty > toPositiveQuantity(existing.quantity)) {
      if (stockInfo.isOutOfStock) {
        return { ok: false, reason: "out_of_stock", available: 0 };
      }
      if (stockInfo.hasStockCount && nextQty > stockInfo.stock) {
        return {
          ok: false,
          reason: "insufficient",
          available: stockInfo.stock,
        };
      }
    }

    setItems((prev) =>
      prev.map((item) => {
        if (String(item.id) !== idKey) return item;
        return {
          ...item,
          quantity: nextQty,
          itemTotal: Number((toPositiveNumber(item.price, 0) * nextQty).toFixed(2)),
        };
      })
    );

    return { ok: true, quantity: nextQty, available: stockInfo.stock };
  }, []);

  const syncItemsWithProducts = useCallback((latestProducts = []) => {
    if (!Array.isArray(latestProducts)) return;
    const byId = new Map();
    latestProducts.forEach((p) => {
      if (p && p.id !== undefined && p.id !== null) {
        byId.set(String(p.id), p);
      }
    });

    setItems((prev) =>
      prev.map((item) => {
        const fresh = byId.get(String(item.id));
        if (!fresh) {
          // Product was removed/deactivated from live public catalog -> mark unavailable
          if (latestProducts.length > 0) {
            return {
              ...item,
              stock: 0,
              available_quantity: 0,
              in_stock: false,
              is_out_of_stock: true,
              is_active: false,
            };
          }
          return item;
        }
        const stockInfo = getProductStockInfo(fresh);
        const unitPrice = toPositiveNumber(
          fresh.final_price ?? fresh.price ?? item.price,
          0
        );
        const qty = toPositiveQuantity(item.quantity);
        return {
          ...item,
          price: unitPrice,
          final_price: unitPrice,
          selling_price: fresh.selling_price ?? item.selling_price,
          old_price: fresh.old_price ?? item.old_price,
          has_discount: fresh.has_discount ?? item.has_discount,
          discount_percentage: fresh.discount_percentage ?? item.discount_percentage,
          stock: stockInfo.stock,
          available_quantity: stockInfo.stock,
          in_stock: stockInfo.inStock,
          is_out_of_stock: stockInfo.isOutOfStock,
          is_active: stockInfo.active,
          status: fresh.status ?? item.status,
          itemTotal: Number((unitPrice * qty).toFixed(2)),
        };
      })
    );
  }, []);

  const removeItem = useCallback((id) => {
    if (id === undefined || id === null) return;
    const idKey = String(id);
    setItems((prev) => prev.filter((item) => String(item.id) !== idKey));
  }, []);

  const emptyCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalUniqueItems = items.length;

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + toPositiveQuantity(item.quantity), 0),
    [items]
  );

  const cartTotal = useMemo(
    () =>
      Number(
        items
          .reduce(
            (sum, item) =>
              sum + toPositiveNumber(item.price, 0) * toPositiveQuantity(item.quantity),
            0
          )
          .toFixed(2)
      ),
    [items]
  );

  const isEmpty = items.length === 0;

  const stockIssues = useMemo(() => {
    const map = {};
    items.forEach((item) => {
      const issue = getCartItemStockIssue(item);
      if (issue) {
        map[String(item.id)] = issue;
      }
    });
    return map;
  }, [items]);

  const hasStockIssues = Object.keys(stockIssues).length > 0;

  const value = useMemo(
    () => ({
      items,
      isEmpty,
      totalItems,
      totalUniqueItems,
      cartTotal,
      stockIssues,
      hasStockIssues,
      getItemQuantity,
      addItem,
      updateItemQuantity,
      removeItem,
      emptyCart,
      syncItemsWithProducts,
    }),
    [
      items,
      isEmpty,
      totalItems,
      totalUniqueItems,
      cartTotal,
      stockIssues,
      hasStockIssues,
      getItemQuantity,
      addItem,
      updateItemQuantity,
      removeItem,
      emptyCart,
      syncItemsWithProducts,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
