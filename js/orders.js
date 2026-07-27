import { requireRole, renderAuthNav } from "./auth.js";
import { formatPrice, timeAgo, escapeHtml, updateCartBadge } from "./utils.js";
import { orderService } from "./services/orderService.js";

renderAuthNav();
updateCartBadge();

const profile = await requireRole("customer");
const list = document.getElementById("ordersList");

const STATUS_META = {
  placed: { label: "Order Placed", class: "badge-placed", icon: "📦" },
  accepted: { label: "Accepted", class: "badge-accepted", icon: "🤝" },
  packed: { label: "Packed & Ready", class: "badge-packed", icon: "🛍️" },
  out_for_delivery: { label: "Out for Delivery", class: "badge-out_for_delivery", icon: "🛵" },
  delivered: { label: "Delivered", class: "badge-delivered", icon: "✅" },
  cancelled: { label: "Cancelled", class: "badge-cancelled", icon: "❌" }
};

async function loadOrders() {
  try {
    const orders = await orderService.getBuyerOrders(profile.uid);

    if (orders.length === 0) {
      list.innerHTML = `<div class="empty"><div class="display">No orders yet</div><p>Once you place an order it'll show up here with live status.</p><a class="btn btn-primary" style="margin-top:16px; display:inline-flex;" href="index.html">Start shopping</a></div>`;
    } else {
      list.innerHTML = orders.map(o => {
        const meta = STATUS_META[o.status] || { label: o.status.replaceAll("_", " "), class: "badge-placed", icon: "•" };

        const itemsHtml = o.items.map(i => {
          const imgHtml = i.imageUrl 
            ? `<img class="order-item-thumb" src="${escapeHtml(i.imageUrl)}" alt="${escapeHtml(i.name)}">` 
            : `<div class="order-item-thumb-placeholder"></div>`;
          return `
            <div class="order-item-row">
              ${imgHtml}
              <div class="order-item-info">
                <span class="order-item-name">${escapeHtml(i.name)}</span>
                <span class="order-item-qty">Qty: ${i.qty} · ${formatPrice(i.price)}</span>
              </div>
              <div class="order-item-price">${formatPrice(i.price * i.qty)}</div>
            </div>`;
        }).join("");

        return `
          <div class="order-card">
            <div class="order-head">
              <div>
                <strong style="font-size: 17px; color: var(--ink);">${escapeHtml(o.storeName)}</strong>
                <div class="meta" style="color:var(--muted); font-size:12.5px; margin-top:2px;">${timeAgo(o.createdAt)}</div>
              </div>
              <span class="badge ${meta.class}">${meta.icon} ${meta.label}</span>
            </div>
            <div class="order-items-list">${itemsHtml}</div>
            <div class="order-foot">
              <span style="color:var(--muted); font-size:13.5px;">Total Amount</span>
              <div class="order-total-price">${formatPrice(o.totalAmount)}</div>
            </div>
          </div>`;
      }).join("");
    }
  } catch (err) {
    console.error("Orders load error:", err);
    list.innerHTML = `<p class="empty">Failed to load orders. Please try again later.</p>`;
  }
}

loadOrders();
