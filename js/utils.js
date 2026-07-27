// Small shared helpers used across every page.
// Delegated to appStore for centralized state management.

import { appStore } from "./store/appStore.js";

export function getCart() {
  return appStore.state.cart;
}

export function addToCart(item, qty = 1) {
  try {
    appStore.addToCart(item, qty);
  } catch (err) {
    toast(err.message);
  }
}

export function setQty(itemId, qty) {
  appStore.setQty(itemId, qty);
  return appStore.state.cart;
}

export function removeFromCart(itemId) {
  appStore.removeFromCart(itemId);
  return appStore.state.cart;
}

export function clearCart() {
  appStore.clearCart();
}

export function cartCount() {
  return appStore.state.cart.reduce((sum, c) => sum + c.qty, 0);
}

export function updateCartBadge() {
  const update = () => {
    document.querySelectorAll("[data-cart-count]").forEach(el => {
      const n = cartCount();
      el.textContent = n;
      el.style.display = n > 0 ? "flex" : "none";
    });
  };
  update();
  appStore.subscribe(update);
}

export function formatPrice(n) {
  return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

export function toast(message) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), 2200);
}

export function timeAgo(date) {
  const d = date?.toDate ? date.toDate() : new Date(date);
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 60) return "just now";
  if (secs < 3600) return Math.floor(secs / 60) + "m ago";
  if (secs < 86400) return Math.floor(secs / 3600) + "h ago";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function escapeHtml(str = "") {
  return str.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function protectSourceCode() {
  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return;
  }

  document.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  }, false);

  document.addEventListener("keydown", (e) => {
    if (e.key === "F12") {
      e.preventDefault();
    }
    if (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J" || e.key === "C" || e.key === "i" || e.key === "j" || e.key === "c")) {
      e.preventDefault();
    }
    if (e.ctrlKey && (e.key === "U" || e.key === "u")) {
      e.preventDefault();
    }
  }, false);

  // Debugger loop to hinder open console inspection
  setInterval(() => {
    try {
      (function() {
        (function a() {
          debugger;
          a();
        }());
      }());
    } catch (err) {}
  }, 1000);
}

try {
  protectSourceCode();
} catch (err) {}
