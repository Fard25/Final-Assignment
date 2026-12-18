(function () {
  const db = window.FB_CMS.db;
  const {
    escapeHTML,
    safeURL,
    usePlaceholderForBrokenImages,
    setButtonLoading,
    showToast,
  } = window.CMS_UTILS;

  const bookForm = document.querySelector("#book-form");
  const bookKey = document.querySelector("#book-key");
  const bookTitle = document.querySelector("#book-title");
  const bookAuthor = document.querySelector("#book-author");
  const bookReleaseYear = document.querySelector("#book-release-year");
  const bookCoverImage = document.querySelector("#book-cover-image");
  const bookURL = document.querySelector("#book-url");
  const bookGoodreadsRating = document.querySelector("#book-goodreads-rating");
  const bookGoodreadsURL = document.querySelector("#book-goodreads-url");
  const bookPublisher = document.querySelector("#book-publisher");
  const bookError = document.querySelector("#book-error");
  const bookSubmit = document.querySelector("#book-submit");
  const bookCancel = document.querySelector("#book-cancel");
  const bookFormTitle = document.querySelector("#book-form-title");
  const bookTableBody = document.querySelector("#book-table-body");
  const bookEmpty = document.querySelector("#book-empty");
  const bookCount = document.querySelector("#book-table-count");

  let books = {};
  let publishers = {};

  usePlaceholderForBrokenImages(bookTableBody);

  function resetBookForm() {
    bookForm.reset();
    bookKey.value = "";
    bookFormTitle.textContent = "Add a book";
    bookSubmit.textContent = "Save book";
    bookCancel.hidden = true;
    bookError.textContent = "";
  }

  function refreshPublisherOptions() {
    const selected = bookPublisher.value;
    const entries = Object.entries(publishers).sort(([, a], [, b]) =>
      (a.name || "").localeCompare(b.name || ""),
    );

    bookPublisher.innerHTML =
      '<option value="">Choose a publisher</option>' +
      entries
        .map(
          ([key, publisher]) =>
            `<option value="${escapeHTML(key)}">${escapeHTML(publisher.name)}</option>`,
        )
        .join("");

    if (entries.some(([key]) => key === selected)) {
      bookPublisher.value = selected;
    }
  }

  function editBook(key) {
    const book = books[key];
    if (!book) return;

    bookKey.value = key;
    bookTitle.value = book.title || "";
    bookAuthor.value = book.author || "";
    bookReleaseYear.value = book.release_year || "";
    bookCoverImage.value = book.cover_image || "";
    bookURL.value = book.url || "";
    bookGoodreadsRating.value = book.goodreads_rating || "";
    bookGoodreadsURL.value = book.goodreads_url || "";
    bookPublisher.value = book.publisher_id || "";
    bookFormTitle.textContent = "Edit book";
    bookSubmit.textContent = "Update book";
    bookCancel.hidden = false;
    bookTitle.focus();
  }

  async function deleteBook(key) {
    const book = books[key];
    if (!book) return;
    if (!window.confirm(`Delete ${book.title}?`)) return;

    try {
      await db.ref(`books/${key}`).remove();
      showToast("Book deleted");
    } catch (error) {
      showToast("Unable to delete book");
    }
  }

  function renderBooks(snapshot) {
    books = snapshot.val() || {};
    const entries = Object.entries(books).sort(([, a], [, b]) =>
      (a.title || "").localeCompare(b.title || ""),
    );

    bookCount.textContent = entries.length;
    bookEmpty.hidden = entries.length > 0;
    bookTableBody.innerHTML = entries
      .map(([key, book]) => {
        const cover = safeURL(book.cover_image);
        const bookUrl = safeURL(book.url);
        const goodreadsUrl = safeURL(book.goodreads_url);
        const publisher = publishers[book.publisher_id];
        return `
          <tr>
            <td>
              ${
                cover === "#"
                  ? '<span class="table-cover" aria-hidden="true"></span>'
                  : `<img class="table-cover" src="${escapeHTML(cover)}" alt="" />`
              }
            </td>
            <td class="book-cell">
              <strong><a href="${escapeHTML(bookUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(book.title)}</a></strong>
              <small>${escapeHTML(book.author)} · ${escapeHTML(book.release_year)}</small>
            </td>
            <td>${escapeHTML(publisher?.name || "Unassigned")}</td>
            <td><a href="${escapeHTML(goodreadsUrl)}" target="_blank" rel="noopener noreferrer">★ ${escapeHTML(book.goodreads_rating)}</a></td>
            <td>
              <div class="action-buttons">
                <button class="action-button" type="button" data-book-edit="${escapeHTML(key)}">Edit</button>
                <button class="action-button danger" type="button" data-book-delete="${escapeHTML(key)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  bookForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    bookError.textContent = "";
    setButtonLoading(bookSubmit, true, "Save book");

    const key = bookKey.value;
    const data = {
      id: key,
      title: bookTitle.value.trim(),
      author: bookAuthor.value.trim(),
      release_year: Number(bookReleaseYear.value),
      cover_image: bookCoverImage.value.trim(),
      url: bookURL.value.trim(),
      goodreads_rating: Number(bookGoodreadsRating.value),
      goodreads_url: bookGoodreadsURL.value.trim(),
      publisher_id: bookPublisher.value,
    };

    try {
      if (key) {
        await db.ref(`books/${key}`).update(data);
        showToast("Book updated");
      } else {
        const newBook = db.ref("books").push();
        data.id = newBook.key;
        await newBook.set(data);
        showToast("Book added");
      }
      resetBookForm();
    } catch (error) {
      bookError.textContent =
        "Unable to save the book. Check your Firebase configuration.";
    } finally {
      setButtonLoading(
        bookSubmit,
        false,
        bookKey.value ? "Update book" : "Save book",
      );
    }
  });

  bookCancel.addEventListener("click", resetBookForm);

  bookTableBody.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-book-edit]");
    const deleteButton = event.target.closest("[data-book-delete]");
    if (editButton) editBook(editButton.dataset.bookEdit);
    if (deleteButton) deleteBook(deleteButton.dataset.bookDelete);
  });

  window.initBooks = function () {
    db.ref("publishers").on("value", (snapshot) => {
      publishers = snapshot.val() || {};
      refreshPublisherOptions();
      renderBooks({ val: () => books });
    });

    db.ref("books").on("value", renderBooks);
  };
})();
