import { CATEGORIES } from "./firebase-config.js";
import { requireRole, renderAuthNav } from "./auth.js";
import { toast, formatPrice, timeAgo, escapeHtml, updateCartBadge } from "./utils.js";
import { itemService } from "./services/itemService.js";
import { orderService } from "./services/orderService.js";

renderAuthNav();
updateCartBadge();

const profile = await requireRole("shopkeeper");
const uid = profile.uid;

// ---- store header -----------------------------------------------------
const store = await itemService.getStore(uid);
document.getElementById("storeName").textContent = store.name;
document.getElementById("storeCategory").textContent = store.category + " · " + store.address;

// ---- tabs ---------------------------------------------------------------
document.querySelectorAll(".dash-tabs button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".dash-tabs button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-items").style.display = btn.dataset.tab === "items" ? "" : "none";
    document.getElementById("tab-orders").style.display = btn.dataset.tab === "orders" ? "" : "none";
  });
});

// ---- item form setup ------------------------------------------------
const categorySelect = document.getElementById("category");
categorySelect.innerHTML = CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

const itemForm = document.getElementById("itemForm");
const toggleFormBtn = document.getElementById("toggleFormBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const itemError = document.getElementById("itemError");
const saveItemBtn = document.getElementById("saveItemBtn");

toggleFormBtn.addEventListener("click", () => {
  const show = itemForm.style.display === "none";
  itemForm.style.display = show ? "block" : "none";
  toggleFormBtn.textContent = show ? "Hide form" : "+ Add item";
});

function resetForm() {
  itemForm.reset();
  document.getElementById("itemId").value = "";
  cancelEditBtn.style.display = "none";
  saveItemBtn.textContent = "Save item";
  itemError.style.display = "none";
}
cancelEditBtn.addEventListener("click", resetForm);

itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  itemError.style.display = "none";
  saveItemBtn.disabled = true;
  saveItemBtn.textContent = "Saving…";

  const itemId = document.getElementById("itemId").value;
  const name = document.getElementById("name").value.trim();
  const price = parseFloat(document.getElementById("price").value);
  const stock = parseInt(document.getElementById("stock").value, 10);
  const category = categorySelect.value;
  const description = document.getElementById("description").value.trim();
  const file = document.getElementById("imageFile").files[0];

  try {
    await itemService.saveItem({
      itemId,
      storeId: uid,
      storeName: store.name,
      name,
      price,
      stock,
      category,
      description,
      file
    });

    toast(itemId ? "Item updated" : "Item added");
    resetForm();
    itemForm.style.display = "none";
    toggleFormBtn.textContent = "+ Add item";
    loadItems();
  } catch (err) {
    itemError.textContent = err.message || "Couldn't save this item. Please try again.";
    itemError.style.display = "block";
  } finally {
    saveItemBtn.disabled = false;
    saveItemBtn.textContent = "Save item";
  }
});

// ---- items list ------------------------------------------------------
async function loadItems() {
  const list = document.getElementById("itemsList");
  try {
    const items = await itemService.getItemsByStore(uid);

    if (items.length === 0) {
      list.innerHTML = `<div class="empty"><div class="display">No items yet</div><p>Add your first item above — buyers will see it on the marketplace right away.</p></div>`;
      return;
    }

    list.innerHTML = items.map(it => {
      return `
        <div class="item-row">
          ${it.imageUrl ? `<img class="thumb" src="${escapeHtml(it.imageUrl)}" alt="">` : `<div class="thumb"></div>`}
          <div>
            <div class="name">${escapeHtml(it.name)}</div>
            <div class="meta">${escapeHtml(it.category)} · ${it.stock > 0 ? it.stock + " in stock" : "Out of stock"}</div>
          </div>
          <div style="font-weight:700;">${formatPrice(it.price)}</div>
          <button class="btn btn-ghost btn-sm" data-edit="${it.itemId}" type="button">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${it.itemId}" type="button">Delete</button>
        </div>`;
    }).join("");

    list.querySelectorAll("[data-edit]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const it = items.find(i => i.itemId === btn.dataset.edit);
        document.getElementById("itemId").value = btn.dataset.edit;
        document.getElementById("name").value = it.name;
        document.getElementById("category").value = it.category;
        document.getElementById("price").value = it.price;
        document.getElementById("stock").value = it.stock;
        document.getElementById("description").value = it.description || "";
        itemForm.style.display = "block";
        toggleFormBtn.textContent = "Hide form";
        cancelEditBtn.style.display = "inline-flex";
        saveItemBtn.textContent = "Update item";
        itemForm.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    list.querySelectorAll("[data-delete]").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("Remove this item from your store?")) return;
        await itemService.deleteItem(btn.dataset.delete);
        toast("Item removed");
        loadItems();
      });
    });
  } catch (err) {
    console.error("Items load error:", err);
    list.innerHTML = `<p class="empty">Failed to load items. Please try again later.</p>`;
  }
}

