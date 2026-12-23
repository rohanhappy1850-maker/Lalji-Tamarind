/* Shop page: category filter chips (from admin-managed categories), search, sort and product grid. */
(function () {
  "use strict";

  let products = [];
  let categories = [];
  let filter = "all";

  const grid = document.getElementById("grid");
  const noResult = document.getElementById("noResult");
  const chipRow = document.getElementById("chipRow");
  const searchBox = document.getElementById("searchBox");
  const sortSel = document.getElementById("sortSel");
  const shopTitle = document.getElementById("shopTitle");
  const shopSub = document.getElementById("shopSub");

  if (!grid) return;

  function activeCategory() {
    return categories.find(function (c) { return c.id === filter; }) || null;
  }

  function updateHeading() {
    const cat = activeCategory();
    if (shopTitle) shopTitle.textContent = cat ? cat.name : "All Tamarind Products";
    if (shopSub) {
      shopSub.textContent = cat ? (cat.desc || '') : '';
      shopSub.style.display = shopSub.textContent ? '' : 'none';
    }
  }

  function setActiveChip() {
    if (!chipRow) return;
    chipRow.querySelectorAll(".chip").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.f === filter);
    });
  }

  function render() {
    const q = (searchBox && searchBox.value ? searchBox.value : "").trim().toLowerCase();
    const sort = sortSel ? sortSel.value : "pop";
    const esc = App.esc;

    let list = products.filter(function (p) {
      if (filter !== "all" && p.cat !== filter) return false;
      if (!q) return true;
      const haystack = [p.name, p.desc || "", (p.meta || []).join(" "), App.catLabel(p)].join(" ").toLowerCase();
      return haystack.indexOf(q) !== -1;
    });

    if (sort === "low") {
      list = list.slice().sort(function (a, b) {
        return (a.price == null ? Infinity : Number(a.price)) - (b.price == null ? Infinity : Number(b.price));
      });
    } else if (sort === "high") {
      list = list.slice().sort(function (a, b) {
        return (b.price == null ? -Infinity : Number(b.price)) - (a.price == null ? -Infinity : Number(a.price));
      });
    }

    if (noResult) noResult.style.display = list.length ? "none" : "block";
    grid.innerHTML = list.length
      ? list.map(function (p) { return App.productCardHTML(p); }).join("")
      : "";
    if (!list.length && noResult) {
      noResult.innerHTML =
        'No product found' + (q ? ' for "<b>' + esc(q) + '</b>"' : "") +
        ' in this category. Try a different search or ask us on WhatsApp — <a href="https://wa.me/' + App.WA +
        '" target="_blank" rel="noopener" style="font-weight:700;color:var(--maroon)">' + App.PHONE_DISPLAY + "</a>";
    }
  }

  function buildChips() {
    if (!chipRow) return;
    const esc = App.esc;
    const all = [{ id: "all", name: "All Products" }].concat(categories);
    chipRow.innerHTML = all
      .map(function (c) {
        return '<button type="button" class="chip" data-f="' + esc(c.id) + '">' + esc(c.name) + "</button>";
      })
      .join("");
    chipRow.querySelectorAll(".chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filter = btn.dataset.f;
        setActiveChip();
        updateHeading();
        try {
          const url = new URL(window.location.href);
          if (filter === "all") url.searchParams.delete("cat");
          else url.searchParams.set("cat", filter);
          history.replaceState(null, "", url.pathname + (url.search ? url.search : ""));
        } catch (err) {}
        render();
      });
    });
  }

  document.addEventListener("app:ready", function (event) {
    products = event.detail.products || [];
    categories = event.detail.categories || [];

    const params = new URLSearchParams(window.location.search);
    const want = params.get("cat");
    filter = want && categories.some(function (c) { return c.id === want; }) ? want : "all";

    buildChips();
    setActiveChip();
    updateHeading();
    render();
  });

  document.addEventListener("app:error", function (event) {
    const message = (event.detail && event.detail.message) || "Products load nahi ho paye. Page refresh karein.";
    grid.innerHTML = '<div class="cat-empty" style="grid-column:1/-1">' + App.esc(message) + "</div>";
  });

  if (searchBox) searchBox.addEventListener("input", render);
  if (sortSel) sortSel.addEventListener("change", render);
})();
