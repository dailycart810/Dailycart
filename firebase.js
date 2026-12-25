
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBKqRM02TBqC_gyyLn5uhj0G8zWcUYK4fU",
  authDomain: "dailycart-7ad82.firebaseapp.com",
  projectId: "dailycart-7ad82",
  storageBucket: "dailycart-7ad82.firebasestorage.app",
  messagingSenderId: "1058732795333",
  appId: "1:1058732795333:web:17efa11560237aae6997ac",
  measurementId: "G-ZXYKGYC78X"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
