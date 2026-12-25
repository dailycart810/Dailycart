
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// Register a new DailyCart account
export async function registerUser({
  name,
  email,
  mobile,
  password,
  role
}) {
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = credential.user;

    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      name,
      email,
      mobile,
      role,
      emailVerified: false,
      status: "email_unverified",
      createdAt: serverTimestamp()
    });

    await sendEmailVerification(user);

    return {
      success: true,
      message: "Account created. Please verify your email."
    };

  } catch (error) {
    console.error("Registration error:", error);
    throw error;
  }
}

// Login to DailyCart
export async function loginUser(email, password) {
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    await credential.user.reload();

    const user = auth.currentUser;

    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      throw new Error("Account profile not found.");
    }

    if (!user.emailVerified) {
      await signOut(auth);
      throw new Error("Please verify your email first.");
    }

    const account = userSnap.data();

    if (account.status === "rejected" ||
        account.status === "suspended") {
      await signOut(auth);
      throw new Error("Your account is not active.");
    }

    if (account.status === "email_unverified") {
      await setDoc(userRef, {
        emailVerified: true,
        status: "pending_review"
      }, { merge: true });
    }

    return {
      success: true,
      user: account,
      status: account.status
    };

  } catch (error) {
    console.error("Login error:", error);
    throw error;
  }
}

// Logout
export async function logoutUser() {
  await signOut(auth);
}
