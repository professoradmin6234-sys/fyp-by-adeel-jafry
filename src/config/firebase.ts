import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAwl3vOflLgNbT-HcJB_qi-v7szKbORRgs",
  authDomain: "school-of-excellence-85f99.firebaseapp.com",
  projectId: "school-of-excellence-85f99",
  storageBucket: "school-of-excellence-85f99.firebasestorage.app",
  messagingSenderId: "138298641969",
  appId: "1:138298641969:web:ff1c182a46aaded1460f10"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
