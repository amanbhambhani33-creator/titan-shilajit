import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CartItem, Product, ProductPack } from '../types';
import { trackAddToCart } from '../utils/metaPixel';

export interface CustomerDetailsDraft {
  name: string;
  phone: string;
  email: string;
}

export interface CouponDraft {
  code: string;
  discountAmount: number;
}

/**
 * Normalizes Indian mobile numbers strictly to at most 10 numeric digits.
 * Handles pasted +91 / 91 / 0 prefixes cleanly without truncating user digits prematurely.
 */
export function sanitizeIndianMobile(raw: string): string {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length > 10 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, quantity?: number, selectedPack?: ProductPack, mode?: 'set' | 'add') => void;
  getItemQuantity: (productId: string, packId?: string) => number;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  hasNewYearSaleItems: boolean;
  customerDraft: CustomerDetailsDraft;
  updateCustomerDraft: (updates: Partial<CustomerDetailsDraft>) => void;
  couponDraft: CouponDraft | null;
  updateCouponDraft: (draft: CouponDraft | null) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function readInitialCustomerDraft(): CustomerDetailsDraft {
  try {
    const name =
      localStorage.getItem('titan_checkout_name') ||
      localStorage.getItem('titan_cart_name') ||
      '';
    const rawPhone =
      localStorage.getItem('titan_checkout_phone') ||
      localStorage.getItem('titan_cart_phone') ||
      '';
    const email =
      localStorage.getItem('titan_checkout_email') ||
      localStorage.getItem('titan_cart_email') ||
      '';
    return {
      name,
      phone: sanitizeIndianMobile(rawPhone),
      email,
    };
  } catch {
    return { name: '', phone: '', email: '' };
  }
}

function readInitialCouponDraft(): CouponDraft | null {
  try {
    const savedCart = localStorage.getItem('titan_cart');
    if (savedCart) {
      const parsed: CartItem[] = JSON.parse(savedCart);
      const hasSale = Array.isArray(parsed) && parsed.some((item) =>
        Boolean(item?.isNewYearSale || item?.selectedPack?.isNewYearSale || String(item?.id || '').endsWith('-nys'))
      );
      if (hasSale) {
        localStorage.removeItem('titan_applied_coupon_code');
        localStorage.removeItem('titan_applied_coupon_amount');
        return null;
      }
    }
    const code = (localStorage.getItem('titan_applied_coupon_code') || '').trim().toUpperCase();
    if (!code) return null;
    const rawAmount = Number(localStorage.getItem('titan_applied_coupon_amount') || '0');
    return {
      code,
      discountAmount: Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0,
    };
  } catch {
    return null;
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('titan_cart');
      if (!saved) return [];
      const parsed: CartItem[] = JSON.parse(saved);
      return parsed.map((item) => ({
        ...item,
        id: item.id || (item.selectedPack ? `${item.product.id}-${item.selectedPack.id}` : item.product.id),
        isNewYearSale: Boolean(
          item.isNewYearSale ||
          item.selectedPack?.isNewYearSale ||
          String(item.id || '').endsWith('-nys')
        ),
      }));
    } catch {
      return [];
    }
  });

  const [isOpen, setIsOpen] = useState(false);
  const [customerDraft, setCustomerDraft] = useState<CustomerDetailsDraft>(readInitialCustomerDraft);
  const [couponDraft, setCouponDraft] = useState<CouponDraft | null>(readInitialCouponDraft);

  useEffect(() => {
    try {
      localStorage.setItem('titan_cart', JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const updateCustomerDraft = useCallback((updates: Partial<CustomerDetailsDraft>) => {
    setCustomerDraft((prev) => {
      const next: CustomerDetailsDraft = {
        name: updates.name !== undefined ? updates.name : prev.name,
        phone: updates.phone !== undefined ? sanitizeIndianMobile(updates.phone) : prev.phone,
        email: updates.email !== undefined ? updates.email : prev.email,
      };
      try {
        localStorage.setItem('titan_cart_name', next.name);
        localStorage.setItem('titan_checkout_name', next.name);
        localStorage.setItem('titan_cart_phone', next.phone);
        localStorage.setItem('titan_checkout_phone', next.phone);
        localStorage.setItem('titan_cart_email', next.email);
        localStorage.setItem('titan_checkout_email', next.email);
      } catch {
        // ignore storage quota failures
      }
      return next;
    });
  }, []);

  const updateCouponDraft = useCallback((draft: CouponDraft | null) => {
    setCouponDraft(draft);
    try {
      if (draft && draft.code) {
        localStorage.setItem('titan_applied_coupon_code', draft.code.trim().toUpperCase());
        localStorage.setItem('titan_applied_coupon_amount', String(draft.discountAmount || 0));
      } else {
        localStorage.removeItem('titan_applied_coupon_code');
        localStorage.removeItem('titan_applied_coupon_amount');
      }
    } catch {
      // ignore
    }
  }, []);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);

  const getItemQuantity = (productId: string, packId?: string): number => {
    const itemKey = packId ? `${productId}-${packId}` : productId;
    const found = items.find((item) => (item.id || item.product.id) === itemKey);
    return found ? found.quantity : 0;
  };

  const addToCart = (
    product: Product,
    quantity: number = 1,
    selectedPack?: ProductPack,
    mode: 'set' | 'add' = 'set'
  ) => {
    const isSalePack = Boolean(selectedPack?.isNewYearSale);
    const baseKey = selectedPack ? `${product.id}-${selectedPack.id}` : product.id;
    const itemKey = isSalePack ? `${baseKey}-nys` : baseKey;

    if (isSalePack) {
      updateCouponDraft(null);
    }

    setItems((prev) => {
      const existingIndex = prev.findIndex((item) => (item.id || item.product.id) === itemKey);
      if (existingIndex > -1) {
        return prev.map((item, idx) =>
          idx === existingIndex
            ? {
                ...item,
                product,
                quantity: mode === 'set' ? quantity : item.quantity + quantity,
                selectedPack: selectedPack || item.selectedPack,
                selectedSize: selectedPack ? selectedPack.quantityText : product.size,
                isNewYearSale: isSalePack || item.isNewYearSale,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          id: itemKey,
          product,
          quantity,
          selectedPack,
          selectedSize: selectedPack ? selectedPack.quantityText : product.size,
          isNewYearSale: isSalePack,
        },
      ];
    });

    const price = selectedPack ? selectedPack.price : product.price;
    trackAddToCart({
      id: itemKey,
      name: product.name,
      price,
      quantity,
      packName: selectedPack ? selectedPack.name : undefined,
    });

    setIsOpen(true);
  };

  const removeFromCart = (itemId: string) => {
    setItems((prev) => prev.filter((item) => (item.id || item.product.id) !== itemId));
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        (item.id || item.product.id) === itemId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = items.reduce((acc, item) => {
    const price = item.selectedPack ? item.selectedPack.price : item.product.price;
    return acc + price * item.quantity;
  }, 0);
  const hasNewYearSaleItems = items.some((item) =>
    Boolean(item.isNewYearSale || item.selectedPack?.isNewYearSale)
  );

  useEffect(() => {
    if (hasNewYearSaleItems && couponDraft) {
      updateCouponDraft(null);
    }
  }, [hasNewYearSaleItems, couponDraft, updateCouponDraft]);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        addToCart,
        getItemQuantity,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        hasNewYearSaleItems,
        customerDraft,
        updateCustomerDraft,
        couponDraft,
        updateCouponDraft,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
