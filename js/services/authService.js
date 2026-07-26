import { auth, db } from "../firebase-config.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import {
  doc, setDoc, getDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

export const authService = {
  async signUpCustomer({ name, email, phone, password }) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, "users", cred.user.uid), {
      role: "customer", name, email, phone, createdAt: Date.now()
    });
    return cred.user;
  },

  async signUpShopkeeper({ ownerName, storeName, category, address, phone, email, password }) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    await setDoc(doc(db, "users", uid), {
      role: "shopkeeper", name: ownerName, email, phone, createdAt: Date.now()
    });
    await setDoc(doc(db, "stores", uid), {
      ownerId: uid, name: storeName, category, address, phone, createdAt: Date.now()
    });
    return cred.user;
  },

  async logIn(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  },

  async logOut() {
    sessionStorage.removeItem("tokri_profile");
    return signOut(auth);
  },

  async getProfile(user) {
    if (!user) return null;
    const cached = sessionStorage.getItem("tokri_profile");
    if (cached) {
      const p = JSON.parse(cached);
      if (p.uid === user.uid) return p;
    }
    const snap = await getDoc(doc(db, "users", user.uid));
    if (!snap.exists()) return null;
    const profile = { uid: user.uid, ...snap.data() };
    sessionStorage.setItem("tokri_profile", JSON.stringify(profile));
    return profile;
  },

  onAuthChanged(callback) {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        callback(null);
      } else {
        const profile = await this.getProfile(user);
        callback(profile);
      }
    });
  }
};
