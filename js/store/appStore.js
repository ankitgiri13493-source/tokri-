const CART_KEY = "tokri_cart";

class AppStore {
  constructor() {
    this.state = {
      user: null,
      cart: this.loadCartFromStorage(),
      items: []
    };
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch (err) {
        console.error("Store listener error:", err);
      }
    }
  }

  setUser(profile) {
    this.state.user = profile;
    this.notify();
  }

  getUser() {
    return this.state.user;
  }

  loadCartFromStorage() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  saveCartToStorage() {
    localStorage.setItem(CART_KEY, JSON.stringify(this.state.cart));
  }

  addToCart(item, qty = 1) {
    if (this.state.user?.role === "shopkeeper") {
      throw new Error("Shopkeepers cannot shop or add items to cart.");
    }
    
    const existing = this.state.cart.find(c => c.itemId === item.itemId);
    if (existing) {
      existing.qty = Math.min(existing.qty + qty, item.maxStock ?? 99);
    } else {
      this.state.cart.push({ ...item, qty });
    }
    this.saveCartToStorage();
    this.notify();
  }

  setQty(itemId, qty) {
    if (qty <= 0) {
      this.state.cart = this.state.cart.filter(c => c.itemId !== itemId);
    } else {
      const line = this.state.cart.find(c => c.itemId === itemId);
      if (line) line.qty = qty;
    }
    this.saveCartToStorage();
    this.notify();
  }

  removeFromCart(itemId) {
    this.state.cart = this.state.cart.filter(c => c.itemId !== itemId);
    this.saveCartToStorage();
    this.notify();
  }

  clearCart() {
    this.state.cart = [];
    this.saveCartToStorage();
    this.notify();
  }

  setItems(items) {
    this.state.items = items;
    this.notify();
  }
}

export const appStore = new AppStore();
