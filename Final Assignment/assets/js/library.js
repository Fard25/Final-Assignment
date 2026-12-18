(function () {
  const { auth, db } = window.FB_CMS;
  const { escapeHTML, safeURL, spineTones, hashString } = window.CMS_UTILS;

  const shelves = document.querySelector("#shelves-grid");
  const navAction = document.querySelector("#nav-action");
  const statBooks = document.querySelector("#stat-books");
  const statPublishers = document.querySelector("#stat-publishers");
  const note = document.querySelector("#library-note");
  const previewCard = document.querySelector(".book-preview");
  const preview = {
    cover: document.querySelector("#preview-cover"),
    eyebrow: document.querySelector("#preview-eyebrow"),
    title: document.querySelector("#preview-title"),
    author: document.querySelector("#preview-author"),
    meta: document.querySelector("#preview-meta"),
    year: document.querySelector("#preview-year"),
    publisher: document.querySelector("#preview-publisher"),
    rating: document.querySelector("#preview-rating"),
    link: document.querySelector("#preview-link"),
  };
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const booksByKey = {};
  let activeKey = null;

  const PLANT = `
    <svg viewBox="0 0 74 120" width="74" height="120" aria-hidden="true">
      <path d="M37 80C24 76 4 76 2 62c16-2 28 6 35 18z" fill="#b9c7ac"/>
      <path d="M37 78C20 70 8 52 10 34c14 6 24 22 27 44z" fill="#8fa47e"/>
      <path d="M37 78c15-12 29-24 29-48-16 8-26 24-29 48z" fill="#a9ba98"/>
      <path d="M37 80c13-4 33-6 35-20-16-2-28 8-35 20z" fill="#8fa47e"/>
      <path d="M37 80c-7-24-7-50 1-72 8 22 6 48-1 72z" fill="#6f8463"/>
      <path d="M16 82h42l-5 36H21z" fill="#e2b4b8"/>
      <rect x="13" y="77" width="48" height="9" rx="3" fill="#d39aa0"/>
    </svg>`;

  const STACK = `
    <svg viewBox="0 0 104 100" width="104" height="100" aria-hidden="true">
      <circle cx="47" cy="10" r="12" fill="#f3d9a4" opacity=".22"/>
      <path d="M47 3c4 6 4 10 0 13-4-3-4-7 0-13z" fill="#e8b86a"/>
      <rect x="46" y="15" width="2" height="4" fill="#4e372e"/>
      <rect x="40" y="19" width="14" height="23" rx="2" fill="#fbf7f0"/>
      <rect x="2" y="42" width="92" height="17" rx="2" fill="#e2b4b8"/>
      <rect x="8" y="42" width="2" height="17" fill="#fff" opacity=".35"/>
      <rect x="10" y="59" width="86" height="19" rx="2" fill="#9aac8a"/>
      <rect x="84" y="59" width="2" height="19" fill="#fff" opacity=".35"/>
      <rect x="4" y="78" width="96" height="22" rx="2" fill="#6e4c3d"/>
      <rect x="12" y="78" width="2" height="22" fill="#fff" opacity=".25"/>
      <rect x="88" y="78" width="2" height="22" fill="#fff" opacity=".25"/>
    </svg>`;

  const BOOKEND = `
    <svg viewBox="0 0 40 116" width="40" height="116" aria-hidden="true">
      <path d="M2 116V32a18 18 0 0 1 36 0v84z" fill="#9aac8a"/>
      <path d="M8 112V33a12 12 0 0 1 12-12" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
      <rect x="0" y="108" width="40" height="8" rx="2" fill="#6f8463"/>
    </svg>`;

  function initials(name) {
    return String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((part) => part[0].toUpperCase())
      .join(".");
  }

  function spineStyle(seed, title) {
    const hash = hashString(seed);
    const toneIndex = hash % spineTones.length;
    const tone = spineTones[toneIndex];
    const height = 160 + (hash % 56);
    const width =
      Math.min(60, Math.max(38, 34 + Math.round((title || "").length * 0.7))) +
      ((hash >> 8) % 6);
    return {
      toneIndex,
      css: `--tone:${tone.bg};--ink:${tone.ink};--h:${height}px;--w:${width}px`,
    };
  }

  function spineMarkup(book) {
    const { css } = spineStyle(book.key, book.title);
    return `
      <a class="spine" href="${escapeHTML(book.href)}" data-key="${escapeHTML(book.key)}"
         style="${css}" aria-label="${escapeHTML(`${book.title} by ${book.author}`)}">
        <span class="spine-body">
          <span class="spine-band"></span>
          <span class="spine-title">${escapeHTML(book.title)}</span>
          <span class="spine-mark">${escapeHTML(initials(book.author))}</span>
        </span>
      </a>`;
  }

  function placeholderSpine(index) {
    const { css } = spineStyle(`placeholder-${index}`, "x".repeat(8 + (index % 9)));
    return `
      <a class="spine" href="./login.html" style="${css}" aria-label="Open the library">
        <span class="spine-body">
          <span class="spine-band"></span>
          <span class="spine-band"></span>
        </span>
      </a>`;
  }

  // Decorations tucked between the books so the shelves feel lived in.
  function decorAfter(index, total) {
    if (index === 2 && total > 4) return `<span class="decor decor-plant">${PLANT}</span>`;
    if (index === 9 && total > 11) return `<span class="decor decor-stack">${STACK}</span>`;
    return "";
  }

  function fillShelves(items, makeSpine) {
    const parts = items.map(
      (item, index) => makeSpine(item, index) + decorAfter(index, items.length),
    );
    if (items.length <= 4) parts.push(`<span class="decor decor-plant">${PLANT}</span>`);
    if (items.length <= 11) parts.push(`<span class="decor decor-stack">${STACK}</span>`);
    parts.push(`<span class="decor decor-bookend">${BOOKEND}</span>`);
    shelves.innerHTML = parts.join("");
    shelves.classList.remove("is-loading");
    shelves.removeAttribute("aria-busy");
  }

  function renderPlaceholder(message) {
    fillShelves(Array.from({ length: 14 }, (_, index) => index), (_, index) =>
      placeholderSpine(index),
    );
    note.textContent = message;
    note.hidden = false;
  }

  function stars(rating) {
    const value = Number(rating);
    if (!Number.isFinite(value) || value <= 0) return "";
    const full = Math.round(value);
    return `<span class="stars" aria-hidden="true">${"★".repeat(full)}${"☆".repeat(
      Math.max(0, 5 - full),
    )}</span> ${escapeHTML(value.toFixed(2))}`;
  }

  function showPreview(book) {
    if (!book || book.key === activeKey) return;
    activeKey = book.key;

    const tone = spineTones[book.toneIndex];
    preview.cover.style.setProperty("--tone", tone.bg);
    preview.cover.style.setProperty("--ink", tone.ink);
    const cover = safeURL(book.cover_image);
    preview.cover.innerHTML =
      cover === "#"
        ? `<span class="preview-cover-title">${escapeHTML(book.title)}</span>`
        : `<img src="${escapeHTML(cover)}" alt="Cover of ${escapeHTML(book.title)}" />`;

    preview.eyebrow.textContent = "On the shelf";
    preview.title.textContent = book.title;
    preview.author.textContent = book.author ? `by ${book.author}` : "";
    preview.year.textContent = book.release_year || "—";
    preview.publisher.textContent = book.publisherName || "—";
    preview.rating.innerHTML = stars(book.goodreads_rating) || "—";
    preview.meta.hidden = false;
    preview.link.href = book.href;
    preview.link.textContent = "Open this book";

    if (!reduceMotion) {
      previewCard.classList.remove("is-changing");
      void previewCard.offsetWidth;
      previewCard.classList.add("is-changing");
      window.setTimeout(() => previewCard.classList.remove("is-changing"), 320);
    }
  }

  function openBook(href, spine) {
    if (reduceMotion) {
      window.location.href = href;
      return;
    }
    if (spine) spine.classList.add("is-pulled");
    document.body.classList.add("is-leaving");
    window.setTimeout(() => {
      window.location.href = href;
    }, 900);
  }

  function render(booksValue, publishersValue) {
    const publishers = publishersValue || {};
    const books = Object.entries(booksValue || {})
      .map(([key, book]) => {
        const { toneIndex } = spineStyle(key, book.title);
        return {
          ...book,
          key,
          title: book.title || "Untitled",
          author: book.author || "",
          toneIndex,
          publisherName: publishers[book.publisher_id]?.name || "",
          href: `./login.html?book=${encodeURIComponent(key)}&tone=${toneIndex}`,
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));

    statBooks.textContent = books.length;
    statPublishers.textContent = Object.keys(publishers).length;

    if (!books.length) {
      renderPlaceholder("The shelves are waiting for their first favourite.");
      return;
    }

    books.forEach((book) => {
      booksByKey[book.key] = book;
    });
    fillShelves(books, spineMarkup);
    showPreview(books[0]);
  }

  shelves.addEventListener("mouseover", (event) => {
    const spine = event.target.closest(".spine[data-key]");
    if (spine) showPreview(booksByKey[spine.dataset.key]);
  });

  shelves.addEventListener("focusin", (event) => {
    const spine = event.target.closest(".spine[data-key]");
    if (spine) showPreview(booksByKey[spine.dataset.key]);
  });

  shelves.addEventListener("click", (event) => {
    const spine = event.target.closest(".spine");
    if (!spine || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openBook(spine.href, spine);
  });

  preview.link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const spine = activeKey
      ? shelves.querySelector(`.spine[data-key="${CSS.escape(activeKey)}"]`)
      : null;
    openBook(preview.link.href, spine);
  });

  // Coming back with the browser's back button restores the page as it was.
  window.addEventListener("pageshow", () => {
    document.body.classList.remove("is-leaving");
    shelves
      .querySelectorAll(".is-pulled")
      .forEach((spine) => spine.classList.remove("is-pulled"));
  });

  auth.onAuthStateChanged((user) => {
    if (user) {
      navAction.textContent = "Open your library";
      navAction.href = "./pages/dashboard.html";
    } else {
      navAction.textContent = "Sign in";
      navAction.href = "./login.html";
    }
  });

  // Draw empty spines straight away so the bookcase never looks bare.
  fillShelves(Array.from({ length: 12 }, (_, index) => index), (_, index) =>
    placeholderSpine(index),
  );
  shelves.classList.add("is-loading");

  Promise.all([db.ref("books").once("value"), db.ref("publishers").once("value")])
    .then(([booksSnapshot, publishersSnapshot]) =>
      render(booksSnapshot.val(), publishersSnapshot.val()),
    )
    .catch((error) => {
      console.warn(
        "Favourite Books: the shelves could not be read. Make books and publishers publicly readable in your Realtime Database rules (see README).",
        error,
      );
      renderPlaceholder("The shelves are being arranged. Pull any book to step inside.");
    });
})();
