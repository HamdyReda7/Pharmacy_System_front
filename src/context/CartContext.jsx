import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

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

  const addItem = useCallback((product, quantity = 1) => {
    if (!product || product.id === undefined || product.id === null) return;
    const qtyToAdd = toPositiveQuantity(quantity);
    if (qtyToAdd <= 0) return;

    const idKey = String(product.id);
    const unitPrice = toPositiveNumber(product.final_price ?? product.price, 0);

    setItems((prev) => {
      const existingIdx = prev.findIndex((item) => String(item.id) === idKey);
      if (existingIdx !== -1) {
        const next = [...prev];
        const existing = next[existingIdx];
        const nextQty = toPositiveQuantity(existing.quantity) + qtyToAdd;
        next[existingIdx] = {
          ...existing,
          quantity: nextQty,
          itemTotal: Number((toPositiveNumber(existing.price, unitPrice) * nextQty).toFixed(2)),
        };
        return next;
      }

      return [
        ...prev,
        {
          ...product,
          price: unitPrice,
          quantity: qtyToAdd,
          itemTotal: Number((unitPrice * qtyToAdd).toFixed(2)),
        },
      ];
    });
  }, []);

  const updateItemQuantity = useCallback((id, quantity) => {
    if (id === undefined || id === null) return;
    const idKey = String(id);
    const nextQty = Math.floor(Number(quantity));

    setItems((prev) => {
      if (!Number.isFinite(nextQty) || nextQty <= 0) {
        return prev.filter((item) => String(item.id) !== idKey);
      }
      return prev.map((item) => {
        if (String(item.id) !== idKey) return item;
        return {
          ...item,
          quantity: nextQty,
          itemTotal: Number((toPositiveNumber(item.price, 0) * nextQty).toFixed(2)),
        };
      });
    });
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

  const value = useMemo(
    () => ({
      items,
      isEmpty,
      totalItems,
      totalUniqueItems,
      cartTotal,
      addItem,
      updateItemQuantity,
      removeItem,
      emptyCart,
    }),
    [
      items,
      isEmpty,
      totalItems,
      totalUniqueItems,
      cartTotal,
      addItem,
      updateItemQuantity,
      removeItem,
      emptyCart,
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
