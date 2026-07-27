import { authService } from "./services/authService.js";
import { appStore } from "./store/appStore.js";

// Immediately hide the page to prevent flashing unauthorized content
document.documentElement.style.visibility = "hidden";

// Safety fallback unhide
const unhideTimer = setTimeout(() => {
  document.documentElement.style.visibility = "";
}, 1500);

// Setup global auth listener and routing guard
authService.onAuthChanged((profile) => {
  appStore.setUser(profile);
  const redirected = enforceRouting(profile);
  if (!redirected) {
    clearTimeout(unhideTimer);
    document.documentElement.style.visibility = "";
  }
});

function enforceRouting(profile) {
  const path = window.location.pathname;
  const isDashboard = path.includes("shop-dashboard.html");
  const isCart = path.includes("cart.html");
  const isOrders = path.includes("orders.html");
  const isMarketplace = path.includes("index.html") || isCart || isOrders || path === "/" || path.endsWith("/");
  const isAuthPage = path.includes("auth.html");

  if (profile) {
    if (profile.role === "shopkeeper") {
      if (isCart || isOrders || isAuthPage) {
        window.location.href = "shop-dashboard.html";
        return true;
      }
    } else if (profile.role === "customer") {
      if (isDashboard || isAuthPage) {
        window.location.href = "index.html";
        return true;
      }
    }
  } else {
    if (isDashboard || isOrders) {
      window.location.href = "auth.html";
      return true;
    }
  }
  return false;
}

export function renderAuthNav(root = document) {
  const authSlot = root.querySelector("[data-auth-slot]");
  if (!authSlot) return;

  appStore.subscribe((state) => {
    const profile = state.user;
    if (!profile) {
      authSlot.innerHTML = `<a class="icon-btn" href="auth.html">Log in / Sign up</a>`;
      return;
    }

    if (profile.role === "shopkeeper") {
      authSlot.innerHTML = `
        <a class="icon-btn" href="shop-dashboard.html">My store</a>
        <button class="icon-btn" id="logoutBtn" type="button">Log out</button>`;
    } else {
      authSlot.innerHTML = `
        <a class="icon-btn" href="orders.html">My orders</a>
        <button class="icon-btn" id="logoutBtn" type="button">Log out</button>`;
    }

    root.querySelector("#logoutBtn")?.addEventListener("click", async () => {
      await authService.logOut();
      window.location.href = "index.html";
    });
  });
}

export function requireRole(role) {
  return new Promise((resolve) => {
    authService.onAuthChanged((profile) => {
      if (!profile || profile.role !== role) {
        if (profile?.role === "shopkeeper") {
          window.location.href = "shop-dashboard.html";
        } else {
          window.location.href = "index.html";
        }
        return;
      }
      resolve(profile);
    });
  });
}

export function currentProfile() {
  return new Promise((resolve) => {
    authService.onAuthChanged((profile) => {
      resolve(profile);
    });
  });
}
