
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
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

let selectedRole = "";
let loginMode = false;

const $ = id => document.getElementById(id);

function showMessage(message, error = false) {
  const box = $("message");
  box.textContent = message;
  box.className = "message show" + (error ? " error" : "");
}

function clearMessage() {
  $("message").className = "message";
  $("message").textContent = "";
}

// Account type selection
document.querySelectorAll(".role").forEach(card => {
  card.addEventListener("click", () => {
    selectedRole = card.dataset.role;
    loginMode = false;

    $("selection").style.display = "none";
    $("intro").style.display = "none";
    $("auth").style.display = "block";

    updateForm();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

function updateForm() {
  $("authTitle").textContent = loginMode
    ? "Welcome back"
    : "Create your " + selectedRole + " account";

  $("authDescription").textContent =
    selectedRole + " · DailyCart";

  $("name").style.display = loginMode ? "none" : "block";
  $("mobile").style.display = loginMode ? "none" : "block";

  $("name").required = !loginMode;
  $("mobile").required = !loginMode;

  $("password").autocomplete =
    loginMode ? "current-password" : "new-password";

  $("submitButton").textContent =
    loginMode ? "Login" : "Create account";

  $("toggleButton").textContent = loginMode
    ? "New to DailyCart? Sign up"
    : "Already have an account? Login";

  clearMessage();
}

$("toggleButton").addEventListener("click", () => {
  loginMode = !loginMode;
  $("authForm").reset();
  updateForm();
});

$("backButton").addEventListener("click", () => {
  $("auth").style.display = "none";
  $("selection").style.display = "block";
  $("intro").style.display = "block";
  clearMessage();
});

// Main authentication handler
$("authForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("submitButton");
  button.disabled = true;
  button.textContent = "Please wait...";
  clearMessage();

  try {
    const email = $("email").value.trim();
    const password = $("password").value;

    if (loginMode) {
      // LOGIN
      const credential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      await credential.user.reload();

      const user = auth.currentUser;

      if (!user.emailVerified) {
        await signOut(auth);
        throw new Error(
          "Please verify your email using the link sent to your inbox."
        );
      }

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await signOut(auth);
        throw new Error("Account profile not found. Contact support.");
      }

      let account = userSnap.data();

      if (account.status === "email_unverified") {
        await updateDoc(userRef, {
          status: "pending_review",
          emailVerified: true
        });

        account.status = "pending_review";
      }

      if (
        account.status === "rejected" ||
        account.status === "suspended"
      ) {
        await signOut(auth);
        throw new Error("Your account is not active.");
      }

      if (account.status === "approved") {
        showMessage("Login successful! Your account is approved.");
      } else {
        showMessage(
          "Email verified! Your account is awaiting operator approval."
        );
      }

    } else {
      // REGISTRATION
      const name = $("name").value.trim();
      const mobile = $("mobile").value.trim();

      if (!name || !mobile) {
        throw new Error("Please complete all required fields.");
      }

      if (!/^\+?[0-9]{10,15}$/.test(mobile)) {
        throw new Error("Enter a valid mobile number with country code if needed.");
      }

      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = credential.user;

      try {
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          name,
          email,
          mobile,
          role: selectedRole,
          status: "email_unverified",
          createdAt: serverTimestamp()
        });

        await sendEmailVerification(user);

      } catch (error) {
        await signOut(auth);
        throw error;
      }

      await signOut(auth);

      loginMode = true;
      $("authForm").reset();
      updateForm();

      showMessage(
        "Account created! Check your email and click the verification link. Then log in to continue."
      );
    }

  } catch (error) {
    console.error("DailyCart error:", error);

    const messages = {
      "auth/email-already-in-use":
        "This email is already registered. Please log in.",
      "auth/invalid-email":
        "Please enter a valid email address.",
      "auth/weak-password":
        "Your password is too weak.",
      "auth/invalid-credential":
        "Incorrect email or password.",
      "auth/network-request-failed":
        "Network error. Please try again."
    };

    showMessage(
      messages[error.code] || error.message || "Something went wrong.",
      true
    );

  } finally {
    button.disabled = false;
    button.textContent = loginMode ? "Login" : "Create account";
  }
});