// ---- orders ------------------------------------------------------------
const NEXT_STATUS = {
  placed: "accepted",
  accepted: "packed",
  packed: "out_for_delivery",
  out_for_delivery: "delivered"
};
const NEXT_LABEL = {
  placed: "Accept order",
  accepted: "Mark packed",
  packed: "Mark out for delivery",
  out_for_delivery: "Mark delivered"
};

async function loadOrders() {
  const STATUS_META = {
    placed: { label: "Placed", class: "badge-placed", icon: "📦" },
    accepted: { label: "Accepted", class: "badge-accepted", icon: "🤝" },
    packed: { label: "Packed & Ready", class: "badge-packed", icon: "🛍️" },
    out_for_delivery: { label: "Out for Delivery", class: "badge-out_for_delivery", icon: "🛵" },
    delivered: { label: "Delivered", class: "badge-delivered", icon: "✅" },
    cancelled: { label: "Cancelled", class: "badge-cancelled", icon: "❌" }
  };

  const list = document.getElementById("ordersList");
  try {
    const orders = await orderService.getStoreOrders(uid);

    document.getElementById("pendingCount").textContent =
      orders.filter(d => !["delivered", "cancelled"].includes(d.status)).length || "";

    if (orders.length === 0) {
      list.innerHTML = `<div class="empty"><div class="display">No orders yet</div><p>Orders placed against your store will show up here.</p></div>`;
      return;
    }

    list.innerHTML = orders.map(o => {
      const meta = STATUS_META[o.status] || { label: o.status.replaceAll("_", " "), class: "badge-placed", icon: "•" };
      const next = NEXT_STATUS[o.status];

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
              <strong style="font-size: 16px; color: var(--ink);">${escapeHtml(o.buyerName || "Customer")}</strong> · ${escapeHtml(o.buyerPhone || "")}
              <div class="meta" style="color:var(--muted); font-size:12.5px; margin-top:2px;">${timeAgo(o.createdAt)} · ${escapeHtml(o.deliveryAddress || "")}</div>
            </div>
            <span class="badge ${meta.class}">${meta.icon} ${meta.label}</span>
          </div>
          <div class="order-items-list">${itemsHtml}</div>
          <div class="order-foot" style="margin-bottom: 16px;">
            <span style="color:var(--muted); font-size:13.5px;">Total Earnings</span>
            <div class="order-total-price">${formatPrice(o.totalAmount)}</div>
          </div>
          <div class="order-actions">
            ${next ? `<button class="btn btn-dark btn-sm" data-next="${o.orderId}" data-status="${next}" type="button">${NEXT_LABEL[o.status]}</button>` : ""}
            ${!["delivered", "cancelled"].includes(o.status) ? `<button class="btn btn-danger btn-sm" data-cancel="${o.orderId}" type="button">Cancel order</button>` : ""}
          </div>
        </div>`;
    }).join("");

    list.querySelectorAll("[data-next]").forEach(btn => {
      btn.addEventListener("click", async () => {
        await orderService.updateOrderStatus(btn.dataset.next, btn.dataset.status);
        loadOrders();
      });
    });
    list.querySelectorAll("[data-cancel]").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("Cancel this order?")) return;
        await orderService.updateOrderStatus(btn.dataset.cancel, "cancelled");
        loadOrders();
      });
    });
  } catch (err) {
    console.error("Orders load error:", err);
    list.innerHTML = `<p class="empty">Failed to load orders. Please try again later.</p>`;
  }
}

loadItems();
loadOrders();
