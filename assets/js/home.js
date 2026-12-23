/* Home page: category tiles, 3D product carousel and popular products (all data from /api/data). */
(function () {
  "use strict";

  /* ---- Hero video: scroll-scrubbed (plays with scroll, not by itself) ---- */
  const heroVideo = document.getElementById("heroVideo");
  if (heroVideo) {
    heroVideo.removeAttribute("autoplay");
    heroVideo.pause();
    try { heroVideo.currentTime = 0; } catch (err) {}
  }

  /* ---- Scroll-film hero (Shiva Shivo inspired): chapter switching on scroll ---- */
  (function initFilm() {
    const track = document.getElementById("filmTrack");
    const stage = document.getElementById("filmStage");
    const chapters = Array.prototype.slice.call(document.querySelectorAll(".chapter[data-chapter]"));
    const ticks = Array.prototype.slice.call(document.querySelectorAll(".film__tick[data-goto]"));
    const pagerCount = document.getElementById("filmPagerCount");
    const pagerTitle = document.getElementById("filmPagerTitle");
    const bar = document.getElementById("filmBar");
    const cue = document.getElementById("filmCue");
    if (!track || !stage || !chapters.length) return;

    const total = chapters.length;
    const reduceMotion = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    function getProgress() {
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const trackH = track.offsetHeight || vh * 5.6;
      const totalScrollable = Math.max(1, trackH - vh);
      const scrolled = Math.min(totalScrollable, Math.max(0, -rect.top));
      return scrolled / totalScrollable;
    }

    function chapterForProgress(p) {
      const idx = Math.floor(p * total);
      return Math.max(0, Math.min(total - 1, idx));
    }

    let lastVideoSeek = -1;
    function syncVideo(p) {
      if (!heroVideo) return;
      const duration = heroVideo.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      // Keep the last frame visible at the very end.
      const target = Math.min(duration - 0.05, Math.max(0, p * duration));
      if (Math.abs(target - lastVideoSeek) < 0.04) return;
      lastVideoSeek = target;
      try { heroVideo.currentTime = target; } catch (err) {}
    }

    function render() {
      const p = getProgress();
      const active = chapterForProgress(p);
      chapters.forEach(function (chapter, i) {
        const on = i === active;
        chapter.hidden = !on;
        chapter.classList.toggle("is-active", on);
      });
      ticks.forEach(function (tick, i) {
        tick.classList.toggle("is-active", i === active);
        tick.classList.toggle("is-done", i < active);
        tick.setAttribute("aria-current", i === active ? "true" : "false");
      });
      if (pagerCount) pagerCount.textContent = (active + 1) + " / " + total;
      if (pagerTitle) pagerTitle.textContent = chapters[active].getAttribute("data-title") || "";
      if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      if (cue) cue.style.opacity = p > 0.88 ? "0" : "1";
      syncVideo(p);
    }

    ticks.forEach(function (tick) {
      tick.addEventListener("click", function () {
        const idx = Number(tick.getAttribute("data-goto"));
        if (!Number.isFinite(idx)) return;
        const vh = window.innerHeight || 1;
        const trackTop = track.getBoundingClientRect().top + window.scrollY;
        const trackH = track.offsetHeight;
        const totalScrollable = Math.max(1, trackH - vh);
        const targetP = (idx + 0.02) / total;
        const y = trackTop + targetP * totalScrollable;
        window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion ? "auto" : "smooth" });
      });
    });

    if (cue) {
      cue.addEventListener("click", function (event) {
        const href = cue.getAttribute("href") || "";
        if (href.charAt(0) !== "#") return;
        const target = document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
    }

    if (heroVideo) {
      heroVideo.addEventListener("loadedmetadata", function () {
        lastVideoSeek = -1;
        render();
      });
      // If metadata already loaded
      if (heroVideo.readyState >= 1) {
        lastVideoSeek = -1;
        render();
      }
    }

    render();
    window.addEventListener("scroll", render, { passive: true });
    window.addEventListener("resize", render);
  })();

  document.addEventListener("app:ready", function (event) {
    const categories = event.detail.categories || [];
    const products = event.detail.products || [];
    const esc = App.esc;
    const fallback = App.FALLBACK_IMG;

    /* ---- Category tiles ---- */
    const catsEl = document.getElementById("homeCategories");
    if (catsEl) {
      if (!categories.length) {
        catsEl.innerHTML = '<div class="cat-empty">Abhi koi category nahi hai. Vendor admin panel se categories add karein.</div>';
      } else {
        catsEl.innerHTML = categories
          .map(function (cat) {
            const count = products.filter(function (p) { return p.cat === cat.id; }).length;
            const first = products.find(function (p) { return p.cat === cat.id; });
            const img = cat.image || (first && first.img) || fallback;
            return (
              '<a class="cat" href="/shop?cat=' + encodeURIComponent(cat.id) + '">' +
              '<img src="' + esc(img) + '" alt="' + esc(cat.name) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + fallback + '\'">' +
              '<span class="catcount">' + count + " item" + (count === 1 ? "" : "s") + "</span>" +
              '<div class="catbody"><b>' + esc(cat.name) + '</b><span class="catdesc">' + esc(cat.desc || "") + "</span></div>" +
              "</a>"
            );
          })
          .join("");
      }
    }

    /* ---- 3D coverflow carousel ---- */
    const carouselHost = document.getElementById("productCarousel");
    if (carouselHost) {
      if (products.length && window.ProductCarousel) {
        const catMap = {};
        categories.forEach(function (c) { catMap[c.id] = c; });
        ProductCarousel.mount(carouselHost, {
          label: "Tamarind products",
          autoplay: 2000,
          fallbackImg: fallback,
          formatPrice: function (price) { return App.fmt(price); },
          onSelect: function (item) { openModal(item.id); },
          items: products.map(function (p) {
            const cat = catMap[p.cat];
            return {
              id: p.id,
              name: p.name,
              price: p.price,
              per: p.per,
              img: p.img,
              catLabel: cat ? cat.label || cat.name : "Tamarind"
            };
          })
        });
      } else {
        carouselHost.innerHTML = '<div class="pc3d-empty">No products yet. Add products from the vendor admin panel.</div>';
      }
    }

    /* ---- Popular products (first 3) ---- */
    const homeGrid = document.getElementById("homeProducts");
    if (homeGrid) {
      if (products.length) {
        homeGrid.innerHTML = products.slice(0, 3).map(function (p) { return App.productCardHTML(p); }).join("");
      } else {
        homeGrid.innerHTML = '<div class="cat-empty" style="grid-column:1/-1">No products yet. Add products from the vendor admin panel.</div>';
      }
    }

    /* ---- Stats band: count-up numbers ---- */
    (function () {
      const reduce = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      function countUp(el, target) {
        if (!el) return;
        const value = Math.max(0, Math.floor(Number(target) || 0));
        if (reduce || value <= 0) {
          el.textContent = String(value);
          return;
        }
        const duration = 950;
        const start = performance.now();
        function tick(now) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(value * eased));
          if (t < 1) window.requestAnimationFrame(tick);
        }
        window.requestAnimationFrame(tick);
      }
      countUp(document.getElementById("statProducts"), products.length);
      countUp(document.getElementById("statCategories"), categories.length);
    })();
  });

  document.addEventListener("app:error", function (event) {
    const message = (event.detail && event.detail.message) || "Products load nahi ho paye. Page refresh karein.";
    ["homeCategories", "homeProducts"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '<div class="cat-empty" style="grid-column:1/-1">' + App.esc(message) + "</div>";
    });
  });
})();
