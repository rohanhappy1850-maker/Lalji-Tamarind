# Lalji Laxmidas Bhanushali — Tamarind (Imli) Merchant Website

Multi-page website for **Lalji Laxmidas Bhanushali, Kutch, Gujarat** — Indian tamarind
packets and bulk packing supplier for export from **Mundra Port, India** —
with a **single-vendor admin panel** to manage product categories and products.

Address: Naliya Mandvi Highway, Near Tutra Chowkdi, Vinzhan Taluka, Abdasa Dist.,
Kutch – 370495, Gujarat · GST: 24AELPB7035F1ZU

## Pages

| URL | Page |
| --- | --- |
| `/` | Home — full-bleed hero **background video**, scrolling highlights **marquee**, admin-managed category tiles, 3D product carousel, popular products (About section lives on `/about`, Bulk Export section on `/bulk-export`) |
| `/shop` | All products — category filter chips (from admin), search, price sort, cart |
| `/bulk-export` | Export process, packing table and bulk / export quote form (WhatsApp) |
| `/about` | About Us — business intro, scrolling highlights **marquee**, what we offer, CTA (the About Us section from home now lives here) |
| `/gallery` | Real stock photos with lightbox |
| `/contact` | Contact cards, quick enquiry form (WhatsApp), FAQ |
| `/admin` | **Vendor admin panel** — login, add/edit/delete categories, add/edit/delete products, image upload, **Connect With Us** social links |

Every page shares the same top bar, navigation, footer, cart drawer, product
modal and WhatsApp float (injected by `assets/js/main.js`). A **Connect With Us**
band is injected just before the footer on every public page — WhatsApp & Email
cards are always shown, and admin-managed Instagram / Facebook / YouTube / X
profile cards appear as they are added.

## Run locally

Requires **Node.js** (zero npm dependencies).

```bash
node server.js
# or
npm start
```

Then open:

- Website: http://127.0.0.1:8000
- Admin panel: http://127.0.0.1:8000/admin

### Admin password

Default password: `lalji@123`

To set your own password (recommended), start the server with an environment
variable:

```powershell
# PowerShell
$env:ADMIN_PASSWORD="your-strong-password"; node server.js
```

```bash
# bash / cmd
ADMIN_PASSWORD=your-strong-password node server.js
```

Other optional env vars: `PORT` (default `8000`), `HOST` (default `127.0.0.1`).

> The session is kept in server memory, so a server restart logs the admin out.
> Login has no "forgot password" flow — reset by restarting with a new
> `ADMIN_PASSWORD`.

## Admin panel features

- **Login** with password (hashed compare + `HttpOnly`, `SameSite=Strict` cookie).
- **Categories tab**
  - Add a category: name, optional singular label, short description, optional image upload.
  - Edit a category's details / image.
  - Delete a category — **blocked if products still use it** (delete or move
    those products first).
  - Category ID (slug) is generated from the name and stays fixed on edit.
- **Products tab**
  - Add / edit / delete products: name, category, badge, price, MRP, price
    unit, feature tags (comma separated), description and product image.
  - Leave price/MRP blank to show "Rate on request" (WhatsApp enquiry button
    instead of Add to Cart).
  - Product image is required.
- **Connect With Us tab**
  - Add / update Instagram, Facebook, YouTube and X (Twitter) profile URLs and
    optional handles. Blank platforms stay hidden on the website.
  - Card order on the website: Instagram → Facebook → YouTube → X → WhatsApp →
    Email (WhatsApp and Email are always shown).
  - URL must start with `http://` or `https://`; a handle alone (without URL)
    shows a validation message.
- **Image upload**: PNG, JPG, WEBP or GIF up to 5 MB. Files are verified by
  their magic bytes and saved in `images/uploads/`.
- Changes are saved instantly to `data/db.json` and appear on the public
  website on the next page load.

## Folder structure

