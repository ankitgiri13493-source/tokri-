import { authService } from "./services/authService.js";
import { CATEGORIES } from "./firebase-config.js";
import { escapeHtml } from "./utils.js";

let mode = "login";     // "login" | "signup"
let role = "customer";  // "customer" | "shopkeeper"

const roleToggle = document.getElementById("roleToggle");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const signupFields = document.getElementById("signupFields");
const authForm = document.getElementById("authForm");
const authError = document.getElementById("authError");
const submitBtn = document.getElementById("submitBtn");
const modeSwitch = document.getElementById("modeSwitch");

// Redirect logged-in users
authService.onAuthChanged(profile => {
  if (profile) {
    window.location.href = profile.role === "shopkeeper" ? "shop-dashboard.html" : "index.html";
  }
});

function categoryOptions() {
  return CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
}

function renderSignupFields() {
  if (mode !== "signup") { signupFields.innerHTML = ""; return; }
  if (role === "customer") {
    signupFields.innerHTML = `
      <div class="field">
        <label for="name">Full name</label>
        <input type="text" id="name" required>
      </div>
      <div class="field">
        <label for="phone">Phone number</label>
        <input type="tel" id="phone" required>
      </div>`;
  } else {
    signupFields.innerHTML = `
      <div class="field">
        <label for="name">Your name</label>
        <input type="text" id="name" required>
      </div>
      <div class="field">
        <label for="storeName">Store name</label>
        <input type="text" id="storeName" required placeholder="e.g. Sharma General Store">
      </div>
      <div class="form-row">
        <div class="field">
          <label for="category">Category</label>
          <select id="category">${categoryOptions()}</select>
        </div>
        <div class="field">
          <label for="phone">Phone number</label>
          <input type="tel" id="phone" required>
        </div>
      </div>
      <div class="field">
        <label for="address">Store address</label>
        <input type="text" id="address" required placeholder="Shop no., street, area">
      </div>`;
  }
}

function renderMode() {
  authTitle.textContent = mode === "login" ? "Welcome back" : "Create your account";
  authSubtitle.textContent = mode === "login"
    ? "Log in to order from local shops."
    : role === "customer" ? "Sign up to start ordering." : "List your shop and start selling on Tokri.";
  submitBtn.textContent = mode === "login" ? "Log in" : "Create account";
  modeSwitch.textContent = mode === "login" ? "New to Tokri? Create an account" : "Already have an account? Log in";
  authError.style.display = "none";
  renderSignupFields();
}

roleToggle.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-role]");
  if (!btn) return;
  role = btn.dataset.role;
  roleToggle.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
  renderMode();
});

modeSwitch.addEventListener("click", (e) => {
  e.preventDefault();
  mode = mode === "login" ? "signup" : "login";
  renderMode();
});

function friendlyError(err) {
  const code = err?.code || "";
  if (code.includes("email-already-in-use")) return "That email already has an account — try logging in instead.";
  if (code.includes("user-not-found")) return "This email is not registered. Please create an account below.";
  if (code.includes("wrong-password")) return "Incorrect password. Please try again.";
  if (code.includes("invalid-credential")) return "Incorrect password, or this email is not registered yet.";
  if (code.includes("weak-password")) return "Password should be at least 6 characters.";
  if (code.includes("invalid-email")) return "That email address doesn't look right.";
  if (code.includes("api-key") || code.includes("invalid-api-key")) return "Firebase isn't configured yet — check js/firebase-config.js.";
  return err?.message || "Something went wrong. Please try again.";
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.style.display = "none";
  submitBtn.disabled = true;
  submitBtn.textContent = "Please wait…";

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    if (mode === "login") {
      await authService.logIn(email, password);
    } else if (role === "customer") {
      await authService.signUpCustomer({
        name: document.getElementById("name").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        email, password
      });
    } else {
      await authService.signUpShopkeeper({
        ownerName: document.getElementById("name").value.trim(),
        storeName: document.getElementById("storeName").value.trim(),
        category: document.getElementById("category").value,
        address: document.getElementById("address").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        email, password
      });
    }
    // Redirect will be triggered by auth.js global auth state routing guard
  } catch (err) {
    authError.textContent = friendlyError(err);
    authError.style.display = "block";
    submitBtn.disabled = false;
    submitBtn.textContent = mode === "login" ? "Log in" : "Create account";
  }
});

renderMode();
