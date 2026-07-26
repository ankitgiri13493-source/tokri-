import { CATEGORIES } from "./firebase-config.js";
import { renderAuthNav } from "./auth.js";
import { addToCart, getCart, setQty, formatPrice, toast, updateCartBadge, escapeHtml } from "./utils.js";
import { itemService } from "./services/itemService.js";
import { appStore } from "./store/appStore.js";

renderAuthNav();
updateCartBadge();

const grid = document.getElementById("grid");
const chipRow = document.getElementById("chipRow");
const searchInput = document.getElementById("searchInput");
const searchForm = document.getElementById("searchForm");

let allItems = [];
let activeCategory = "All";
let activeSearch = "";

async function loadItems() {
  grid.innerHTML = `<p class="empty">Loading items…</p>`;
  try {
    allItems = await itemService.getItems();
    appStore.setItems(allItems);
  } catch (err) {
    grid.innerHTML = `<p class="empty">Couldn't load items. Check your Firebase config and Firestore security rules.<br><small>${escapeHtml(err.message)}</small></p>`;
  }
}

function buildChips() {
  const cats = ["All", ...CATEGORIES];
  chipRow.innerHTML = cats.map(c =>
    `<button class="chip${c === activeCategory ? " active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
  ).join("");
  chipRow.querySelectorAll(".chip").forEach(btn => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.cat;
      buildChips();
      render();
    });
  });
}

function render() {
  const term = activeSearch.trim().toLowerCase();
  const items = allItems.filter(it => {
    const matchesCat = activeCategory === "All" || it.category === activeCategory;
    const matchesTerm = !term || (it.name || "").toLowerCase().includes(term) || (it.storeName || "").toLowerCase().includes(term);
    return matchesCat && matchesTerm && (it.stock ?? 0) > 0;
  });

  if (items.length === 0) {
    grid.innerHTML = `<div class="empty"><div class="display">No items found</div><p>Try a different search or category — or check back once a shopkeeper nearby adds stock.</p></div>`;
    return;
  }

  const cart = getCart();
  const user = appStore.getUser();
  const isShopkeeper = user?.role === "shopkeeper";

  grid.innerHTML = items.map(it => {
    const inCart = cart.find(c => c.itemId === it.itemId);
    const qty = inCart ? inCart.qty : 0;
    
    const actionHtml = isShopkeeper 
      ? `<span class="badge badge-shopkeeper" style="font-size:12.5px; padding:6px 12px; background:var(--mist); color:var(--muted); border-radius:var(--radius-s); font-weight:600;">Shopkeeper view</span>`
      : qty > 0 ? `
        <div class="stepper">
          <button type="button" data-action="dec" data-id="${it.itemId}">−</button>
          <span>${qty}</span>
          <button type="button" data-action="inc" data-id="${it.itemId}">+</button>
        </div>
      ` : `<button class="btn btn-primary btn-sm" data-action="add" data-id="${it.itemId}" type="button">Add to cart</button>`;

    return `
      <div class="card">
        <div class="price-tag">${formatPrice(it.price)}</div>
        <div class="card-media">
          ${it.imageUrl
            ? `<img src="${escapeHtml(it.imageUrl)}" alt="${escapeHtml(it.name)}" loading="lazy">`
            : `<div class="placeholder">No photo yet</div>`}
        </div>
        <div class="card-body">
          <h3>${escapeHtml(it.name)}</h3>
          <div class="store-tag">${escapeHtml(it.storeName || "")} · ${escapeHtml(it.category || "")}</div>
          <div class="card-foot">
            ${actionHtml}
          </div>
        </div>
      </div>`;
  }).join("");

  grid.querySelectorAll("[data-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const itemId = btn.dataset.id;
      const item = items.find(i => i.itemId === itemId);
      const action = btn.dataset.action;
      const cartNow = getCart();
      const line = cartNow.find(c => c.itemId === itemId);

      if (action === "add") {
        addToCart({
          itemId: item.itemId, name: item.name, price: item.price,
          imageUrl: item.imageUrl || "", storeId: item.storeId,
          storeName: item.storeName, maxStock: item.stock
        }, 1);
        toast(`Added ${item.name} to cart`);
      } else if (action === "inc") {
        setQty(itemId, Math.min((line?.qty || 0) + 1, item.stock ?? 99));
      } else if (action === "dec") {
        setQty(itemId, (line?.qty || 0) - 1);
      }
    });
  });
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  activeSearch = searchInput.value;
  render();
});
searchInput.addEventListener("input", () => {
  activeSearch = searchInput.value;
  render();
});

appStore.subscribe(() => {
  render();
});

buildChips();
loadItems();
