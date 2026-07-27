import { db } from "../firebase-config.js";
import {
  collection, addDoc, updateDoc, doc, getDoc, getDocs,
  query, where, orderBy, runTransaction
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

export const orderService = {
  async placeOrders({ buyerId, buyerName, buyerPhone, deliveryAddress, cart }) {
    const groups = {};
    cart.forEach(line => {
      (groups[line.storeId] ||= { storeName: line.storeName, lines: [] }).lines.push(line);
    });

    for (const [storeId, group] of Object.entries(groups)) {
      const totalAmount = group.lines.reduce((sum, l) => sum + l.price * l.qty, 0);

      await runTransaction(db, async (transaction) => {
        const itemSnaps = [];
        for (const line of group.lines) {
          const itemRef = doc(db, "items", line.itemId);
          const snap = await transaction.get(itemRef);
          if (!snap.exists()) {
            throw new Error(`Item ${line.name} no longer exists.`);
          }
          const currentStock = snap.data().stock || 0;
          if (currentStock < line.qty) {
            throw new Error(`Insufficient stock for ${line.name}. Available: ${currentStock}, Requested: ${line.qty}`);
          }
          itemSnaps.push({ ref: itemRef, currentStock });
        }

        const orderRef = doc(collection(db, "orders"));
        transaction.set(orderRef, {
          buyerId,
          buyerName,
          buyerPhone,
          deliveryAddress,
          storeId,
          storeName: group.storeName,
          items: group.lines.map(l => ({ itemId: l.itemId, name: l.name, price: l.price, qty: l.qty, imageUrl: l.imageUrl || "" })),
          totalAmount,
          status: "placed",
          createdAt: Date.now()
        });

        for (let i = 0; i < group.lines.length; i++) {
          const line = group.lines[i];
          const itemInfo = itemSnaps[i];
          transaction.update(itemInfo.ref, {
            stock: itemInfo.currentStock - line.qty
          });
        }
      });
    }
  },

  async getBuyerOrders(buyerId) {
    const q = query(collection(db, "orders"), where("buyerId", "==", buyerId), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ orderId: d.id, ...d.data() }));
  },

  async getStoreOrders(storeId) {
    const q = query(collection(db, "orders"), where("storeId", "==", storeId), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ orderId: d.id, ...d.data() }));
  },

  async updateOrderStatus(orderId, status) {
    await updateDoc(doc(db, "orders", orderId), { status, updatedAt: Date.now() });
  }
};
