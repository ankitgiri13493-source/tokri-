# Tokri — local marketplace starter (HTML/CSS/JS + Firebase)

A working starting point for a Blinkit-style site: shopkeepers list items in
their own store, customers browse everything in one marketplace and order.
Plain HTML/CSS/JS — no build step, no framework, no npm required to run it.

## What's included

- **index.html** — marketplace home: search, category filters, add to cart
- **auth.html** — one login/signup page for both customers and shopkeepers
- **shop-dashboard.html** — shopkeeper view: add/edit/delete items with
  photo upload, view incoming orders, update order status
- **cart.html** — cart grouped by store, delivery details, place order
- **orders.html** — a customer's order history with live status
- **firestore.rules / storage.rules** — security rules (see step 4)

Data model (Firestore): `users`, `stores`, `items`, `orders` — each
collection and field is commented inline in `js/firebase-config.js` and the
page scripts in `js/`.

## 1. Create your Firebase project

Go to the [Firebase console](https://console.firebase.google.com), create a
project, then inside it click **Add app → Web** and register it (you don't
need Firebase Hosting yet at this step).

## 2. Turn on the services this app uses

In the Firebase console:

- **Build → Authentication → Sign-in method** → enable **Email/Password**
- **Build → Firestore Database → Create database** → start in production mode
- **Build → Storage → Get started** (used for item photos)

## 3. Connect the code to your project

Firebase gives you a `firebaseConfig` object when you register the web app
(you can also find it later under **Project settings → Your apps**). Open
`js/firebase-config.js` and paste your actual values in place of the
`PASTE_YOUR_...` placeholders.

## 4. Publish the security rules

Without this step, Firestore/Storage will reject every read and write.

- **Firestore Database → Rules** tab → replace the contents with everything
  in `firestore.rules` from this project → **Publish**
- **Storage → Rules** tab → replace the contents with `storage.rules` →
  **Publish**

(If you'd rather use the CLI: `npm i -g firebase-tools`, `firebase login`,
`firebase init` — select Firestore + Storage + Hosting and point it at this
folder — then `firebase deploy`.)

## 5. Run it locally

Opening `index.html` directly by double-clicking it won't work — browsers
block ES module imports over `file://`. Serve the folder instead:

```bash
# any of these work
npx serve .
python3 -m http.server 8000
# or the VS Code "Live Server" extension
```

Then visit the printed `localhost` URL.

## 6. First-time Firestore index prompts

The dashboard and order-history pages filter *and* sort (e.g. "this store's
orders, newest first"), which needs a composite index. The very first time
you open `shop-dashboard.html` or `orders.html`, check the browser console —
Firestore will log an error containing a link that auto-creates the exact
index needed. Click it once per query; after that it's instant.

## 7. Go live

Easiest path, since you're already on Firebase:

```bash
firebase init hosting   # point the public directory at this folder
firebase deploy
```

You'll get a free `your-project.web.app` URL with HTTPS.

## Known simplifications (this is a starting point, not a finished product)

- **Payments:** checkout currently just records the order as Cash on
  Delivery. To take real payments, the cleanest path is a Firebase Cloud
  Function that creates a Razorpay/Stripe order and a webhook that flips the
  order to "paid" — ask me if you want this wired in.
- **New shopkeepers go live instantly** — there's no admin approval step
  before a store's items appear on the marketplace. Easy to add later with
  an `isApproved` flag on the store doc.
- **Stock is decremented with a simple read-then-write**, not a Firestore
  transaction, so two buyers grabbing the very last unit at the exact same
  moment could both succeed. Fine for a first version; worth hardening with
  `runTransaction()` before real traffic.
- **No delivery-partner flow** — a shopkeeper marks their own orders
  "out for delivery" / "delivered" directly.

## Customizing

- Item categories: edit the `CATEGORIES` array in `js/firebase-config.js`.
- Colors/fonts/spacing: all design tokens are CSS variables at the top of
  `css/style.css` — change them once, the whole site updates.
- Currency is formatted as ₹ (Indian Rupees) in `js/utils.js`'s
  `formatPrice()` — change that one function for a different currency.
