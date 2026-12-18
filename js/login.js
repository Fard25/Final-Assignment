(function () {
  const { auth, db } = window.FB_CMS;
  const { safeURL, spineTones } = window.CMS_UTILS;

  const DASHBOARD_URL = "./pages/dashboard.html";
  const isFile = window.location.protocol === "file:";
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const book = document.querySelector("#open-book");
  const cover = document.querySelector("#book-cover");
  const coverImg = document.querySelector("#book-cover-img");
  const coverTitle = document.querySelector("#book-cover-title");
  const chosenEyebrow = document.querySelector("#chosen-eyebrow");
  const chosenImg = document.querySelector("#chosen-cover-img");
  const chosenPlaceholder = document.querySelector("#chosen-cover-placeholder");
  const chosenTitle = document.querySelector("#chosen-title");
  const chosenMeta = document.querySelector("#chosen-meta");

  const tabs = Array.from(document.querySelectorAll("[data-auth-tab]"));
  const loginForm = document.querySelector("#login-form");
  const loginEmail = document.querySelector("#login-email");
  const loginPassword = document.querySelector("#login-password");
  const loginError = document.querySelector("#login-error");
  const loginButton = document.querySelector("#login-button");
  const resetButton = document.querySelector("#reset-button");
  const signupForm = document.querySelector("#signup-form");
  const signupEmail = document.querySelector("#signup-email");
  const signupPassword = document.querySelector("#signup-password");
  const signupConfirm = document.querySelector("#signup-confirm");
  const signupError = document.querySelector("#signup-error");
  const signupButton = document.querySelector("#signup-button");
  const fileWarning = document.querySelector("#file-warning");

  const messages = {
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/user-not-found": "No account uses that email yet. Create one instead.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/missing-password": "Enter your password.",
    "auth/email-already-in-use": "An account already uses that email. Try signing in.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/operation-not-allowed":
      "Email/password accounts are turned off in Firebase Authentication.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Unable to reach Firebase. Check your connection.",
  };

  function messageFor(error, fallback) {
    return messages[error?.code] || fallback;
  }

  function setBusy(button, busy, label) {
    button.disabled = busy;
    button.textContent = label;
  }

  // ---------- The book that was pulled from the shelf ----------

  const params = new URLSearchParams(window.location.search);
  const bookKey = params.get("book");
  const toneIndex = Number.parseInt(params.get("tone"), 10);
  const tone =
    spineTones[Number.isInteger(toneIndex) && toneIndex >= 0 ? toneIndex % spineTones.length : 3];
  book.style.setProperty("--cover-tone", tone.bg);
  book.style.setProperty("--cover-ink", tone.ink);

  function showCoverImage(src) {
    chosenImg.onerror = () => {
      chosenImg.hidden = true;
      chosenPlaceholder.hidden = false;
    };
    coverImg.onerror = () => {
      coverImg.hidden = true;
    };
    chosenImg.src = src;
    coverImg.src = src;
    chosenImg.hidden = false;
    coverImg.hidden = false;
    chosenPlaceholder.hidden = true;
  }

  if (bookKey && /^[A-Za-z0-9_-]{1,80}$/.test(bookKey)) {
    db.ref(`books/${bookKey}`)
      .once("value")
      .then((snapshot) => {
        const chosen = snapshot.val();
        if (!chosen) return;
        chosenEyebrow.textContent = "You pulled from the shelf";
        chosenTitle.textContent = chosen.title || "Untitled";
        coverTitle.textContent = chosen.title || "Favourite Books";
        chosenMeta.textContent = [
          chosen.author ? `by ${chosen.author}` : "",
          chosen.release_year || "",
        ]
          .filter(Boolean)
          .join(" · ");
        const src = safeURL(chosen.cover_image);
        if (src !== "#") showCoverImage(src);
      })
      .catch(() => {
        // The shelves are private; keep the default welcome text.
      });
  }

  // ---------- Opening the cover and turning the page ----------

  const coverOpened = new Promise((resolve) => {
    const done = () => {
      cover.hidden = true;
      resolve();
    };
    if (reduceMotion) {
      done();
      return;
    }
    cover.addEventListener("animationend", (event) => {
      if (event.animationName === "cover-fade") done();
    });
    window.setTimeout(done, 2600);
  });

  function showFileWarning() {
    if (!isFile) return false;
    fileWarning.hidden = false;
    setBusy(loginButton, false, "Sign in");
    setBusy(signupButton, false, "Create account");
    return true;
  }

  let turning = false;

  async function turnToHub() {
    if (turning || showFileWarning()) return;
    turning = true;
    await coverOpened;

    try {
      window.sessionStorage.setItem("fb-page-turn", "1");
    } catch {
      // Storage can be unavailable in private modes; the turn still works.
    }

    if (reduceMotion) {
      window.location.replace(DASHBOARD_URL);
      return;
    }

    book.classList.add("is-turning");
    window.setTimeout(() => window.location.replace(DASHBOARD_URL), 1450);
  }

  auth.onAuthStateChanged((user) => {
    if (user) turnToHub();
  });

  // ---------- Tabs ----------

  function showTab(name) {
    tabs.forEach((tab) => {
      const active = tab.dataset.authTab === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    loginForm.hidden = name !== "login";
    signupForm.hidden = name !== "signup";
    loginError.textContent = "";
    signupError.textContent = "";
    loginError.classList.remove("is-success");
    (name === "login" ? loginEmail : signupEmail).focus({ preventScroll: true });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => showTab(tab.dataset.authTab));
  });

  if (params.get("mode") === "signup") showTab("signup");

  // ---------- Sign in ----------

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.textContent = "";
    loginError.classList.remove("is-success");
    setBusy(loginButton, true, "Opening…");

    try {
      await auth.signInWithEmailAndPassword(
        loginEmail.value.trim(),
        loginPassword.value,
      );
      // onAuthStateChanged turns the page.
      showFileWarning();
    } catch (error) {
      loginError.textContent = messageFor(error, "Unable to sign in. Please try again.");
      setBusy(loginButton, false, "Sign in");
    }
  });

  resetButton.addEventListener("click", async () => {
    loginError.classList.remove("is-success");
    const email = loginEmail.value.trim();
    if (!email) {
      loginError.textContent = "Enter your email above, then choose Forgot password.";
      loginEmail.focus();
      return;
    }

    try {
      await auth.sendPasswordResetEmail(email);
      loginError.textContent = `If an account uses ${email}, a reset link is on its way.`;
      loginError.classList.add("is-success");
    } catch (error) {
      loginError.textContent = messageFor(error, "Unable to send a reset email right now.");
    }
  });

  // ---------- Create account ----------

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    signupError.textContent = "";

    if (signupPassword.value !== signupConfirm.value) {
      signupError.textContent = "The two passwords don't match.";
      signupConfirm.focus();
      return;
    }

    setBusy(signupButton, true, "Creating…");

    try {
      await auth.createUserWithEmailAndPassword(
        signupEmail.value.trim(),
        signupPassword.value,
      );
      // onAuthStateChanged turns the page.
      showFileWarning();
    } catch (error) {
      signupError.textContent = messageFor(
        error,
        "Unable to create the account. Please try again.",
      );
      setBusy(signupButton, false, "Create account");
    }
  });
})();
