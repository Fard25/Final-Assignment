(function () {
  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  // The site's root folder, worked out from where this file lives
  // (assets/js/utils.js), so paths like "assets/images/publishers/x.svg" work
  // the same from index.html, login.html and pages/dashboard.html.
  const siteRoot = new URL("../../", document.currentScript.src);

  // Accepts full links (https://...) and paths inside the site
  // (assets/images/...). Anything else becomes "#".
  function safeURL(value) {
    const raw = String(value ?? "").trim();
    if (!raw) return "#";
    try {
      const url = new URL(raw.replace(/^\.?\//, ""), siteRoot);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "#";
    } catch {
      return "#";
    }
  }

  // Swap any image that fails to load for the soft placeholder shape
  // instead of the browser's broken-image icon.
  function usePlaceholderForBrokenImages(container) {
    container.addEventListener(
      "error",
      (event) => {
        const image = event.target;
        if (image.tagName !== "IMG") return;
        const placeholder = document.createElement("span");
        placeholder.className = image.className;
        placeholder.setAttribute("aria-hidden", "true");
        image.replaceWith(placeholder);
      },
      true,
    );
  }

  function showToast(message) {
    const toast = document.querySelector("#toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => {
      toast.classList.remove("show");
    }, 2600);
  }

  function setButtonLoading(button, loading, label) {
    button.disabled = loading;
    button.textContent = loading ? "Saving…" : label;
  }

  // Cloth colours for book spines and covers: rose, sage, oat, walnut,
  // blush, deep sage, tan, espresso and eucalyptus.
  const spineTones = [
    { bg: "#b86e7c", ink: "#fbf1ec" },
    { bg: "#9aac8a", ink: "#2c3626" },
    { bg: "#e6d2bb", ink: "#5a4034" },
    { bg: "#6e4c3d", ink: "#f4e6d6" },
    { bg: "#e2b4b8", ink: "#5b3338" },
    { bg: "#6f8463", ink: "#f1f3e9" },
    { bg: "#c8ae8e", ink: "#3f2d24" },
    { bg: "#4e372e", ink: "#ecd9cf" },
    { bg: "#b9c7ac", ink: "#33402c" },
  ];

  // Small, stable hash so each book always gets the same colour and size.
  function hashString(value) {
    let hash = 2166136261;
    for (const character of String(value ?? "")) {
      hash ^= character.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  window.CMS_UTILS = {
    escapeHTML,
    safeURL,
    usePlaceholderForBrokenImages,
    showToast,
    setButtonLoading,
    spineTones,
    hashString,
  };
})();
