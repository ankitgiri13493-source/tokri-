import { db, CLOUDINARY_CONFIG } from "../firebase-config.js";
import {
  collection, addDoc, updateDoc, deleteDoc, doc, getDoc, getDocs,
  query, where, orderBy
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

async function uploadToCloudinary(file) {
  const { cloudName, uploadPreset } = CLOUDINARY_CONFIG;
  if (cloudName === "PASTE_YOUR_CLOUDINARY_CLOUD_NAME" || !cloudName) {
    throw new Error("Cloudinary is not configured. Please set cloudName and uploadPreset in js/firebase-config.js.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const errData = await response.json();
    throw new Error(errData.error?.message || "Failed to upload image to Cloudinary.");
  }

  const data = await response.json();
  return data.secure_url;
}

export const itemService = {
  async getItems() {
    const q = query(collection(db, "items"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ itemId: d.id, ...d.data() }));
  },

  async getItemsByStore(storeId) {
    const q = query(collection(db, "items"), where("storeId", "==", storeId), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ itemId: d.id, ...d.data() }));
  },

  async getStore(storeId) {
    const snap = await getDoc(doc(db, "stores", storeId));
    return snap.exists() ? snap.data() : null;
  },

  async saveItem({ itemId, storeId, storeName, name, price, stock, category, description, file }) {
    let imageUrl;
    if (file) {
      imageUrl = await uploadToCloudinary(file);
    }

    const payload = {
      storeId, storeName, name, price: parseFloat(price), stock: parseInt(stock, 10),
      category, description,
      ...(imageUrl ? { imageUrl } : {})
    };

    if (itemId) {
      await updateDoc(doc(db, "items", itemId), payload);
    } else {
      await addDoc(collection(db, "items"), { ...payload, imageUrl: imageUrl || "", createdAt: Date.now() });
    }
  },

  async deleteItem(itemId) {
    await deleteDoc(doc(db, "items", itemId));
  }
};
