/* =========================================================
   78port — interactions
   Vanilla JS, progressive enhancement, no dependencies.
   ========================================================= */
(() => {
  "use strict";

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Service worker ---------- */
  const canRegisterSW =
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1");

  if (canRegisterSW) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  /* ---------- Header state ---------- */
  const header = doc.getElementById("siteHeader");
  const progressBar = doc.getElementById("progressBar");

  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;

      if (header) header.classList.toggle("is-scrolled", y > 8);

      if (progressBar) {
        const max = doc.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(y / max, 1) : 0;
        progressBar.style.transform = `scaleX(${progress})`;
      }

      ticking = false;
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const burger = doc.getElementById("burger");
  const nav = doc.getElementById("nav");
  const main = doc.getElementById("main");
  const footer = doc.querySelector(".site-footer");

  const setMenu = (open) => {
    body.classList.toggle("menu-open", open);
    if (main) main.inert = open;
    if (footer) footer.inert = open;
    if (burger) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    }
    if (open && nav) {
      window.setTimeout(() => {
        if (!body.classList.contains("menu-open")) return;
        const firstLink = nav.querySelector("a");
        if (firstLink) firstLink.focus();
      }, 80);
    }
  };

  if (burger && nav) {
    burger.addEventListener("click", () => {
      setMenu(!body.classList.contains("menu-open"));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && body.classList.contains("menu-open")) {
        setMenu(false);
        burger.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860) setMenu(false);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = Array.from(doc.querySelectorAll(".reveal"));

  // Small stagger for siblings inside the same block.
  reveals.forEach((el) => {
    const siblings = Array.from(el.parentElement.children).filter((c) =>
      c.classList.contains("reveal")
    );
    const index = siblings.indexOf(el);
    if (index > 0) {
      el.style.setProperty("--delay", `${Math.min(index * 80, 320)}ms`);
    }
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    root.classList.add("js");
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
            // После reveal-анимации убираем stagger-задержку, чтобы hover
            // плашек плавно и без лага работал в обе стороны.
            const el = entry.target;
            setTimeout(() => el.style.removeProperty("--delay"), 1200);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    reveals.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Count-up stats ---------- */
  const counters = Array.from(doc.querySelectorAll(".count"));

  if (counters.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      counters.forEach((el) => {
        el.textContent = el.dataset.target || "0";
      });
    } else {
      const counterObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            counterObserver.unobserve(el);
            const target = parseInt(el.dataset.target, 10) || 0;
            const duration = 900;
            const start = performance.now();
            const tick = (now) => {
              const t = Math.min((now - start) / duration, 1);
              const eased = 1 - Math.pow(1 - t, 3);
              el.textContent = String(Math.round(target * eased));
              if (t < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          });
        },
        { threshold: 0.6 }
      );
      counters.forEach((el) => counterObserver.observe(el));
    }
  }

  /* ---------- Spotlight hover ---------- */
  if (canHover && !reduceMotion) {
    doc.querySelectorAll(".spot").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      });
    });
  }

  /* ---------- Digital planet ---------- */
  const planetCanvas = doc.querySelector(".planet-canvas");

  if (planetCanvas && planetCanvas.getContext) {
    const ctx = planetCanvas.getContext("2d");
    const TAU = Math.PI * 2;

    const isDark = planetCanvas.dataset.planet === "dark";
    const PAL = isDark ? {
      glow: [[0, "rgba(255,255,255,0.13)"], [0.45, "rgba(157,153,255,0.08)"], [1, "rgba(255,255,255,0)"]],
      core: [[0, "rgba(255,255,255,1)"], [0.6, "rgba(247,246,243,0.98)"], [1, "rgba(236,235,232,0.97)"]],
      orange: "255,117,48",
      teal: "14,116,144",
      dark: "40,38,32",
      rim: [[0, "rgba(255,117,48,0.45)"], [0.5, "rgba(255,255,255,0.10)"], [1, "rgba(255,255,255,0.50)"]],
      scan: "rgba(255,117,48,0.6)",
      orbitA: "rgba(255,117,48,0.20)",
      orbitB: "rgba(157,153,255,0.16)",
      satA: "rgba(255,117,48,ALPHA)",
      satB: "rgba(157,153,255,ALPHA)",
    } : {
      glow: [[0, "rgba(255,122,47,0.12)"], [0.45, "rgba(91,75,214,0.06)"], [1, "rgba(243,242,237,0)"]],
      core: [[0, "rgba(255,255,255,1)"], [0.6, "rgba(247,246,243,0.98)"], [1, "rgba(236,235,232,0.97)"]],
      orange: "194,65,12",
      teal: "14,116,144",
      dark: "40,38,32",
      rim: [[0, "rgba(194,65,12,0.35)"], [0.5, "rgba(20,20,15,0.08)"], [1, "rgba(255,122,47,0.45)"]],
      scan: "rgba(255,122,47,0.6)",
      orbitA: "rgba(194,65,12,0.20)",
      orbitB: "rgba(91,75,214,0.16)",
      satA: "rgba(194,65,12,ALPHA)",
      satB: "rgba(91,75,214,ALPHA)",
    };

    const LAND = [
      [[107,77], [114.1,75.8], [109.4,74.2], [127,73.6], [131.3,70.8], [139.9,71.5], [139.1,72.4], [140.5,72.8], [169.6,68.7], [170.5,70.1], [175.7,69.9], [180,69], [180,65], [177.4,64.6], [179.2,62.3], [170.3,59.9], [163.5,59.9], [162,58.2], [163.2,57.6], [162.1,54.9], [156.8,51], [155.9,56.8], [164.5,62.6], [160.1,60.5], [156.7,61.4], [154.2,59.8], [155,59.1], [142.2,59], [135.1,54.7], [139.9,54.2], [141.4,52.2], [138.2,46.3], [127.5,39.8], [129.1,35.1], [126.5,34.4], [125.3,39.6], [121.1,38.9], [121.6,40.9], [118,39.2], [118.9,37.4], [122.4,37.5], [119.2,34.9], [121.9,31.7], [121.7,28.2], [115.9,22.8], [110.4,20.3], [108.5,21.7], [105.9,19.8], [109.3,13.4], [109.2,11.7], [105.2,8.6], [100.1,13.4], [99.2,9.2], [103,5.5], [104.2,1.3], [101.4,2.8], [98.3,7.8], [97.2,16.9], [94.2,16], [91.4,22.8], [87,21.5], [80.3,15.9], [79.9,10.4], [77.5,8], [72.6,21.4], [70.5,20.9], [66.4,25.4], [57.4,25.7], [56.5,27.1], [51.5,27.9], [50.1,30.1], [48,30], [51.8,24], [56.4,26.4], [56.8,24.2], [59.8,22.3], [55.3,17.2], [43.5,12.6], [42.6,16.8], [34.9,29.5], [33.9,27.6], [32.4,29.9], [37.5,18.6], [42.7,11.7], [44.6,10.4], [51.1,12], [51,10.6], [47.7,4.2], [39.2,-4.7], [40.8,-14.7], [34.8,-19.8], [35.6,-23.7], [32.6,-25.7], [32.2,-28.8], [25.8,-33.9], [18.4,-34.1], [11.8,-18.1], [13.7,-10.7], [8.8,-1.1], [9.4,3.7], [5.9,4.3], [4.3,6.3], [-9,4.8], [-16.6,12.2], [-17,21.9], [-5.9,35.8], [9.5,37.4], [11.1,36.9], [10.3,33.8], [19.1,30.3], [21.5,32.8], [33.8,31], [36.2,36.7], [27.6,36.7], [26.2,39.5], [33.5,42], [38.3,40.9], [41.7,42], [36.7,45.2], [39.1,47.3], [35,46.3], [36.3,45.1], [33.9,44.4], [32.5,45.3], [33.3,46.1], [30.7,46.6], [27.7,42.6], [28.8,41.1], [22.6,40.3], [24,37.7], [22.5,36.4], [19.5,41.7], [13.1,45.7], [12.6,44.1], [18.5,40.2], [16.9,40.4], [16.1,38], [15.4,40], [8.9,44.4], [3.1,43.1], [-2.1,36.7], [-8.9,36.9], [-9.4,43], [-1.4,44], [-1.2,46], [-4.6,48.7], [-1.6,48.6], [-1.9,49.8], [8.1,53.5], [8.5,57.1], [10.6,57.7], [9.7,55.5], [10.9,54], [19.7,54.4], [21.6,57.4], [24.1,57], [23.3,59.2], [29.1,60], [21.3,60.7], [21.5,63.2], [25.4,65.1], [22.2,65.7], [17.8,62.7], [17.1,61.3], [18.8,60.1], [15.9,56.1], [12.9,55.4], [10.4,59.5], [5.7,58.6], [5,62], [14.8,67.8], [24.5,71], [41.1,67.5], [38.4,66], [33.2,66.6], [37,63.8], [37.2,65.1], [43.9,66.1], [43.5,68.6], [46.3,68.3], [46.3,66.7], [53.7,68.9], [59.9,68.3], [60.6,69.9], [68.5,68.1], [66.7,71], [69.2,72.8], [72.6,72.8], [71.8,71.4], [73.7,68.4], [71.3,66.3], [72.4,66.2], [75.1,67.8], [73.1,71.4], [74.7,72.8], [76.4,71.2], [81.5,71.8], [80.5,73.6], [86.8,73.9], [87.2,75.1], [107,77]],
      [[-58.6,-64.2], [-62,-64.8], [-65.7,-68], [-61.8,-70.7], [-60.8,-73.7], [-70.6,-76.6], [-77.2,-76.7], [-73.7,-77.9], [-78,-79.2], [-58.2,-83.2], [-28.5,-80.3], [-35.6,-79.5], [-35.8,-78.3], [-17.5,-75.1], [-15.4,-73.1], [-6.9,-70.9], [27.1,-70.5], [33.9,-68.5], [38.6,-69.8], [54.5,-65.8], [61.4,-68], [68.9,-67.9], [69.7,-69.2], [67.9,-71.9], [69.9,-72.3], [73.9,-69.9], [88,-66.2], [95.8,-67.4], [102.8,-65.6], [106.2,-66.9], [113.6,-65.9], [119.8,-67.3], [135.1,-65.3], [137.5,-67], [145.5,-66.9], [171.2,-71.7], [163.6,-76.2], [167,-78.8], [161.8,-79.2], [159.8,-80.9], [169.4,-83.8], [180,-84.7], [180,-90], [-180,-90], [-179.1,-84.1], [-143.1,-85], [-153.6,-83.7], [-152.9,-82], [-156.8,-81.1], [-146.4,-80.3], [-155.3,-79.1], [-158.4,-76.9], [-151.3,-77.4], [-146.1,-76.5], [-146.2,-75.4], [-135.2,-74.3], [-100.1,-74.9], [-103.7,-72.6], [-74.9,-73.9], [-67.4,-72.5], [-67.7,-67.3], [-57.2,-63.5], [-58.6,-64.2]],
      [[-90.5,69.5], [-87.4,67.2], [-85.5,69.9], [-82.6,69.7], [-81.3,67.6], [-93.2,62], [-94.7,58.9], [-92.3,57.1], [-82.3,55.1], [-79.9,51.2], [-78.6,52.6], [-79.8,54.7], [-76.5,56.5], [-78.5,58.8], [-77.3,59.9], [-78.1,62.3], [-73.8,62.4], [-69.6,61.1], [-67.6,58.2], [-64.6,60.3], [-61.8,56.3], [-57.3,54.6], [-55.7,52.1], [-60,50.2], [-66.4,50.2], [-71.1,46.8], [-65.1,49.2], [-64.5,46.2], [-60.5,47], [-59.8,45.9], [-65.4,43.5], [-66.2,44.5], [-64.4,45.3], [-67.1,45.1], [-70.7,43], [-70,41.6], [-75.5,39.5], [-75.9,37.2], [-76.3,39.2], [-75.7,35.6], [-81.3,31.4], [-80.4,25.2], [-84.1,30.1], [-93.8,29.7], [-96.6,28.3], [-97.9,22.4], [-96.3,19.3], [-92,18.7], [-90.3,21], [-87.1,21.5], [-88.9,15.9], [-83.4,15.3], [-83.8,11.1], [-81.4,8.8], [-76.8,8.6], [-71.8,12.4], [-71.7,9.1], [-69.9,12.2], [-68.2,10.6], [-61.9,10.7], [-57.1,6], [-51.3,4.2], [-50.4,-0.1], [-44.6,-2.7], [-40,-2.9], [-35.6,-5.1], [-34.7,-7.3], [-38.7,-13.1], [-40.9,-21.9], [-47.6,-24.9], [-48.9,-28.7], [-53.8,-34.4], [-58.4,-33.9], [-56.8,-36.9], [-62.3,-38.8], [-62.7,-41], [-65.1,-41.1], [-63.5,-42.6], [-67.3,-45.6], [-66,-48.1], [-69.1,-50.7], [-68.2,-52.3], [-71,-53.8], [-74.9,-52.3], [-75.6,-48.7], [-74.1,-46.9], [-75.6,-46.6], [-72.7,-42.4], [-74.3,-43.2], [-70.2,-19.8], [-76,-14.6], [-81.2,-6.1], [-79.8,-2.7], [-80.9,-1.1], [-77.1,3.8], [-78.2,8.3], [-79.6,8.9], [-80.9,7.2], [-85.7,9.9], [-87.5,13.3], [-103.5,18.3], [-114.8,31.8], [-109.4,23.2], [-112.2,24.7], [-117.3,33], [-120.6,34.6], [-124.4,40.3], [-124.7,48.2], [-122.6,47.1], [-122.8,49], [-127.4,50.8], [-134.1,58.1], [-147.1,60.9], [-151.7,59.2], [-150.6,61.3], [-158.4,56], [-164.8,54.4], [-157,58.9], [-162,58.7], [-166.1,61.5], [-160.8,64.8], [-168.1,65.7], [-161.7,66.1], [-166.8,68.4], [-156.6,71.4], [-136.5,68.9], [-128.1,70.5], [-108.9,67.4], [-106.2,68.8], [-101.5,67.6], [-97.7,68.6], [-96.1,67.3], [-94.2,69.1], [-96.5,70.1], [-95.2,71.9], [-90.5,69.5]],
      [[143.6,-13.8], [153.1,-26.1], [152.9,-31.6], [150,-37.4], [146.3,-39], [140.6,-38], [138.2,-34.4], [136.8,-35.3], [137.8,-32.9], [136,-34.9], [131.3,-31.5], [118,-35.1], [115,-34.2], [115.7,-31.6], [113.3,-26.1], [114.1,-21.8], [120.9,-19.7], [125.7,-14.2], [129.6,-15], [132.4,-11.1], [136.5,-11.9], [135.5,-15], [140.2,-17.7], [142.5,-10.7], [143.6,-13.8]],
      [[-27.1,83.5], [-20.8,82.7], [-31.9,82.2], [-12.2,81.3], [-20,80.2], [-17.7,80.1], [-19.7,78.8], [-18.5,77], [-21.7,76.6], [-19.4,74.3], [-24.8,72.3], [-21.8,70.7], [-25.5,71.4], [-26.4,70.2], [-22.3,70.1], [-39.8,65.5], [-43.4,60.1], [-48.3,60.9], [-51.6,63.6], [-54,67.2], [-50.9,69.9], [-54.7,69.6], [-54.4,70.8], [-51.4,70.6], [-55.8,71.7], [-54.7,72.6], [-58.6,75.5], [-68.5,76.1], [-71.4,77], [-66.8,77.4], [-73.3,78], [-65.7,79.4], [-68,80.1], [-62.7,81.8], [-44.5,81.7], [-46.8,82.6], [-27.1,83.5]],
      [[-86.6,73.2], [-82.3,73.8], [-80.7,72.1], [-72.2,71.6], [-67,69.2], [-68.8,68.7], [-61.9,66.9], [-63.9,65], [-68,66.3], [-64.7,63.4], [-68.8,63.7], [-66.2,61.9], [-74.8,64.7], [-77.7,64.2], [-77.9,65.3], [-74,65.5], [-72.9,67.7], [-79,70.2], [-89.9,71.2], [-89.4,73.1], [-86.6,73.2]],
      [[-68.5,83.1], [-61.9,82.6], [-76.9,79.3], [-75.4,78.5], [-80.6,76.2], [-89.5,76.5], [-88.3,77.9], [-85,77.5], [-88,78.4], [-85.1,79.3], [-86.9,80.3], [-81.8,80.5], [-91.6,81.9], [-68.5,83.1]],
      [[134.1,-1.2], [135.5,-3.4], [138.3,-1.7], [144.6,-3.9], [150.7,-10.6], [144.7,-7.6], [142.6,-9.3], [137.6,-8.4], [137.9,-5.4], [133,-4.1], [132,-2.8], [133.7,-2.2], [130.5,-0.9], [134.1,-1.2]],
      [[117.9,1.8], [119,0.9], [116.1,-4], [110.2,-2.9], [109.1,-0.5], [109.7,2], [113,3.1], [116.7,6.9], [119.2,5.4], [117.3,3.2], [117.9,1.8]],
      [[-114.2,73.1], [-108.2,71.7], [-108.4,73.1], [-106.5,73.1], [-101.1,69.6], [-113.3,68.5], [-117.3,70], [-112.4,70.4], [-119.4,71.6], [-114.2,73.1]],
      [[50.1,-13.6], [47.1,-24.9], [44,-25], [44.4,-16.2], [49.2,-12], [50.1,-13.6]],
      [[105.8,-5.9], [102.6,-4.2], [95.3,5.5], [103.8,0.1], [106.1,-3.1], [105.8,-5.9]],
      [[-3,58.6], [-4.1,57.6], [-2,57.7], [-3.1,56], [1.7,52.7], [1.4,51.3], [-5.2,50], [-3.4,51.4], [-5.3,52], [-4.6,53.5], [-2.9,54], [-6.1,56.8], [-5,58.6], [-3,58.6]],
      [[141,37.1], [140.3,35.1], [135.8,33.5], [135.1,34.6], [131,33.9], [132,33.1], [130.2,31.4], [129.4,33.3], [135.7,35.5], [141.4,41.4], [141,37.1]],
      [[57.5,70.7], [51.5,72], [55.6,75.1], [68.9,76.5], [58.5,74.3], [55.4,72.4], [57.5,70.7]],
      [[-14.5,66.5], [-13.6,65.1], [-18.7,63.5], [-22.8,64], [-21.8,64.4], [-24,64.9], [-22.2,65.4], [-24.3,65.6], [-14.5,66.5]],
      [[-175,66.6], [-169.9,66], [-173,64.3], [-178.7,66.1], [-180,65], [-180,69], [-175,66.6]],
      [[-94.7,77.1], [-79.8,74.9], [-89.8,74.5], [-97.1,76.8], [-94.7,77.1]],
      [[-120.5,71.4], [-125.9,71.9], [-123.9,73.7], [-124.9,74.3], [-115.5,73.5], [-120.5,71.4]],
      [[18.3,79.7], [21.5,79], [15.9,76.8], [10.4,79.7], [18.3,79.7]],
      [[-87,79.7], [-85.8,79.3], [-90.8,78.2], [-96.7,80.2], [-92.4,81.3], [-87,79.7]],
      [[173,-40.9], [174.2,-41.3], [173.1,-43.9], [169.3,-46.6], [166.7,-46.2], [173,-40.9]],
      [[174.6,-36.2], [178.5,-37.7], [175.2,-41.7], [172.6,-34.5], [174.6,-36.2]],
      [[-56.1,50.7], [-56.8,49.8], [-53.5,49.2], [-53.1,46.7], [-59.3,47.6], [-55.4,51.6], [-56.1,50.7]],
      [[-45.2,-78], [-43.3,-80], [-54.2,-80.6], [-45.2,-78]],
      [[-108.2,76.2], [-105.7,75.5], [-117.7,75.2], [-115.4,76.5], [-108.2,76.2]],
      [[143.6,50.7], [144.7,49], [143.2,49.3], [143.5,46.1], [142.1,46], [142.2,54.2], [143.6,50.7]],
      [[-6.8,52.3], [-10,51.8], [-9.7,53.9], [-6.7,55.2], [-5.7,54.6], [-6.8,52.3]],
      [[-67.8,-53.9], [-65,-54.7], [-69.2,-55.5], [-74.7,-52.8], [-71.1,-54.1], [-69.3,-52.5], [-67.8,-53.9]],
      [[143.9,44.2], [145.5,43.3], [140,41.6], [142,45.6], [143.9,44.2]],
      [[-68.5,-71], [-71.1,-72.5], [-75,-71.7], [-72.1,-71.2], [-70.3,-68.9], [-68.5,-71]],
      [[-79.7,22.8], [-74.2,20.3], [-77.8,19.9], [-81.8,22.6], [-85,21.9], [-79.7,22.8]],
      [[125.2,1.4], [120.2,0.2], [120.9,-1.4], [123.3,-0.6], [121.5,-1.9], [123.2,-5.3], [121,-2.6], [119.4,-5.4], [120,0.6], [125.2,1.4]],
      [[-100.4,73.8], [-97.4,73.8], [-96.7,71.7], [-102.5,72.5], [-100.4,73.8]],
      [[99.9,78.9], [91.2,80.3], [95.9,81.3], [99.9,78.9]],
      [[-85.2,65.7], [-80.1,63.7], [-87.2,63.5], [-85.2,65.7]],
      [[126.4,8.4], [125.4,5.6], [123.6,7.8], [121.9,7.2], [125.4,9.8], [126.4,8.4]],
      [[121.3,18.5], [122.5,17.1], [121.7,14.3], [124.1,12.5], [120.1,15], [121.3,18.5]],
      [[145.4,-40.8], [148.3,-40.9], [147.9,-43.2], [146,-43.5], [145.4,-40.8]],
      [[-93.2,72.8], [-95.4,72.1], [-96,73.4], [-90.5,73.9], [-93.2,72.8]],
      [[-98.5,76.7], [-98.2,75], [-102.5,75.6], [-98.5,76.7]],
      [[105.1,78.3], [99.4,77.9], [102.1,79.3], [105.1,78.3]],
      [[-72.6,19.9], [-68.3,18.6], [-74.5,18.3], [-72.3,18.7], [-72.6,19.9]],
      [[108.6,-6.8], [115.7,-8.4], [105.4,-6.9], [108.6,-6.8]],
      [[152,-5.5], [148.3,-5.7], [151.5,-4.2], [152,-5.5]],
      [[15.5,38.2], [15.1,36.6], [12.4,37.6], [15.5,38.2]],
      [[81.2,6.2], [79.9,6.8], [80.1,9.8], [81.2,6.2]],
      [[121.2,22.8], [120.1,23.6], [121.5,25.3], [121.2,22.8]],
      [[125.5,12.2], [124.8,10.1], [124.3,12.6], [125.5,12.2]],
      [[110.3,18.7], [108.6,19.4], [110.8,20.1], [110.3,18.7]],
      [[25.4,80.4], [27.4,80.1], [17.4,80.3], [25.4,80.4]],
      [[128.7,1.1], [128.1,-0.9], [127.9,2.2], [128.7,1.1]],
      [[-99,-71.9], [-96.2,-72.5], [-102.3,-71.9], [-99,-71.9]],
      [[-75.9,67.1], [-77.2,67.6], [-75.1,68], [-75.9,67.1]],
      [[-121.2,-73.5], [-118.7,-73.5], [-122.6,-73.7], [-121.2,-73.5]],
    ];

    const POINTS = [];
    const COUNT = 900;
    const golden = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < COUNT; i++) {
      const y = 1 - (i / (COUNT - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      POINTS.push({
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        tone: i % 29 === 0 ? 2 : i % 8 === 0 ? 1 : 0,
      });
    }

    let width = 0;
    let height = 0;
    let frame = null;
    let visible = true;

    const project = (x, y, z, rot, tilt, cx, cy, R) => {
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const X = x * cosR - z * sinR;
      const Z1 = x * sinR + z * cosR;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const Y = y * cosT - Z1 * sinT;
      const Z = y * sinT + Z1 * cosT;
      const p = 1 / (1 - Z * 0.22);
      return { x: cx - X * R * p, y: cy - Y * R * p, z: Z };
    };

    const landVec = (lon, lat) => {
      const phi = (lat * Math.PI) / 180;
      const theta = (lon * Math.PI) / 180;
      const cosPhi = Math.cos(phi);
      return {
        x: cosPhi * Math.cos(theta),
        y: Math.sin(phi),
        z: cosPhi * Math.sin(theta),
      };
    };

    const drawSegments = (pts, rgb, maxAlpha) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const z = (a.z + b.z) / 2;
        if (z < -0.2) continue;
        const alpha = maxAlpha * Math.max(0.04, (z + 0.25) / 1.25);
        ctx.strokeStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    };

    const draw = (time) => {
      if (!width || !height) return;

      const rot = 1.4 + time * 0.00011;
      const tilt = 0.26;
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(height * 0.42, width * 0.4, 288);

      ctx.clearRect(0, 0, width, height);

      // atmosphere (elliptical so it fades out before the canvas edges)
      const glowR = R * 1.7;
      const glowScaleX = Math.min(1, width / 2 / glowR);
      const glowScaleY = Math.min(1, height / 2 / glowR);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(glowScaleX, glowScaleY);
      const glow = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, glowR);
      PAL.glow.forEach(([stop, color]) => glow.addColorStop(stop, color));
      ctx.fillStyle = glow;
      ctx.fillRect(-2000, -2000, 4000, 4000);
      ctx.restore();

      // orbits behind the planet
      const orbit = (rx, ry, angle, color, dash) => {
        ctx.save();
        ctx.translate(cx, cy + R * 0.06);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
        ctx.setLineDash(dash);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      };
      const orbitA = { rx: Math.min(R * 1.62, width * 0.46), ry: R * 0.42, angle: -0.32 };
      const orbitB = { rx: Math.min(R * 1.3, width * 0.4), ry: R * 0.3, angle: 0.5 };
      orbit(orbitA.rx, orbitA.ry, orbitA.angle, PAL.orbitA, [2, 8]);
      orbit(orbitB.rx, orbitB.ry, orbitB.angle, PAL.orbitB, [1, 9]);

      // planet body
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      const core = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.3, R * 0.05, cx, cy, R * 1.02);
      PAL.core.forEach(([stop, color]) => core.addColorStop(stop, color));
      ctx.fillStyle = core;
      ctx.fill();

      // latitude rings
      [-60, -30, 0, 30, 60].forEach((deg) => {
        const phi = (deg * Math.PI) / 180;
        const y = Math.sin(phi);
        const r = Math.cos(phi);
        const pts = [];
        for (let i = 0; i <= 100; i++) {
          const th = (i / 100) * TAU;
          pts.push(project(Math.cos(th) * r, y, Math.sin(th) * r, rot, tilt, cx, cy, R));
        }
        drawSegments(pts, deg === 0 ? PAL.orange : "90,85,75", deg === 0 ? 0.16 : 0.08);
      });

      // meridians
      for (let m = 0; m < 4; m++) {
        const th = (m / 4) * Math.PI;
        const pts = [];
        for (let i = 0; i <= 100; i++) {
          const phi = (i / 100) * TAU;
          pts.push(project(Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th), rot, tilt, cx, cy, R));
        }
        drawSegments(pts, "90,85,75", 0.06);
      }

      // dotted surface, back to front
      POINTS.map((p) => ({ ...project(p.x, p.y, p.z, rot, tilt, cx, cy, R), tone: p.tone }))
        .sort((a, b) => a.z - b.z)
        .forEach((p) => {
          const depth = (p.z + 1) / 2;
          const alpha = 0.05 + depth * 0.55;
          const size = 0.55 + depth * 1.15;
          if (p.tone === 2) {
            if (depth > 0.55) {
              ctx.beginPath();
              ctx.arc(p.x, p.y, size * 3.4, 0, TAU);
              ctx.fillStyle = `rgba(${PAL.orange},${(0.05 + depth * 0.07).toFixed(3)})`;
              ctx.fill();
            }
            ctx.fillStyle = `rgba(${PAL.orange},${alpha.toFixed(3)})`;
          } else if (p.tone === 1) {
            ctx.fillStyle = `rgba(${PAL.teal},${alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(40,38,32,${alpha.toFixed(3)})`;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, TAU);
          ctx.fill();
        });

      // continent outlines
      const coast = [[], [], []];
      LAND.forEach((ring) => {
        let prev = null;
        let prevLon = null;
        ring.forEach(([lon, lat]) => {
          const v = landVec(lon, lat);
          const p = project(v.x, v.y, v.z, rot, tilt, cx, cy, R);
          if (prev && prevLon !== null && Math.abs(lon - prevLon) < 180) {
            const z = (p.z + prev.z) / 2;
            if (z > 0.02) {
              const level = z > 0.55 ? 0 : z > 0.22 ? 1 : 2;
              coast[level].push([prev, p]);
            }
          }
          prev = p;
          prevLon = lon;
        });
      });

      const strokePath = (segments) => {
        ctx.beginPath();
        segments.forEach(([a, b]) => {
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        });
        ctx.stroke();
      };

      if (coast[0].length) {
        ctx.strokeStyle = `rgba(${PAL.orange},0.06)`;
        ctx.lineWidth = 3;
        strokePath(coast[0]);
      }

      [
        { alpha: 0.62, width: 0.9 },
        { alpha: 0.34, width: 0.8 },
        { alpha: 0.14, width: 0.7 },
      ].forEach((style, level) => {
        if (!coast[level].length) return;
        ctx.strokeStyle = `rgba(40,38,32,${style.alpha})`;
        ctx.lineWidth = style.width;
        strokePath(coast[level]);
      });

      // rim
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      const rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      PAL.rim.forEach(([stop, color]) => rim.addColorStop(stop, color));
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1;
      ctx.stroke();

      // rotating rim highlight
      const scan = time * 0.00035;
      ctx.beginPath();
      ctx.arc(cx, cy, R, scan, scan + 0.55);
      ctx.strokeStyle = PAL.scan;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // satellites
      const drawSat = (o, offset, color) => {
        const a = time * 0.00022 + offset;
        const ex = Math.cos(a) * o.rx;
        const ey = Math.sin(a) * o.ry;
        const sx = cx + ex * Math.cos(o.angle) - ey * Math.sin(o.angle);
        const sy = cy + R * 0.06 + ex * Math.sin(o.angle) + ey * Math.cos(o.angle);
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 9);
        g.addColorStop(0, color.replace("ALPHA", "0.5"));
        g.addColorStop(1, color.replace("ALPHA", "0"));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, TAU);
        ctx.fill();
        ctx.fillStyle = color.replace("ALPHA", "0.95");
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, TAU);
        ctx.fill();
      };
      drawSat(orbitA, 1.2, PAL.satA);
      drawSat(orbitB, 3.8, PAL.satB);
    };

    const resize = () => {
      const rect = planetCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      planetCanvas.width = Math.max(1, Math.round(width * dpr));
      planetCanvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(0);
    };

    const loop = (time) => {
      draw(time);
      frame = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduceMotion || frame !== null || !visible) return;
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    };

    resize();

    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(planetCanvas);
    } else {
      window.addEventListener("resize", resize, { passive: true });
    }

    if (!reduceMotion) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              visible = entry.isIntersecting;
              if (visible) start();
              else stop();
            });
          },
          { threshold: 0 }
        ).observe(planetCanvas);
      } else {
        start();
      }
    }
  }


  /* ---------- FAQ accordion ---------- */
  const faqButtons = Array.from(doc.querySelectorAll(".faq-q"));

  faqButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const isOpen = button.getAttribute("aria-expanded") === "true";
      faqButtons.forEach((other) => other.setAttribute("aria-expanded", "false"));
      button.setAttribute("aria-expanded", String(!isOpen));
    });
  });
})();
