(function () {
  const db = window.FB_CMS.db;
  const {
    escapeHTML,
    safeURL,
    usePlaceholderForBrokenImages,
    setButtonLoading,
    showToast,
  } = window.CMS_UTILS;

  const publisherForm = document.querySelector("#publisher-form");
  const publisherKey = document.querySelector("#publisher-key");
  const publisherName = document.querySelector("#publisher-name");
  const publisherLogo = document.querySelector("#publisher-logo");
  const publisherURL = document.querySelector("#publisher-url");
  const publisherError = document.querySelector("#publisher-error");
  const publisherSubmit = document.querySelector("#publisher-submit");
  const publisherCancel = document.querySelector("#publisher-cancel");
  const publisherFormTitle = document.querySelector("#publisher-form-title");
  const publisherTableBody = document.querySelector("#publisher-table-body");
  const publisherEmpty = document.querySelector("#publisher-empty");
  const publisherCount = document.querySelector("#publisher-table-count");

  let publishers = {};

  usePlaceholderForBrokenImages(publisherTableBody);

  function resetPublisherForm() {
    publisherForm.reset();
    publisherKey.value = "";
    publisherFormTitle.textContent = "Add a publisher";
    publisherSubmit.textContent = "Save publisher";
    publisherCancel.hidden = true;
    publisherError.textContent = "";
  }

  function editPublisher(key) {
    const publisher = publishers[key];
    if (!publisher) return;

    publisherKey.value = key;
    publisherName.value = publisher.name || "";
    publisherLogo.value = publisher.logo || "";
    publisherURL.value = publisher.url || "";
    publisherFormTitle.textContent = "Edit publisher";
    publisherSubmit.textContent = "Update publisher";
    publisherCancel.hidden = false;
    publisherName.focus();
  }

  async function deletePublisher(key) {
    const publisher = publishers[key];
    if (!publisher) return;
    if (!window.confirm(`Delete ${publisher.name}?`)) return;

    try {
      await db.ref(`publishers/${key}`).remove();
      showToast("Publisher deleted");
    } catch (error) {
      showToast("Unable to delete publisher");
    }
  }

  function renderPublishers(snapshot) {
    publishers = snapshot.val() || {};
    const entries = Object.entries(publishers).sort(([, a], [, b]) =>
      (a.name || "").localeCompare(b.name || ""),
    );

    publisherCount.textContent = entries.length;
    publisherEmpty.hidden = entries.length > 0;
    publisherTableBody.innerHTML = entries
      .map(([key, publisher]) => {
        const logo = safeURL(publisher.logo);
        const url = safeURL(publisher.url);
        return `
          <tr>
            <td>
              ${
                logo === "#"
                  ? '<span class="table-logo" aria-hidden="true"></span>'
                  : `<img class="table-logo" src="${escapeHTML(logo)}" alt="" />`
              }
            </td>
            <td><strong>${escapeHTML(publisher.name)}</strong></td>
            <td><a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">Visit website</a></td>
            <td>
              <div class="action-buttons">
                <button class="action-button" type="button" data-publisher-edit="${escapeHTML(key)}">Edit</button>
                <button class="action-button danger" type="button" data-publisher-delete="${escapeHTML(key)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  publisherForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    publisherError.textContent = "";
    setButtonLoading(publisherSubmit, true, "Save publisher");

    const key = publisherKey.value;
    const data = {
      id: key,
      name: publisherName.value.trim(),
      logo: publisherLogo.value.trim(),
      url: publisherURL.value.trim(),
    };

    try {
      if (key) {
        await db.ref(`publishers/${key}`).update(data);
        showToast("Publisher updated");
      } else {
        const newPublisher = db.ref("publishers").push();
        data.id = newPublisher.key;
        await newPublisher.set(data);
        showToast("Publisher added");
      }
      resetPublisherForm();
    } catch (error) {
      publisherError.textContent =
        "Unable to save the publisher. Check your Firebase configuration.";
    } finally {
      setButtonLoading(
        publisherSubmit,
        false,
        publisherKey.value ? "Update publisher" : "Save publisher",
      );
    }
  });

  publisherCancel.addEventListener("click", resetPublisherForm);

  publisherTableBody.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-publisher-edit]");
    const deleteButton = event.target.closest("[data-publisher-delete]");
    if (editButton) editPublisher(editButton.dataset.publisherEdit);
    if (deleteButton) deletePublisher(deleteButton.dataset.publisherDelete);
  });

  window.initPublishers = function () {
    db.ref("publishers").on(
      "value",
      renderPublishers,
      () => {
        publisherError.textContent =
          "Unable to load publishers. Check your database rules.";
      },
    );
  };
})();
