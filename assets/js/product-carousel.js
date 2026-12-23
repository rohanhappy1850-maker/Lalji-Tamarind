/* ProductCarousel — 3D coverflow product carousel, vanilla JS (no plugins).
   Usage:
   ProductCarousel.mount(hostElement, {
     items: [{ id, name, img, price, per, catLabel }],
     autoplay: 2000,
     fallbackImg: "",
     formatPrice: fn(price, item),
     onSelect: fn(item, index)
   }); */
(function () {
  "use strict";

  function mount(host, options) {
    const opts = Object.assign(
      {
        items: [],
        autoplay: 2000,
        fallbackImg: "",
        label: "Product carousel",
        formatPrice: function (price) {
          return price ? "\u20B9" + price.toLocaleString("en-IN") : "Ask rate";
        },
        onSelect: null
      },
      options || {}
    );

    if (!host) return function () {};
    const items = (opts.items || []).filter(Boolean);
    host.classList.add("pc3d");
    host.innerHTML = "";
    if (!items.length) {
      host.innerHTML = '<div class="pc3d-empty">No products available</div>';
      return function () {};
    }

    let index = 0;
    let paused = false;
    let visible = true;
    let autoTimer = 0;
    let suppressClick = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function make(tag, className) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      return node;
    }

    const stage = make("div", "pc3d-stage");
    const prevBtn = make("button", "pc3d-arrow prev");
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label", "Previous product");
    prevBtn.innerHTML = "&#8249;";

    const nextBtn = make("button", "pc3d-arrow next");
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Next product");
    nextBtn.innerHTML = "&#8250;";

    const viewport = make("div", "pc3d-viewport");
    viewport.tabIndex = 0;
    viewport.setAttribute("role", "group");
    viewport.setAttribute("aria-roledescription", "carousel");
    viewport.setAttribute("aria-label", opts.label);

    const deck = make("div", "pc3d-deck");
    viewport.appendChild(deck);
    stage.appendChild(viewport);
    host.appendChild(stage);

    const controls = make("div", "pc3d-controls");
    const dotsWrap = make("div", "pc3d-dots");
    controls.appendChild(prevBtn);
    controls.appendChild(dotsWrap);
    controls.appendChild(nextBtn);
    host.appendChild(controls);

    const cards = items.map(function (item, i) {
      const card = make("article", "pc3d-card");
      card.dataset.i = String(i);
      card.setAttribute("aria-label", item.name || "Product");

      const media = make("div", "pc3d-media");
      const img = document.createElement("img");
      let failed = false;
      img.alt = item.name || "";
      img.loading = i < 4 ? "eager" : "lazy";
      img.decoding = "async";
      img.draggable = false;
      img.addEventListener("error", function () {
        if (!failed && opts.fallbackImg) {
          failed = true;
          img.src = opts.fallbackImg;
        }
      });
      img.src = item.img;
      media.appendChild(img);

      const price = make("span", "pc3d-price");
      price.textContent = opts.formatPrice(item.price, item);

      const info = make("div", "pc3d-info");
      const cat = make("span", "pc3d-cat");
      cat.textContent = item.catLabel || "";
      const name = make("b", "pc3d-name");
      name.textContent = item.name || "";
      const sub = make("span", "pc3d-sub");
      sub.textContent = item.per || "";
      info.appendChild(cat);
      info.appendChild(name);
      info.appendChild(sub);

      card.appendChild(media);
      card.appendChild(price);
      card.appendChild(info);
      card.addEventListener("click", function () {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        if (i === index) {
          if (opts.onSelect) opts.onSelect(item, index);
        } else {
          goTo(i, true);
        }
      });
      deck.appendChild(card);
      return card;
    });

    const dots = items.map(function (item, i) {
      const dot = make("button", "pc3d-dot");
      dot.type = "button";
      dot.setAttribute("aria-label", "Show " + (item.name || "product " + (i + 1)));
      dot.addEventListener("click", function () {
        goTo(i, true);
      });
      dotsWrap.appendChild(dot);
      return dot;
    });

    function layout() {
      const n = items.length;
      cards.forEach(function (card, i) {
        let d = i - index;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        card.dataset.pos = d >= -2 && d <= 2 ? String(d) : "out";
        card.setAttribute("aria-hidden", d === 0 ? "false" : "true");
        card.tabIndex = d === 0 ? 0 : -1;
      });
      dots.forEach(function (dot, i) {
        const active = i === index;
        dot.classList.toggle("active", active);
        if (active) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    function goTo(i, user) {
      const n = items.length;
      index = ((i % n) + n) % n;
      layout();
      if (user) startAuto();
    }

    function step(delta) {
      goTo(index + delta, true);
    }

    function isInView() {
      const r = host.getBoundingClientRect();
      const vh = window.innerHeight || 0;
      const vw = window.innerWidth || 0;
      return r.bottom > 40 && r.top < vh - 40 && r.right > 0 && r.left < vw;
    }

    function canAuto() {
      return (
        opts.autoplay > 0 &&
        (visible || isInView()) &&
        !paused &&
        !document.hidden &&
        !reduceMotion.matches &&
        items.length > 2
      );
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = 0;
      }
    }

    function startAuto() {
      stopAuto();
      if (!canAuto()) return;
      autoTimer = window.setInterval(function () {
        if (canAuto()) goTo(index + 1, false);
      }, opts.autoplay);
    }

    prevBtn.addEventListener("click", function () {
      step(-1);
    });
    nextBtn.addEventListener("click", function () {
      step(1);
    });

    // Pause while the mouse is over the stage or a control has focus.
    // (Ignore touch pointerenter/leave to avoid stuck-paused state on mobile.)
    stage.addEventListener("pointerenter", function (event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      paused = true;
      stopAuto();
    });
    stage.addEventListener("pointerleave", function (event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      paused = false;
      startAuto();
    });
    stage.addEventListener("focusin", function () {
      if (lastPointerType === "touch") return;
      paused = true;
      stopAuto();
    });
    stage.addEventListener("focusout", function (event) {
      if (!stage.contains(event.relatedTarget)) {
        paused = false;
        startAuto();
      }
    });

    // Keyboard support.
    viewport.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (opts.onSelect) opts.onSelect(items[index], index);
      }
    });

    // Swipe / drag support.
    let startX = 0;
    let startY = 0;
    let dragging = false;
    let pointerId = null;
    let lastPointerType = "";

    viewport.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      lastPointerType = event.pointerType || "";
      startX = event.clientX;
      startY = event.clientY;
      dragging = false;
      pointerId = event.pointerId;
      try {
        viewport.setPointerCapture(pointerId);
      } catch (err) {}
    });

    viewport.addEventListener("pointermove", function (event) {
      if (pointerId === null || event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!dragging && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
        dragging = true;
      }
      if (dragging) {
        event.preventDefault();
        if (dx > 60) {
          step(-1);
          startX = event.clientX;
          startY = event.clientY;
        } else if (dx < -60) {
          step(1);
          startX = event.clientX;
          startY = event.clientY;
        }
      }
    });

    // Mouse wheel / trackpad horizontal scroll support.
    let wheelLock = 0;
    viewport.addEventListener("wheel", function (event) {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : (event.shiftKey ? event.deltaY : 0);
      if (!delta) return;
      event.preventDefault();
      const now = Date.now();
      if (now - wheelLock < 220) return;
      if (Math.abs(delta) < 10) return;
      wheelLock = now;
      step(delta > 0 ? 1 : -1);
    }, { passive: false });

    function endDrag(event) {
      if (pointerId === null || (event && event.pointerId !== pointerId)) return;
      try {
        viewport.releasePointerCapture(pointerId);
      } catch (err) {}
      pointerId = null;
      if (dragging) {
        suppressClick = true;
        window.setTimeout(function () {
          suppressClick = false;
        }, 0);
      }
      dragging = false;
      // Resume autoplay after touch interaction (prevents stuck-paused on mobile).
      if (event && event.pointerType && event.pointerType !== "mouse") {
        paused = false;
        startAuto();
      }
    }

    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);

    // Autoplay only while the carousel is on screen.
    let observer = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
          startAuto();
        },
        { threshold: 0.25 }
      );
      observer.observe(host);
    }

    function onVisibility() {
      startAuto();
    }
    document.addEventListener("visibilitychange", onVisibility);
    if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", startAuto);
    else if (reduceMotion.addListener) reduceMotion.addListener(startAuto);

    layout();
    startAuto();

    return function destroy() {
      stopAuto();
      if (observer) observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      if (reduceMotion.removeEventListener) reduceMotion.removeEventListener("change", startAuto);
      else if (reduceMotion.removeListener) reduceMotion.removeListener(startAuto);
      host.innerHTML = "";
      host.classList.remove("pc3d");
    };
  }

  window.ProductCarousel = { mount: mount };
})();
