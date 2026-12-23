/* Shared site shell (header/footer), data loading, cart, product modal and WhatsApp helpers.
   Every public page includes this file first, then its own page script listens for "app:ready". */
(function () {
  "use strict";

  const WA = "919821224596";
  const EMAIL = "lalji7963@gmail.com";
  const PHONE_DISPLAY = "+91 98212 24596";
  const FALLBACK_IMG = "images/07-alrayian-packets.jpg";

  const NAV = [
    { id: "home", href: "/", label: "Home" },
    { id: "about", href: "/about", label: "About" },
    { id: "shop", href: "/shop", label: "Shop" },
    { id: "bulk-export", href: "/bulk-export", label: "Bulk Export" },
    { id: "gallery", href: "/gallery", label: "Gallery" },
    { id: "contact", href: "/contact", label: "Contact" }
  ];

  const WA_PATH =
    "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z";

  const WA_SVG = '<svg class="waic" aria-hidden="true" focusable="false"><use href="#waIcon"></use></svg>';

  let products = [];
  let categories = [];
  let social = {};
  let cart = [];
  let dataPromise = null;
  let toastTimer = 0;

  const SOCIAL_PLATFORMS = [
    {
      key: "instagram",
      name: "Instagram",
      cls: "ig",
      fallback: "Follow us on Instagram",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>'
    },
    {
      key: "facebook",
      name: "Facebook",
      cls: "fb",
      fallback: "Follow us on Facebook",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.6 1.6-1.6h1.3V4.8c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9V11H8v3h2.4v7h3.1z" fill="currentColor"/></svg>'
    },
    {
      key: "youtube",
      name: "YouTube",
      cls: "yt",
      fallback: "Watch on YouTube",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM9.6 15.1V8.9L15 12l-5.4 3.1z" fill="currentColor"/></svg>'
    },
    {
      key: "twitter",
      name: "X (Twitter)",
      cls: "x",
      fallback: "Follow us on X",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17.5 3h3.2l-7 8 8.3 10h-6.5l-5-6.2L4.6 21H1.4l7.5-8.6L1 3h6.7l4.6 5.7L17.5 3zm-1.1 16h1.8L7.7 4.9H5.8L16.4 19z" fill="currentColor"/></svg>'
    }
  ];

  const MAIL_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4.2 7.5 7.2 5.4a1 1 0 0 0 1.2 0l7.2-5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------------- helpers ---------------- */

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function fmt(n) {
    return n ? "\u20B9" + Number(n).toLocaleString("en-IN") : "Rate on request";
  }

  function formatMoney(n) {
    return "\u20B9" + Number(n || 0).toLocaleString("en-IN");
  }

  function catOf(product) {
    return categories.find(function (c) { return c.id === product.cat; }) || null;
  }

  function catLabel(product) {
    const cat = catOf(product);
    return cat ? cat.label || cat.name : "Tamarind";
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
    }, 2600);
  }

  /* ---------------- static UI fragments ---------------- */

  function productCardHTML(p) {
    const meta = Array.isArray(p.meta) ? p.meta : [];
    const badge = p.badge
      ? '<span class="badge ' + (p.cat === "export" ? "export" : "") + '">' + esc(p.badge) + "</span>"
      : "";
    const addLabel = p.price ? "Add to Cart \uD83D\uDED2" : "Get Quote on WhatsApp";
    const mrp = p.mrp ? '<span class="mrp">' + fmt(p.mrp) + "</span>" : "";
    return (
      '<article class="card">' +
      '<div class="imgw">' +
      '<img class="pimg" src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" ' +
      'onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'" onclick="openModal(' + Number(p.id) + ')">' +
      badge +
      '<button class="quick" onclick="openModal(' + Number(p.id) + ')">Quick View</button>' +
      "</div>" +
      '<div class="body">' +
      '<span class="catlab">' + esc(catLabel(p)) + "</span>" +
      "<h3>" + esc(p.name) + "</h3>" +
      "<p>" + esc(p.desc || "") + "</p>" +
      '<div class="meta">' + meta.map(function (m) { return "<span>" + esc(m) + "</span>"; }).join("") + "</div>" +
      '<div class="pricerow"><span class="price">' + fmt(p.price) + "</span>" + mrp +
      '<span class="per">' + esc(p.per || "") + "</span></div>" +
      '<div class="cardacts">' +
      '<button class="addbtn" onclick="addToCart(' + Number(p.id) + ')">' + addLabel + "</button>" +
      '<button class="waiconbtn" title="Ask on WhatsApp" onclick="waEnquire(' + Number(p.id) + ')">' + WA_SVG + "</button>" +
      "</div></div></article>"
    );
  }

  /* ---------------- shell (header / footer / drawer / modals) ---------------- */

  function renderShell() {
    const page = document.body.dataset.page || "";

    const topbar = document.getElementById("siteTopbar");
    if (topbar) {
      topbar.innerHTML =
        '<div class="topbar"><div class="wrap">' +
        '<span>\uD83D\uDEA2 Bulk &amp; Retail Export from <b style="color:#fff">Mundra Port, India</b></span>' +
        '<span>\uD83D\uDCDE <a href="tel:+919821224596">' + PHONE_DISPLAY + "</a> &nbsp;\u00B7&nbsp; \u2709\uFE0F <a href=\"mailto:" + EMAIL + '">' + EMAIL + "</a></span>" +
        "</div></div>";
    }

    const header = document.getElementById("siteHeader");
    if (header) {
      header.innerHTML =
        '<div class="wrap navin">' +
        '<a class="logo" href="/" aria-label="Lalji Laxmidas Bhanushali — Home"><span class="logomark">LB</span>' +
        '<span class="logotext"><b>Lalji Bhanushali</b><small>Tamarind Merchant \u00B7 Kutch</small></span></a>' +
        '<nav class="links" id="navLinks" aria-label="Main navigation">' +
        NAV.map(function (item) {
          return '<a href="' + item.href + '"' + (item.id === page ? ' class="active" aria-current="page"' : "") + ">" + item.label + "</a>";
        }).join("") +
        "</nav>" +
        '<div class="navacts" style="margin-left:auto">' +
        '<button class="hamb" id="hambBtn" type="button" aria-label="Toggle menu">\u2630</button>' +
        '<button class="cartbtn" id="cartBtn" type="button">\uD83D\uDED2 Cart <span class="cartcount" id="cartCount">0</span></button>' +
        '<a class="wabtn" href="https://wa.me/' + WA + '?text=' + encodeURIComponent("Hello Lalji Laxmidas Bhanushali, I would like information about tamarind packets / bulk supply.") + '" target="_blank" rel="noopener">' + WA_SVG + " <span>WhatsApp Order</span></a>" +
        "</div></div>";

      const hamb = document.getElementById("hambBtn");
      const navLinks = document.getElementById("navLinks");
      if (hamb && navLinks) {
        hamb.addEventListener("click", function () {
          navLinks.classList.toggle("open");
        });
        navLinks.addEventListener("click", function (event) {
          if (event.target.closest("a")) navLinks.classList.remove("open");
        });
      }
      const cartBtn = document.getElementById("cartBtn");
      if (cartBtn) cartBtn.addEventListener("click", openCart);
    }

    const footer = document.getElementById("siteFooter");
    if (footer) {
      footer.innerHTML =
        '<div class="wrap footgrid">' +
        '<div><b>Lalji Laxmidas Bhanushali</b><p style="margin-top:8px;max-width:340px">Tamarind merchant — retail packets &amp; bulk export packing from Mundra Port.</p><p style="margin-top:8px;line-height:1.6">Naliya Mandvi Highway,<br>Near Tutra Chowkdi,<br>Vinzhan Taluka, Abdasa Dist.,<br>Kutch – 370495, Gujarat.</p><p style="margin-top:6px"><b style="font-size:13px">GST:</b> 24AELPB7035F1ZU</p></div>' +
        "<div><h4>Shop</h4><a href=\"/shop\">All Products</a><a href=\"/bulk-export\">Bulk &amp; Export</a><a href=\"/about\">About Us</a><a href=\"/contact#bank\">Bank Details</a><a href=\"/contact#faq\">FAQ</a></div>" +
        "<div><h4>Contact</h4><a href=\"tel:+919821224596\">\uD83D\uDCDE " + PHONE_DISPLAY + "</a><a href=\"mailto:" + EMAIL + "\">\u2709\uFE0F " + EMAIL + '</a><a href="https://wa.me/' + WA + '" target="_blank" rel="noopener">' + WA_SVG + ' Order on WhatsApp</a><span style="display:block;padding-top:4px">Kutch, Gujarat, India \u00B7 Mundra Port Export</span></div>' +
        "</div>" +
        '<div class="wrap copy">\u00A9 2026 Lalji Laxmidas Bhanushali, Kutch. All rights reserved. \u00B7 GST: 24AELPB7035F1ZU \u00B7 Prices shown are indicative — bulk rates will be confirmed based on quantity. \u00B7 <a href="/admin" style="display:inline;padding:0;color:#d8b994">Vendor Admin</a></div>';
    }

    // "Connect With Us" social band — rendered just before the footer on every public page
    if (footer) {
      let connect = document.getElementById("siteConnect");
      if (!connect) {
        connect = document.createElement("section");
        connect.id = "siteConnect";
        connect.className = "connect";
        connect.setAttribute("aria-label", "Connect with us");
        footer.parentNode.insertBefore(connect, footer);
      }
      connect.innerHTML =
        '<div class="wrap">' +
        '<div class="connect-head"><span class="kicker">Stay connected</span><h2>Connect With Us</h2>' +
        "</div>" +
        '<div class="connect-grid" id="connectGrid"></div>' +
        "</div>";
    }
    renderConnect();

    let ui = document.getElementById("siteUi");
    if (!ui) {
      ui = document.createElement("div");
      ui.id = "siteUi";
      document.body.appendChild(ui);
    }
    ui.innerHTML =
      '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><symbol id="waIcon" viewBox="0 0 24 24"><path d="' + WA_PATH + '"/></symbol></svg>' +
      '<div class="overlay" id="overlay" onclick="closeAll()"></div>' +
      '<aside class="drawer" id="drawer" aria-label="Shopping cart">' +
      '<div class="drawerhead"><b>\uD83D\uDED2 Your Cart</b><button class="xbtn" type="button" onclick="closeAll()" aria-label="Close cart">\u2715</button></div>' +
      '<div class="cartitems" id="cartItems"></div>' +
      '<div class="drawerfoot">' +
      '<div class="trow"><span>Subtotal</span><span id="subTotal">\u20B90</span></div>' +
      '<div class="trow"><span>Delivery</span><span>Confirmed on order</span></div>' +
      '<div class="trow total"><span>Total</span><span id="grandTotal">\u20B90</span></div>' +
      '<button class="btn btn-wa" type="button" onclick="checkoutWA()">' + WA_SVG + " Place Order on WhatsApp</button>" +
      '<button class="btn btn-dark" type="button" onclick="closeAll()">Continue Shopping</button>' +
      '<p class="note" style="margin-top:8px">Before placing your order on WhatsApp, please confirm your name, city and quantity. We will then send you the invoice.</p>' +
      "</div></aside>" +
      '<div class="modal" id="modal">' +
      '<div class="modalbg" onclick="closeAll()"></div>' +
      '<div class="modalbox"><img id="mImg" src="" alt=""><div class="modalbody">' +
      '<span class="catlab" id="mCat" style="font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--amber)"></span>' +
      '<h3 id="mName"></h3><p id="mDesc" style="font-size:14px;color:var(--muted);margin:8px 0"></p>' +
      '<div class="meta" id="mMeta"></div>' +
      '<div class="pricerow" style="margin:13px 0"><span class="price" id="mPrice"></span><span class="mrp" id="mMrp"></span><span class="per" id="mPer"></span></div>' +
      '<div style="display:flex;gap:9px"><button class="addbtn" id="mAdd" type="button">Add to Cart</button><button class="waiconbtn" id="mWA" type="button" title="Ask on WhatsApp">' + WA_SVG + "</button></div>" +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:12px">For bulk / export quantities, please fill the quote form on the Bulk Export page or message us on WhatsApp at <b>' + PHONE_DISPLAY + "</b>.</p>" +
      "</div></div></div>" +
      '<div class="modal" id="photoModal"><div class="modalbg" onclick="closeAll()"></div><div style="position:relative;background:#fff;border-radius:18px;max-width:640px;width:100%;padding:10px"><img id="phImg" src="" alt="" style="width:100%;max-height:74vh;object-fit:contain;border-radius:12px"><p id="phCap" style="text-align:center;font-weight:800;color:var(--brown);padding:10px 6px 4px"></p></div></div>' +
      '<a class="wafloat" href="https://wa.me/' + WA + '?text=' + encodeURIComponent("Hello, I would like information about tamarind.") + '" target="_blank" rel="noopener" title="WhatsApp" aria-label="Chat on WhatsApp">' + WA_SVG + "</a>" +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>';
  }

  /* ---------------- Connect With Us (social cards) ---------------- */

  function renderConnect() {
    const grid = document.getElementById("connectGrid");
    if (!grid) return;
    const data = social && typeof social === "object" ? social : {};
    const items = [];

    // Instagram
    const ig = data.instagram && data.instagram.url ? data.instagram : null;
    items.push({
      name: "Instagram",
      href: ig ? ig.url : "https://www.instagram.com/",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>',
      cls: "ig"
    });

    // WhatsApp
    items.push({
      name: "WhatsApp",
      href: "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hello Laljibhai, I would like to know more about your tamarind products."),
      icon: WA_SVG,
      cls: "wa"
    });

    // Facebook
    const fb = data.facebook && data.facebook.url ? data.facebook : null;
    items.push({
      name: "Facebook",
      href: fb ? fb.url : "https://www.facebook.com/",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.6 1.6-1.6h1.3V4.8c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9V11H8v3h2.4v7h3.1z" fill="currentColor"/></svg>',
      cls: "fb"
    });

    // Gmail
    items.push({
      name: "Gmail",
      href: "mailto:" + EMAIL,
      icon: MAIL_SVG,
      cls: "mail"
    });

    grid.dataset.count = String(items.length);
    grid.innerHTML = items.map(function (item) {
      return '<a class="social-logo" href="' + esc(item.href) + '" target="_blank" rel="noopener" aria-label="' + esc(item.name) + '" title="' + esc(item.name) + '">' +
        '<span class="social-logo-ic ' + item.cls + '">' + item.icon + '</span>' +
        '</a>';
    }).join("");
  }

  /* ---------------- cart ---------------- */

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem("laljiCart") || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(function (i) { return i && Number.isFinite(Number(i.id)) && Number(i.qty) > 0; })
        .map(function (i) { return { id: Number(i.id), qty: Math.max(1, Math.floor(Number(i.qty))) }; });
    } catch (err) {
      return [];
    }
  }

  function persistCart() {
    try {
      localStorage.setItem("laljiCart", JSON.stringify(cart));
    } catch (err) {}
  }

  function saveCart() {
    persistCart();
    updateCount();
    renderCart();
  }

  function updateCount() {
    const el = document.getElementById("cartCount");
    if (el) el.textContent = cart.reduce(function (sum, i) { return sum + i.qty; }, 0);
  }

  function addToCart(id) {
    const product = products.find(function (p) { return Number(p.id) === Number(id); });
    if (!product) return;
    if (!product.price) {
      waEnquire(id);
      return;
    }
    const pid = Number(product.id);
    const existing = cart.find(function (i) { return i.id === pid; });
    if (existing) existing.qty += 1;
    else cart.push({ id: pid, qty: 1 });
    saveCart();
    toast("\u2705 " + product.name + " added to cart");
  }

  function changeQty(id, delta) {
    const pid = Number(id);
    const item = cart.find(function (i) { return i.id === pid; });
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(function (i) { return i.id !== pid; });
    saveCart();
  }

  function removeItem(id) {
    const pid = Number(id);
    cart = cart.filter(function (i) { return i.id !== pid; });
    saveCart();
  }

  function renderCart() {
    const box = document.getElementById("cartItems");
    if (!box) return;

    if (!cart.length) {
      box.innerHTML =
        '<div class="empty"><span class="big">\uD83C\uDF30</span>Your cart is empty.<br>Add tamarind packets — your WhatsApp order will be ready in a minute!</div>';
    } else {
      box.innerHTML = cart
        .map(function (item) {
          const p = products.find(function (x) { return Number(x.id) === item.id; });
          if (!p) return "";
          return (
            '<div class="citem"><img src="' + esc(p.img) + '" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '" alt="">' +
            '<div style="flex:1"><b>' + esc(p.name) + "</b>" +
            '<span class="cp">' + fmt(p.price) + " \u00D7 " + item.qty + " = " + formatMoney(Number(p.price || 0) * item.qty) + "</span>" +
            '<div class="qty"><button type="button" onclick="changeQty(' + Number(p.id) + ',-1)" aria-label="Decrease quantity">\u2212</button><b>' + item.qty +
            '</b><button type="button" onclick="changeQty(' + Number(p.id) + ',1)" aria-label="Increase quantity">+</button>' +
            '<button class="rm" type="button" onclick="removeItem(' + Number(p.id) + ')">Remove</button></div></div></div>'
          );
        })
        .join("");
    }

    const total = cart.reduce(function (sum, item) {
      const p = products.find(function (x) { return Number(x.id) === item.id; });
      return p && p.price ? sum + Number(p.price) * item.qty : sum;
    }, 0);

    const sub = document.getElementById("subTotal");
    const grand = document.getElementById("grandTotal");
    if (sub) sub.textContent = formatMoney(total);
    if (grand) grand.textContent = formatMoney(total);
  }

  function openCart() {
    const drawer = document.getElementById("drawer");
    const overlay = document.getElementById("overlay");
    if (drawer) drawer.classList.add("open");
    if (overlay) overlay.classList.add("open");
  }

  function closeAll() {
    ["drawer", "overlay", "modal", "photoModal"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove("open");
    });
  }

  /* ---------------- WhatsApp actions ---------------- */

  function waEnquire(id) {
    const product = products.find(function (p) { return Number(p.id) === Number(id); });
    if (!product) return;
    const msg =
      'Hello Laljibhai, I would like information about "' + product.name + '" (' + fmt(product.price) +
      (product.per ? " \u00B7 " + product.per : "") + "). Please share the rate and delivery details.";
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
  }

  function checkoutWA() {
    if (!cart.length) {
      toast("Please add something to your cart first \uD83C\uDF30");
      return;
    }
    const lines = cart.map(function (item) {
      const p = products.find(function (x) { return Number(x.id) === item.id; });
      return "\u2022 " + p.name + " \u00D7 " + item.qty + " = " + formatMoney(Number(p.price || 0) * item.qty);
    });
    const total = cart.reduce(function (sum, item) {
      const p = products.find(function (x) { return Number(x.id) === item.id; });
      return sum + Number(p.price || 0) * item.qty;
    }, 0);
    const msg =
      "Hello Lalji Laxmidas Bhanushali, I would like to place an order:\n\n" + lines.join("\n") +
      "\n\nTotal: " + formatMoney(total) +
      "\n\nMy name: \nMy city/address: \nPlease share delivery and payment details.";
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
  }

  /* ---------------- product modal + photo modal ---------------- */

  function openModal(id) {
    const product = products.find(function (p) { return Number(p.id) === Number(id); });
    if (!product) return;
    const setText = function (elId, text) {
      const el = document.getElementById(elId);
      if (el) el.textContent = text;
    };
    const mImg = document.getElementById("mImg");
    if (mImg) {
      mImg.src = product.img;
      mImg.alt = product.name;
    }
          setText("mCat", product.badge || "Lalji Bhanushali");
    setText("mName", product.name);
    setText("mDesc", product.desc || "");
    const metaBox = document.getElementById("mMeta");
    if (metaBox) {
      metaBox.innerHTML = (Array.isArray(product.meta) ? product.meta : [])
        .map(function (m) { return "<span>" + esc(m) + "</span>"; })
        .join("");
    }
    setText("mPrice", fmt(product.price));
    setText("mMrp", product.mrp ? fmt(product.mrp) : "");
    setText("mPer", product.per || "");

    const addBtn = document.getElementById("mAdd");
    if (addBtn) {
      addBtn.textContent = product.price ? "Add to Cart" : "Get Quote on WhatsApp";
      addBtn.onclick = function () {
        if (product.price) {
          addToCart(product.id);
          closeAll();
          openCart();
        } else {
          waEnquire(product.id);
        }
      };
    }
    const waBtn = document.getElementById("mWA");
    if (waBtn) waBtn.onclick = function () { waEnquire(product.id); };
    const modal = document.getElementById("modal");
    if (modal) modal.classList.add("open");
  }

  function openPhoto(src, caption) {
    const img = document.getElementById("phImg");
    const cap = document.getElementById("phCap");
    const modal = document.getElementById("photoModal");
    if (!img || !modal) return;
    img.src = src;
    img.alt = caption || "";
    if (cap) cap.textContent = caption || "";
    modal.classList.add("open");
  }

  /* ---------------- forms (WhatsApp) ---------------- */

  function formValue(id) {
    const el = document.getElementById(id);
    return el ? String(el.value).trim() : "";
  }

  function submitQuote(event) {
    event.preventDefault();
    const msg =
      "Hello Laljibhai, I would like a bulk/export quote:\n\n" +
      "Name: " + formValue("qName") + "\n" +
      "Phone: " + formValue("qPhone") + "\n" +
      "Product: " + formValue("qProduct") + "\n" +
      "Quantity: " + (formValue("qQty") || "-") + "\n" +
      "Packing: " + formValue("qPack") + "\n" +
      "Destination: " + (formValue("qDest") || "-") + "\n" +
      "Note: " + (formValue("qMsg") || "-");
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
    toast("\u2705 WhatsApp is open — just press send!");
  }

  function submitContact(event) {
    event.preventDefault();
    const msg =
      "Hello Laljibhai, I have an enquiry:\n\n" +
      "Name: " + formValue("cName") + "\n" +
      "Phone: " + formValue("cPhone") + "\n" +
      "Message: " + formValue("cMsg");
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
    toast("\u2705 WhatsApp is open — just press send!");
  }

  function populateQuoteProducts() {
    const select = document.getElementById("qProduct");
    if (!select) return;
    select.innerHTML =
      products.map(function (p) { return "<option>" + esc(p.name) + "</option>"; }).join("") +
      "<option>Other / Mixed requirement</option>";
  }

  /* ---------------- data loading ---------------- */

  function loadData() {
    if (!dataPromise) {
      dataPromise = fetch("/api/data", { cache: "no-store" })
        .then(function (res) {
          if (!res.ok) throw new Error("Data request failed (" + res.status + ")");
          return res.json();
        })
        .then(function (data) {
          categories = Array.isArray(data.categories) ? data.categories : [];
          products = Array.isArray(data.products) ? data.products : [];
          social = data.social && typeof data.social === "object" ? data.social : {};
          cart = cart.filter(function (item) {
            return products.some(function (p) { return Number(p.id) === item.id; });
          });
          persistCart();
          updateCount();
          renderCart();
          renderConnect();
          populateQuoteProducts();
          document.dispatchEvent(new CustomEvent("app:ready", { detail: { categories: categories, products: products } }));
          return { categories: categories, products: products };
        })
        .catch(function (err) {
          console.error("Data load error:", err);
          dataPromise = null;
          document.dispatchEvent(new CustomEvent("app:error", { detail: { message: "Products load nahi ho paye. Page refresh karein." } }));
          throw err;
        });
    }
    return dataPromise;
  }

  /* ---------------- motion & polish ---------------- */

  function initEffects() {
    const reduce = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // Top scroll progress bar
    const prog = document.createElement("div");
    prog.id = "scrollProg";
    prog.setAttribute("aria-hidden", "true");
    prog.innerHTML = "<span></span>";
    document.body.appendChild(prog);
    const progBar = prog.firstChild;

    // Back to top button
    const backtop = document.createElement("button");
    backtop.className = "backtop";
    backtop.type = "button";
    backtop.setAttribute("aria-label", "Back to top");
    backtop.title = "Back to top";
    backtop.innerHTML = "\u2191";
    backtop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
    document.body.appendChild(backtop);

    const header = document.getElementById("siteHeader");
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        const doc = document.documentElement;
        const max = Math.max(1, (doc.scrollHeight || 0) - window.innerHeight);
        const y = window.scrollY || doc.scrollTop || 0;
        progBar.style.transform = "scaleX(" + Math.min(1, Math.max(0, y / max)).toFixed(4) + ")";
        if (header) header.classList.toggle("is-stuck", y > 8);
        backtop.classList.toggle("show", y > 560);
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    // 3D tilt on contact cards: follows the mouse pointer (desktop only)
    if (!reduce && window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const TILT_SELECTOR = ".ccard";
      document.addEventListener("pointermove", function (event) {
        const card = event.target && event.target.closest ? event.target.closest(TILT_SELECTOR) : null;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--ry", (px * 12).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-py * 12).toFixed(2) + "deg");
        card.classList.add("is-tilt");
      }, { passive: true });
      document.addEventListener("pointerout", function (event) {
        const card = event.target && event.target.closest ? event.target.closest(TILT_SELECTOR) : null;
        if (!card) return;
        if (event.relatedTarget && card.contains(event.relatedTarget)) return;
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
        card.classList.remove("is-tilt");
      }, { passive: true });
    }

    // Scroll reveal for sections and cards (also for content added later)
    if (reduce || !("IntersectionObserver" in window)) return;

    const REVEAL_SELECTORS = [
      ".sec-head",
      ".cat",
      ".card",
      ".stat",
      ".step",
      ".ccard",
      ".gal figure",
      ".faq details",
      ".ctaband",
      ".quoteform",
      ".packtable",
      ".aboutimg",
      ".aboutgrid > div",
      ".connect-head"
    ].join(",");

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    function scanReveals() {
      let nodes;
      try {
        nodes = document.querySelectorAll(REVEAL_SELECTORS);
      } catch (err) {
        return;
      }
      Array.prototype.forEach.call(nodes, function (el, i) {
        if (el.classList.contains("reveal")) return;
        if (el.closest && el.closest("[hidden], .film, #siteUi, .modal, .drawer")) return;
        el.classList.add("reveal");
        el.style.transitionDelay = (i % 6) * 60 + "ms";
        io.observe(el);
      });
    }

    let scanTimer = 0;
    function scheduleScan() {
      clearTimeout(scanTimer);
      scanTimer = setTimeout(scanReveals, 90);
    }
    if ("MutationObserver" in window) {
      new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener("app:ready", scheduleScan);
    scanReveals();
  }

  /* ---------------- bootstrap ---------------- */

  function init() {
    cart = loadCart();
    renderShell();
    updateCount();
    renderCart();
    initEffects();
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeAll();
    });
    loadData().catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* Globals used by inline handlers in generated HTML */
  window.openCart = openCart;
  window.closeAll = closeAll;
  window.addToCart = addToCart;
  window.changeQty = changeQty;
  window.removeItem = removeItem;
  window.checkoutWA = checkoutWA;
  window.waEnquire = waEnquire;
  window.openModal = openModal;
  window.openPhoto = openPhoto;
  window.submitQuote = submitQuote;
  window.submitContact = submitContact;
  window.toast = toast;

  window.App = {
    WA: WA,
    EMAIL: EMAIL,
    PHONE_DISPLAY: PHONE_DISPLAY,
    FALLBACK_IMG: FALLBACK_IMG,
    esc: esc,
    fmt: fmt,
    formatMoney: formatMoney,
    loadData: loadData,
    productCardHTML: productCardHTML,
    catLabel: catLabel,
    getProducts: function () { return products; },
    getCategories: function () { return categories; }
  };
})();