```
server.js                 Node.js http server (static site + JSON API + admin auth)
package.json              npm start / dev scripts (no dependencies)
data/db.json              categories, products & social links data (edited by admin panel)
index.html                Home
shop.html                 Shop            -> /shop
bulk-export.html          Bulk & Export   -> /bulk-export
about.html                About           -> /about
gallery.html              Gallery         -> /gallery
contact.html              Contact + FAQ   -> /contact
admin.html                Admin panel     -> /admin
assets/css/style.css      Shared website styles (brand: brown / amber / cream, Fraunces + Inter)
assets/css/admin.css      Admin panel styles
assets/js/main.js         Shared shell: header/footer, Connect With Us band, cart, modals, WhatsApp helpers, data loader
assets/js/product-carousel.js  3D coverflow product carousel (autoplay 2s, swipe, arrows, dots, keys)
assets/js/home.js         Home page rendering (category tiles, carousel, popular products)
assets/js/shop.js         Shop page (category chips, search, sort)
assets/js/gallery.js      Gallery grid + lightbox
assets/js/admin.js        Admin login, categories/products CRUD, image upload, Connect With Us links
assets/videos/hero.mp4    Home hero background video (1280×720, muted, 7s loop, no audio track)
assets/videos/hero-poster.jpg  Poster image shown while the video loads / reduced-motion mode
images/                   Product photos (18 real stock photos)
images/uploads/           Images uploaded from the admin panel
```

## API (used by the frontend)

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/data` | public | `{ categories, products, social }` |
| `GET` | `/api/admin/session` | — | `{ authenticated }` |
| `POST` | `/api/admin/login` | — | `{ password }` → sets session cookie |
| `POST` | `/api/admin/logout` | admin | clears session |
| `POST` | `/api/admin/categories` | admin | create category |
| `PUT` | `/api/admin/categories/:id` | admin | update category |
| `DELETE` | `/api/admin/categories/:id` | admin | delete category (409 if products exist) |
| `POST` | `/api/admin/products` | admin | create product |
| `PUT` | `/api/admin/products/:id` | admin | update product |
| `DELETE` | `/api/admin/products/:id` | admin | delete product |
| `PUT` | `/api/admin/social` | admin | save Connect With Us social links (`{ instagram: { url, handle }, … }`) |
| `POST` | `/api/admin/upload` | admin | `{ filename, dataUrl }` → `{ path }` |

Static server exposes only the pages above plus `/assets/*` and `/images/*`;
`data/db.json` and `server.js` are not served publicly.

## Notes

- Home hero background video: autoplays muted + looped (`playsinline`), has a
  Pause / Play button (top-right of hero), and stays paused for visitors with
  `prefers-reduced-motion` enabled. The hero uses a **deep forest-green shade**
  (`#0b2a1b`) with a left-to-right green-black gradient so the warm-toned video
  stands out clearly instead of blending into the brown brand colour. The server
  supports HTTP Range requests (`206 Partial Content`) so the video streams and
  loops smoothly on all browsers.
- Highlights strip (Home + About): "Cleaned & Sorted / Hygienic Packing /
  Export Packing / Dealer Prices" now scrolls as a seamless CSS marquee
  (`36s` loop; a second `aria-hidden` copy of the group makes the wrap
  seamless). It pauses on hover/focus and stops (wraps into rows) for visitors
  with `prefers-reduced-motion` enabled.
- Contact: lalji7963@gmail.com · +91 98212 24596 (WhatsApp)
- **Connect With Us** (before footer on every public page): social links live in
  `data/db.json` under `social` and are edited from **Admin → Connect With Us**.
  WhatsApp and Email cards are always present; Instagram, Facebook, YouTube and
  X cards appear only once their URLs are saved.
- Prices shown are indicative — final rates are confirmed on WhatsApp based on
  quantity and destination port.
- The admin API needs Node.js, so for the live admin panel deploy this folder
  on any Node host. GitHub Pages only serves static files (no admin panel).
