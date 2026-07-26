// ---------------------------------------------------------------------------
// 1. Go to https://console.firebase.google.com -> your project -> gear icon
//    -> Project settings -> scroll to "Your apps" -> Web app -> copy the
//    firebaseConfig object Firebase gives you and paste its VALUES below.
// 2. Make sure you've enabled, in the Firebase console:
//      Build -> Authentication -> Sign-in method -> Email/Password (Enable)
//      Build -> Firestore Database -> Create database (start in production mode)
//      Build -> Storage -> Get started
// 3. Deploy firestore.rules and storage.rules (see README.md) before you
//    open the site to real users, otherwise Firestore will reject every
//    read/write.
// ---------------------------------------------------------------------------

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyA7LcSiOb0iNYDK364MfQVYp475so3xJHM",
  authDomain: "tokri-local.firebaseapp.com",
  projectId: "tokri-local",
  storageBucket: "tokri-local.firebasestorage.app",
  messagingSenderId: "104598821479",
  appId: "1:104598821479:web:12c12349725c22a2ab12c2"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Item categories used across the add-item form and the home page filters.
// Edit this list to match what your shopkeepers actually sell.
export const CATEGORIES = [
  "Grocery", "Fruits & Vegetables", "Dairy & Bakery", "Snacks",
  "Beverages", "Personal Care", "Household", "Stationery", "Other"
];

export const ORDER_STATUSES = ["placed", "accepted", "packed", "out_for_delivery", "delivered", "cancelled"];

export const CLOUDINARY_CONFIG = {
  cloudName: "cjvwpw51",
  uploadPreset: "fhiltmnn"
};

