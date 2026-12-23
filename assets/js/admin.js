/* Vendor admin panel: login, category management (add/edit/delete) and product management. */
(function () {
  "use strict";

  const $ = function (id) { return document.getElementById(id); };
  const FALLBACK = "images/07-alrayian-packets.jpg";
  const SOCIAL_PLATFORMS = [
    { key: "instagram", label: "Instagram" },
    { key: "facebook", label: "Facebook" },
    { key: "youtube", label: "YouTube" },
    { key: "twitter", label: "X (Twitter)" }
  ];

  let state = { categories: [], products: [], social: {} };
  let editingCatId = null;
  let editingProdId = null;
  let catImagePath = "";
  let prodImagePath = "";
  let catUploading = false;
  let prodUploading = false;
  let toastTimer = 0;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function fmt(n) {
    return n ? "\u20B9" + Number(n).toLocaleString("en-IN") : "Rate on request";
  }

  function toast(msg) {
    const el = $("adminToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2800);
  }

  async function api(path, options) {
    const opts = Object.assign({ credentials: "same-origin", headers: {} }, options || {});
    if (opts.body !== undefined && typeof opts.body !== "string") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch (err) {
      throw new Error("Server se connect nahi ho paya. Kya server chal raha hai?");
    }
    let data = null;
    try { data = await res.json(); } catch (err) {}
    if (!res.ok) {
      const error = new Error((data && data.error) || "Request failed (" + res.status + ")");
      error.status = res.status;
      throw error;
    }
    return data || {};
  }

  /* ---------------- auth views ---------------- */

  function showLogin(message) {
    $("dashView").hidden = true;
    $("loginView").hidden = false;
    const err = $("loginError");
    err.textContent = message || "";
    const input = $("loginPassword");
    input.value = "";
    setTimeout(function () { input.focus(); }, 60);
  }

  function showDash() {
    $("loginView").hidden = true;
    $("dashView").hidden = false;
  }

  async function checkSession() {
    try {
      const session = await api("/api/admin/session");
      if (session.authenticated) {
        showDash();
        await refreshData();
      } else {
        showLogin("");
      }
    } catch (err) {
      showLogin(err.message || "Server error");
    }
  }

  async function refreshData() {
    try {
      const data = await api("/api/data");
      state.categories = Array.isArray(data.categories) ? data.categories : [];
      state.products = Array.isArray(data.products) ? data.products : [];
      state.social = data.social && typeof data.social === "object" && !Array.isArray(data.social) ? data.social : {};
      renderStats();
      renderCatTable();
      renderProdTable();
      populateCatSelect();
      renderSocialForm();
    } catch (err) {
      if (err.status === 401) return showLogin("Session expire ho gaya. Dobara login karein.");
      toast("❌ " + (err.message || "Data load failed"));
    }
  }

  /* ---------------- stats ---------------- */

  function renderStats() {
    $("statCats").textContent = state.categories.length;
    $("statProds").textContent = state.products.length;
    $("statActiveCats").textContent = state.categories.filter(function (c) {
      return state.products.some(function (p) { return p.cat === c.id; });
    }).length;
  }

  /* ---------------- categories table ---------------- */

  function catImage(cat) {
    if (cat.image) return cat.image;
    const first = state.products.find(function (p) { return p.cat === cat.id; });
    return (first && first.img) || FALLBACK;
  }

  function renderCatTable() {
    const tbody = $("catTableBody");
    if (!state.categories.length) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="aempty">Abhi koi category nahi hai. "＋ Add Category" se pehli category banayein.</div></td></tr>';
      return;
    }
    tbody.innerHTML = state.categories.map(function (cat) {
      const count = state.products.filter(function (p) { return p.cat === cat.id; }).length;
      return (
        "<tr>" +
        '<td><img class="thumb" src="' + esc(catImage(cat)) + '" alt="" onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'"></td>' +
        '<td><div class="tname">' + esc(cat.name) + '</div><div class="tsub">Label: ' + esc(cat.label || cat.name) + (cat.desc ? " · " + esc(cat.desc) : "") + "</div></td>" +
        '<td><span class="pill">' + esc(cat.id) + "</span></td>" +
        '<td><span class="pill ' + (count ? "green" : "") + '">' + count + " product" + (count === 1 ? "" : "s") + "</span></td>" +
        '<td><div class="actbtns">' +
        '<button class="abtn" type="button" data-act="edit" data-id="' + esc(cat.id) + '">Edit</button>' +
        '<button class="abtn danger" type="button" data-act="delete" data-id="' + esc(cat.id) + '">Delete</button>' +
        "</div></td></tr>"
      );
    }).join("");

    tbody.querySelectorAll("button[data-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.dataset.act === "edit") openCatModal(btn.dataset.id);
        else deleteCategory(btn.dataset.id);
      });
    });
  }

  function setPreview(elId, path, emptyText) {
    const el = $(elId);
    if (!el) return;
    if (path) el.innerHTML = '<img src="' + esc(path) + '" alt="Preview">';
    else el.textContent = emptyText;
  }

  function openModal(id) {
    $(id).classList.add("open");
  }

  function closeModal(id) {
    $(id).classList.remove("open");
  }

  function openCatModal(id) {
    editingCatId = id || null;
    const cat = id ? state.categories.find(function (c) { return c.id === id; }) : null;
    $("catModalTitle").textContent = cat ? "Edit Category" : "Add Category";
    $("catName").value = cat ? cat.name : "";
    $("catLabel").value = cat ? cat.label || "" : "";
    $("catDesc").value = cat ? cat.desc || "" : "";
    catImagePath = cat ? cat.image || "" : "";
    catUploading = false;
    $("catFile").value = "";
    $("catErr").textContent = "";
    $("catFileHint").textContent = "";
    setPreview("catPreview", catImagePath, "No image");
    openModal("catModal");
    setTimeout(function () { $("catName").focus(); }, 60);
  }

  async function deleteCategory(id) {
    const cat = state.categories.find(function (c) { return c.id === id; });
    if (!cat) return;
    if (!window.confirm('Category "' + cat.name + '" delete karein?')) return;
    try {
      await api("/api/admin/categories/" + encodeURIComponent(id), { method: "DELETE" });
      await refreshData();
      toast("✅ Category delete ho gayi");
    } catch (err) {
      if (err.status === 401) return showLogin("Session expire ho gaya. Dobara login karein.");
      window.alert(err.message || "Category delete nahi ho payi.");
    }
  }

  /* ---------------- products table ---------------- */

  function catNameById(id) {
    const cat = state.categories.find(function (c) { return c.id === id; });
    return cat ? cat.name : "—";
  }

  function renderProdTable() {
    const tbody = $("prodTableBody");
    if (!state.products.length) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="aempty">Abhi koi product nahi hai. "＋ Add Product" se product add karein.</div></td></tr>';
      return;
    }
    tbody.innerHTML = state.products.map(function (p) {
      return (
        "<tr>" +
        '<td><img class="thumb" src="' + esc(p.img) + '" alt="" onerror="this.onerror=null;this.src=\'' + FALLBACK + '\'"></td>' +
        '<td><div class="tname">' + esc(p.name) + "</div>" +
        (p.badge ? '<div class="tsub">Badge: ' + esc(p.badge) + "</div>" : "") + "</td>" +
        '<td><span class="pill">' + esc(catNameById(p.cat)) + "</span></td>" +
        "<td><b>" + fmt(p.price) + "</b>" + (p.per ? '<div class="tsub">' + esc(p.per) + "</div>" : "") + "</td>" +
        '<td><div class="actbtns">' +
        '<button class="abtn" type="button" data-act="edit" data-id="' + Number(p.id) + '">Edit</button>' +
        '<button class="abtn danger" type="button" data-act="delete" data-id="' + Number(p.id) + '">Delete</button>' +
        "</div></td></tr>"
      );
    }).join("");

    tbody.querySelectorAll("button[data-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.dataset.act === "edit") openProdModal(Number(btn.dataset.id));
        else deleteProduct(Number(btn.dataset.id));
      });
    });
  }

  function populateCatSelect() {
    const select = $("prodCat");
    if (!state.categories.length) {
      select.innerHTML = '<option value="">— Pehle category add karein —</option>';
      return;
    }
    const current = select.value;
    select.innerHTML = state.categories.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.name) + "</option>";
    }).join("");
    if (current && state.categories.some(function (c) { return c.id === current; })) select.value = current;
  }

  function openProdModal(id) {
    if (!state.categories.length) {
      toast("Pehle ek category add karein, phir product add karein.");
      return;
    }
    editingProdId = id || null;
    const p = id ? state.products.find(function (x) { return Number(x.id) === Number(id); }) : null;
    populateCatSelect();
    $("prodModalTitle").textContent = p ? "Edit Product" : "Add Product";
    $("prodName").value = p ? p.name : "";
    $("prodCat").value = p ? p.cat : state.categories[0].id;
    $("prodBadge").value = p ? p.badge || "" : "";
    $("prodPer").value = p ? p.per || "" : "";
    $("prodPrice").value = p && p.price != null ? p.price : "";
    $("prodMrp").value = p && p.mrp != null ? p.mrp : "";
    $("prodMeta").value = p && Array.isArray(p.meta) ? p.meta.join(", ") : "";
    $("prodDesc").value = p ? p.desc || "" : "";
    prodImagePath = p ? p.img || "" : "";
    prodUploading = false;
    $("prodFile").value = "";
    $("prodErr").textContent = "";
    $("prodFileHint").textContent = "";
    setPreview("prodPreview", prodImagePath, "No image");
    openModal("prodModal");
    setTimeout(function () { $("prodName").focus(); }, 60);
  }

  async function deleteProduct(id) {
    const p = state.products.find(function (x) { return Number(x.id) === Number(id); });
    if (!p) return;
    if (!window.confirm('Product "' + p.name + '" delete karein?')) return;
    try {
      await api("/api/admin/products/" + Number(id), { method: "DELETE" });
      await refreshData();
      toast("✅ Product delete ho gaya");
    } catch (err) {
      if (err.status === 401) return showLogin("Session expire ho gaya. Dobara login karein.");
      window.alert(err.message || "Product delete nahi ho paya.");
    }
  }

  /* ---------------- Connect With Us (social links) ---------------- */

  function socialInput(key, field) {
    return document.querySelector('[data-soc="' + key + '"][data-key="' + field + '"]');
  }

  function renderSocialForm() {
    SOCIAL_PLATFORMS.forEach(function (platform) {
      const entry = state.social && state.social[platform.key] ? state.social[platform.key] : {};
      const urlEl = socialInput(platform.key, "url");
      const handleEl = socialInput(platform.key, "handle");
      if (urlEl) urlEl.value = entry.url || "";
      if (handleEl) handleEl.value = entry.handle || "";
    });
    const err = $("socialErr");
    if (err) err.textContent = "";
  }

  /* ---------------- image upload ---------------- */

  function uploadImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error("File select karein."));
      if (file.size > 5 * 1024 * 1024) return reject(new Error("Image 5 MB se chhoti honi chahiye."));
      if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) return reject(new Error("Sirf PNG, JPG, WEBP ya GIF image chalegi."));
      const reader = new FileReader();
      reader.onload = function () {
        api("/api/admin/upload", { method: "POST", body: { filename: file.name, dataUrl: reader.result } })
          .then(function (out) { resolve(out.path); })
          .catch(reject);
      };
      reader.onerror = function () { reject(new Error("Image read nahi ho payi.")); };
      reader.readAsDataURL(file);
    });
  }

  async function handleFileUpload(file, previewId, hintId, setPath, setBusy) {
    const hint = $(hintId);
    hint.textContent = "Uploading…";
    setBusy(true);
    try {
      const path = await uploadImage(file);
      setPath(path);
      setPreview(previewId, path, "No image");
      hint.textContent = "✅ Image uploaded — ab form save karein.";
    } catch (err) {
      hint.textContent = "❌ " + (err.message || "Upload failed");
      if (err.status === 401) showLogin("Session expire ho gaya. Dobara login karein.");
    } finally {
      setBusy(false);
    }
  }

  /* ---------------- event bindings ---------------- */

  $("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const err = $("loginError");
    err.textContent = "";
    const password = $("loginPassword").value;
    if (!password) { err.textContent = "Password likhein."; return; }
    const btn = $("loginBtn");
    btn.disabled = true;
    try {
      await api("/api/admin/login", { method: "POST", body: { password: password } });
      $("loginPassword").value = "";
      showDash();
      await refreshData();
      toast("✅ Welcome back!");
    } catch (ex) {
      err.textContent = ex.message || "Login failed";
    } finally {
      btn.disabled = false;
    }
  });

  $("logoutBtn").addEventListener("click", async function () {
    try { await api("/api/admin/logout", { method: "POST" }); } catch (err) {}
    showLogin("");
  });

  document.querySelectorAll(".admin-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".admin-tab").forEach(function (t) { t.classList.toggle("active", t === tab); });
      const which = tab.dataset.tab;
      $("catPanel").hidden = which !== "cats";
      $("prodPanel").hidden = which !== "prods";
      $("socialPanel").hidden = which !== "social";
    });
  });

  $("addCatBtn").addEventListener("click", function () { openCatModal(null); });
  $("addProdBtn").addEventListener("click", function () { openProdModal(null); });

  // Save Connect With Us social links
  $("socialForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const err = $("socialErr");
    err.textContent = "";
    const payload = {};
    for (let i = 0; i < SOCIAL_PLATFORMS.length; i += 1) {
      const platform = SOCIAL_PLATFORMS[i];
      const urlEl = socialInput(platform.key, "url");
      const handleEl = socialInput(platform.key, "handle");
      const url = urlEl ? urlEl.value.trim() : "";
      const handle = handleEl ? handleEl.value.trim() : "";
      if (!url && handle) {
        err.textContent = platform.label + " ka profile URL bhi daalein — sirf handle se link nahi ban sakta.";
        if (urlEl) urlEl.focus();
        return;
      }
      if (url && !/^https?:\/\/[^\s"'<>]+$/i.test(url)) {
        err.textContent = platform.label + " ka URL https:// se shuru hona chahiye (e.g. https://www.instagram.com/your-handle).";
        if (urlEl) urlEl.focus();
        return;
      }
      if (url) payload[platform.key] = { url: url, handle: handle };
    }
    const btn = $("saveSocialBtn");
    btn.disabled = true;
    try {
      const out = await api("/api/admin/social", { method: "PUT", body: payload });
      state.social = out.social && typeof out.social === "object" ? out.social : payload;
      renderSocialForm();
      toast("✅ Connect With Us links save ho gaye");
    } catch (ex) {
      if (ex.status === 401) return showLogin("Session expire ho gaya. Dobara login karein.");
      err.textContent = ex.message || "Social links save nahi ho paye.";
    } finally {
      btn.disabled = false;
    }
  });

  // Close modals via X / Cancel / backdrop
  document.querySelectorAll("[data-close]").forEach(function (el) {
    el.addEventListener("click", function () { closeModal(el.dataset.close); });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeModal("catModal");
      closeModal("prodModal");
    }
  });

  // Category image upload
  $("catFile").addEventListener("change", function () {
    const file = this.files && this.files[0];
    if (!file) return;
    handleFileUpload(file, "catPreview", "catFileHint", function (path) { catImagePath = path; }, function (busy) { catUploading = busy; });
  });

  // Product image upload
  $("prodFile").addEventListener("change", function () {
    const file = this.files && this.files[0];
    if (!file) return;
    handleFileUpload(file, "prodPreview", "prodFileHint", function (path) { prodImagePath = path; }, function (busy) { prodUploading = busy; });
  });

  // Save category
  $("catForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const err = $("catErr");
    err.textContent = "";
    if (catUploading) { err.textContent = "Image upload ho rahi hai, thoda rukein."; return; }
    const payload = {
      name: $("catName").value.trim(),
      label: $("catLabel").value.trim(),
      desc: $("catDesc").value.trim(),
      image: catImagePath
    };
    if (payload.name.length < 2) { err.textContent = "Category ka naam kam se kam 2 letters ka likhein."; return; }
    const btn = $("catSaveBtn");
    btn.disabled = true;
    try {
      if (editingCatId) {
        await api("/api/admin/categories/" + encodeURIComponent(editingCatId), { method: "PUT", body: payload });
      } else {
        await api("/api/admin/categories", { method: "POST", body: payload });
      }
      const wasEdit = Boolean(editingCatId);
      closeModal("catModal");
      await refreshData();
      toast(wasEdit ? "✅ Category update ho gayi" : "✅ Nayi category add ho gayi");
    } catch (ex) {
      if (ex.status === 401) return showLogin("Session expire ho gaya. Dobara login karein.");
      err.textContent = ex.message || "Category save nahi ho payi.";
    } finally {
      btn.disabled = false;
    }
  });

  // Save product
  $("prodForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const err = $("prodErr");
    err.textContent = "";
    if (prodUploading) { err.textContent = "Image upload ho rahi hai, thoda rukein."; return; }
    const payload = {
      name: $("prodName").value.trim(),
      cat: $("prodCat").value,
      badge: $("prodBadge").value.trim(),
      price: $("prodPrice").value.trim(),
      mrp: $("prodMrp").value.trim(),
      per: $("prodPer").value.trim(),
      meta: $("prodMeta").value,
      desc: $("prodDesc").value.trim(),
      img: prodImagePath
    };
    if (payload.name.length < 2) { err.textContent = "Product ka naam likhein."; return; }
    if (!payload.cat) { err.textContent = "Category select karein."; return; }
    if (!payload.img) { err.textContent = "Product image upload karein."; return; }
    const btn = $("prodSaveBtn");
    btn.disabled = true;
    try {
      if (editingProdId) {
        await api("/api/admin/products/" + Number(editingProdId), { method: "PUT", body: payload });
      } else {
        await api("/api/admin/products", { method: "POST", body: payload });
      }
      const wasEdit = Boolean(editingProdId);
      closeModal("prodModal");
      await refreshData();
      toast(wasEdit ? "✅ Product update ho gaya" : "✅ Naya product add ho gaya");
    } catch (ex) {
      if (ex.status === 401) return showLogin("Session expire ho gaya. Dobara login karein.");
      err.textContent = ex.message || "Product save nahi ho paya.";
    } finally {
      btn.disabled = false;
    }
  });

  checkSession();
})();
