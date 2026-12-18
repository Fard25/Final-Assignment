(function () {
  const auth = window.FB_CMS.auth;
  const db = window.FB_CMS.db;
  const loadingScreen = document.querySelector("#dashboard-loading");
  const dashboardApp = document.querySelector("#dashboard-app");
  const userEmail = document.querySelector("#user-email");
  const logoutButton = document.querySelector("#logout-button");
  const menuButton = document.querySelector("#menu-button");
  const sidebar = document.querySelector(".sidebar");
  const pageTitle = document.querySelector("#page-title");
  const publisherCount = document.querySelector("#publisher-count");
  const bookCount = document.querySelector("#book-count");

  function showSection(sectionName) {
    document.querySelectorAll(".dashboard-section").forEach((section) => {
      section.classList.toggle(
        "active",
        section.id === `${sectionName}-section`,
      );
    });

    document.querySelectorAll(".nav-button").forEach((button) => {
      button.classList.toggle("active", button.dataset.section === sectionName);
    });

    pageTitle.textContent =
      sectionName.charAt(0).toUpperCase() + sectionName.slice(1);
    sidebar.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  }

  document.querySelectorAll(".nav-button").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });

  document.querySelectorAll("[data-go-to]").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.goTo));
  });

  menuButton.addEventListener("click", () => {
    const open = sidebar.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
  });

  let signingOut = false;

  logoutButton.addEventListener("click", async () => {
    signingOut = true;
    await auth.signOut();
  });

  // Coming straight from the sign-in page: finish the page turn.
  function playPageTurn() {
    let turned = false;
    try {
      turned = window.sessionStorage.getItem("fb-page-turn") === "1";
      window.sessionStorage.removeItem("fb-page-turn");
    } catch {
      turned = false;
    }
    if (!turned) return;

    dashboardApp.classList.add("page-turn-in");
    dashboardApp.addEventListener("animationend", function finish(event) {
      if (event.target !== dashboardApp) return;
      dashboardApp.classList.remove("page-turn-in");
      dashboardApp.removeEventListener("animationend", finish);
    });
  }

  let initialised = false;

  auth.onAuthStateChanged((user) => {
    if (!user) {
      // Signing out returns to the shelves; anyone else is sent to sign in.
      window.location.replace(signingOut ? "../index.html" : "../login.html");
      return;
    }

    userEmail.textContent = user.email || "Reader";
    loadingScreen.hidden = true;
    dashboardApp.hidden = false;
    if (!initialised) playPageTurn();

    // Attach the database listeners only once, even if the auth state
    // callback runs again.
    if (initialised) return;
    initialised = true;

    window.initPublishers();
    window.initBooks();

    db.ref("publishers").on("value", (snapshot) => {
      publisherCount.textContent = Object.keys(snapshot.val() || {}).length;
    });

    db.ref("books").on("value", (snapshot) => {
      bookCount.textContent = Object.keys(snapshot.val() || {}).length;
    });
  });
})();
