# Images

Images stored here are published with the site on GitHub Pages, so you don't
need Firebase Storage.

- `publishers/` holds publisher logos.
- `covers/` is for book covers, if you'd rather keep them here than link to them.

In the hub, type the path **starting from `assets`**, for example:

```
assets/images/publishers/scholastic-press.png
assets/images/covers/catching-fire.jpg
```

That same path works on every page of the site. Full `https://` links still
work too.

Tips:

- Use lowercase file names with dashes and no spaces (`penguin-classics.png`).
  GitHub Pages treats `Logo.png` and `logo.png` as different files.
- SVG, PNG, JPG and WebP all work. Square images suit logos best; covers are
  cropped to a 2:3 shape.
- If a path is wrong, the hub shows a soft placeholder instead of a broken
  image, so check the spelling if you see one.
