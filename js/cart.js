import { renderAuthNav } from "./auth.js";
import { getCart, setQty, removeFromCart, clearCart, formatPrice, toast, updateCartBadge, escapeHtml } from "./utils.js";
import { orderService } from "./services/orderService.js";
import { appStore } from "./store/appStore.js";

renderAuthNav();
updateCartBadge();

const cartContent = document.getElementById("cartContent");
const checkoutPanel = document.getElementById("checkoutPanel");

const PLACEHOLDER_IMG = "data:image/svg+xml;utf8," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="#E7ECE4"/></svg>');

function groupByStore(cart) {
  const groups = {};
  cart.forEach(line => {
    (groups[line.storeId] ||= { storeName: line.storeName, lines: [] }).lines.push(line);
  });
  return groups;
}

function render() {
  const cart = getCart();

  if (cart.length === 0) {
    cartContent.innerHTML = `<div class="empty"><div class="display">Your cart is empty</div><p>Browse the marketplace and add a few things.</p><a class="btn btn-primary" style="margin-top:16px; display:inline-flex;" href="index.html">Start shopping</a></div>`;
    checkoutPanel.style.display = "none";
    return;
  }

  const groups = groupByStore(cart);
  let total = 0;

  cartContent.innerHTML = Object.entries(groups).map(([storeId, group]) => {
    let storeTotal = 0;
    const lines = group.lines.map(line => {
      storeTotal += line.price * line.qty;
      return `
        <div class="cart-line">
          <img src="${escapeHtml(line.imageUrl || PLACEHOLDER_IMG)}" alt="">
          <div>
            <div style="font-weight:600;">${escapeHtml(line.name)}</div>
            <div class="meta" style="font-size:12.5px; color:var(--muted);">${formatPrice(line.price)} each</div>
          </div>
          <div class="stepper">
            <button type="button" data-dec="${line.itemId}">−</button>
            <span>${line.qty}</span>
            <button type="button" data-inc="${line.itemId}">+</button>
          </div>
          <div style="font-weight:700;">${formatPrice(line.price * line.qty)}</div>
          <button class="remove-btn" data-remove="${line.itemId}" aria-label="Remove ${escapeHtml(line.name)}" type="button">×</button>
        </div>`;
    }).join("");
    total += storeTotal;
    return `
      <div class="cart-group">
        <h3>${escapeHtml(group.storeName)}</h3>
        ${lines}
        <div class="summary-row"><span>Store subtotal</span><span>${formatPrice(storeTotal)}</span></div>
      </div>`;
  }).join("");

  document.getElementById("subtotal").textContent = formatPrice(total);
  document.getElementById("totalAmount").textContent = formatPrice(total);
  checkoutPanel.style.display = "block";

  cartContent.querySelectorAll("[data-inc]").forEach(b => b.addEventListener("click", () => {
    const line = getCart().find(c => c.itemId === b.dataset.inc);
    setQty(b.dataset.inc, Math.min((line?.qty || 0) + 1, line?.maxStock ?? 99));
  }));
  cartContent.querySelectorAll("[data-dec]").forEach(b => b.addEventListener("click", () => {
    const line = getCart().find(c => c.itemId === b.dataset.dec);
    setQty(b.dataset.dec, (line?.qty || 0) - 1);
  }));
  cartContent.querySelectorAll("[data-remove]").forEach(b => b.addEventListener("click", () => {
    removeFromCart(b.dataset.remove);
  }));
}

document.getElementById("placeOrderBtn").addEventListener("click", async () => {
  const btn = document.getElementById("placeOrderBtn");
  const errorEl = document.getElementById("checkoutError");
  errorEl.style.display = "none";

  const address = document.getElementById("address").value.trim();
  const phone = document.getElementById("phone").value.trim();
  if (!address || !phone) {
    errorEl.textContent = "Please add a delivery address and phone number.";
    errorEl.style.display = "block";
    return;
  }

  const profile = appStore.getUser();
  if (!profile) {
    toast("Please log in to place your order");
    window.location.href = "auth.html";
    return;
  }

  if (profile.role !== "customer") {
    toast("Only customers can place orders.");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Placing order…";

  try {
    const cart = getCart();
    await orderService.placeOrders({
      buyerId: profile.uid,
      buyerName: profile.name || "",
      buyerPhone: phone,
      deliveryAddress: address,
      cart
    });

    clearCart();
    toast("Order placed!");
    window.location.href = "orders.html";
  } catch (err) {
    errorEl.textContent = err.message || "Couldn't place your order. Please try again.";
    errorEl.style.display = "block";
    btn.disabled = false;
    btn.textContent = "Place order";
  }
});

appStore.subscribe(() => {
  render();
});

render();
