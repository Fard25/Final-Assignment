# Favourite Books

A vanilla JavaScript library and CMS for favourite books and publishers, built
on Firebase Authentication and Realtime Database.

- **The shelves** (`index.html`): a public front page that shows every book as
  a spine on a bookcase. Hovering a spine shows its cover and details; clicking
  it pulls the book from the shelf and opens the sign-in page.
- **Sign in / create account** (`login.html`): an open book. The cover swings
  open on arrival, and once you are signed in the page turns over into the hub.
- **The hub** (`pages/dashboard.html`): the protected dashboard for adding,
  editing and deleting publishers and books.

## Files

- `index.html` - Public library front page.
- `login.html` - Sign in and create-account page.
- `pages/dashboard.html` - Protected dashboard hub.
- `assets/css/styles.css` - Shared palette (beige, brown, pinks, sage) and hub styles.
- `assets/css/library.css` - Front page bookcase styles.
- `assets/css/auth.css` - Open-book sign-in styles and page-turn animation.
- `assets/js/firebase-config.js` - Firebase web app configuration.
- `assets/js/library.js` - Loads the shelves for the front page.
- `assets/js/login.js` - Sign in, create account, password reset and page turn.
- `assets/js/dashboard.js` - Protected dashboard navigation.
- `assets/js/publishers.js` - Publisher create, read, update and delete.
- `assets/js/books.js` - Book create, read, update and delete.
- `assets/js/utils.js` - Shared URL, HTML, colour and interface helpers.
- `assets/images/publishers/` - Publisher logos, stored in the repo (no Firebase Storage needed).
- `assets/images/covers/` - Optional book cover images.

## Firebase setup

1. Create a Firebase project.
2. Add a web app in **Project settings**.
3. Enable **Email/Password** under **Authentication > Sign-in method**.
4. Create a Realtime Database in **Build > Realtime Database**.
5. Replace the values in `assets/js/firebase-config.js` with your web app
   configuration.
6. In the Realtime Database **Rules** tab, use the rules below. They let anyone
   *read* books and publishers (so the public shelves can show them) while only
   signed-in users can change anything:

```json
{
  "rules": {
    "books": {
      ".read": true,
      ".write": "auth != null"
    },
    "publishers": {
      ".read": true,
      ".write": "auth != null"
    }
  }
}
```

Without public read access the front page still works, but it shows plain,
untitled spines instead of your books.

### A note on creating accounts

The sign-in page lets anyone create an account, and with the rules above every
signed-in account can edit the library. To keep editing to yourself, find your
user's UID under **Authentication > Users** and use this `.write` rule for both
`books` and `publishers` instead:

```json
".write": "auth != null && auth.uid === 'YOUR_UID'"
```

Other accounts can then still sign in and browse the hub, but their changes
are refused.

### Images without Firebase Storage

Logos and covers can live in `assets/images/` and are published with the site.
In the hub's **Logo** or **Cover image** field, type the path starting from
`assets`, for example `assets/images/publishers/scholastic-press.png`. Full
`https://` links still work. See `assets/images/README.md` for tips.

The CMS writes publishers to `publishers/{id}` and books to `books/{id}`. The
generated Firebase key is also stored in each item's `id` field.

## GitHub Pages

Publish the repository through **Settings > Pages** and select the branch that
contains these files. Keep the folder structure unchanged. The front page is
the repository root `index.html`, the sign-in page is `login.html`, and the
hub is `pages/dashboard.html`.

Firebase Authentication requires an HTTP or HTTPS origin, so don't open the
files directly with `file://`. Use a local HTTP server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. For the deployed site, use the GitHub Pages
HTTPS URL.

If a change doesn't appear after you push, do a hard refresh (Ctrl+Shift+R).
The `?v=6` on each CSS and JS link is there to bust the browser cache; raise it
whenever you change those files.
