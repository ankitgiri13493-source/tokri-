import { requireRole, renderAuthNav } from "./auth.js";
import { formatPrice, timeAgo, escapeHtml, updateCartBadge } from "./utils.js";
import { orderService } from "./services/orderService.js";

renderAuthNav();
updateCartBadge();

const profile = await requireRole("customer");
const list = document.getElementById("ordersList");

async function loadOrders() {
  try {
    const orders = await orderService.getBuyerOrders(profile.uid);

    if (orders.length === 0) {
      list.innerHTML = `<div class="empty"><div class="display">No orders yet</div><p>Once you place an order it'll show up here with live status.</p><a class="btn btn-primary" style="margin-top:16px; display:inline-flex;" href="index.html">Start shopping</a></div>`;
    } else {
      list.innerHTML = orders.map(o => {
        const itemsText = o.items.map(i => `${i.qty} × ${escapeHtml(i.name)}`).join(", ");
        return `
          <div class="order-card">
            <div class="order-head">
              <div>
                <strong>${escapeHtml(o.storeName)}</strong>
                <div class="meta" style="color:var(--muted); font-size:12.5px;">${timeAgo(o.createdAt)}</div>
              </div>
              <span class="badge badge-${o.status}">${o.status.replaceAll("_", " ")}</span>
            </div>
            <div class="order-items">${itemsText}</div>
            <div style="font-weight:700;">${formatPrice(o.totalAmount)}</div>
          </div>`;
      }).join("");
    }
  } catch (err) {
    list.innerHTML = `<p class="empty">Failed to load orders: ${escapeHtml(err.message)}</p>`;
  }
}

loadOrders();
