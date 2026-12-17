/* =========================================================
   Digital Field — interactions
   Vanilla JS, progressive enhancement, no dependencies.
   ========================================================= */
(() => {
  "use strict";

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  root.classList.add("js");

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
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    reveals.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Counters ---------- */
  const counters = Array.from(doc.querySelectorAll("[data-count]"));
  const nfCache = new Map();

  const formatNumber = (value, decimals) => {
    if (!nfCache.has(decimals)) {
      nfCache.set(
        decimals,
        new Intl.NumberFormat("ru-RU", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      );
    }
    return nfCache.get(decimals).format(value);
  };

  const animateCounter = (el) => {
    const target = parseFloat(el.dataset.count || "0");
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    const duration = 1500;

    if (reduceMotion) {
      el.textContent = formatNumber(target, decimals) + suffix;
      return;
    }

    let start = null;
    const step = (timestamp) => {
      if (start === null) start = timestamp;
      const t = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatNumber(target * eased, decimals) + suffix;
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = formatNumber(target, decimals) + suffix;
    };
    requestAnimationFrame(step);
  };

  if (!("IntersectionObserver" in window)) {
    counters.forEach(animateCounter);
  } else {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => counterObserver.observe(el));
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
      return { x: cx + X * R * p, y: cy + Y * R * p, z: Z };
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

      const rot = time * 0.00011;
      const tilt = -0.34;
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(height * 0.42, width * 0.4, 240);

      ctx.clearRect(0, 0, width, height);

      // atmosphere
      const glow = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 1.7);
      glow.addColorStop(0, "rgba(88,215,255,0.10)");
      glow.addColorStop(0.45, "rgba(139,123,255,0.06)");
      glow.addColorStop(1, "rgba(8,8,10,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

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
      orbit(orbitA.rx, orbitA.ry, orbitA.angle, "rgba(212,255,79,0.16)", [2, 8]);
      orbit(orbitB.rx, orbitB.ry, orbitB.angle, "rgba(139,123,255,0.14)", [1, 9]);

      // planet body
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      const core = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.3, R * 0.05, cx, cy, R * 1.02);
      core.addColorStop(0, "rgba(30,30,40,0.95)");
      core.addColorStop(0.6, "rgba(13,13,19,0.94)");
      core.addColorStop(1, "rgba(8,8,11,0.98)");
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
        drawSegments(pts, deg === 0 ? "212,255,79" : "150,190,215", deg === 0 ? 0.22 : 0.1);
      });

      // meridians
      for (let m = 0; m < 4; m++) {
        const th = (m / 4) * Math.PI;
        const pts = [];
        for (let i = 0; i <= 100; i++) {
          const phi = (i / 100) * TAU;
          pts.push(project(Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th), rot, tilt, cx, cy, R));
        }
        drawSegments(pts, "120,180,210", 0.08);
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
              ctx.fillStyle = `rgba(212,255,79,${(0.05 + depth * 0.07).toFixed(3)})`;
              ctx.fill();
            }
            ctx.fillStyle = `rgba(212,255,79,${alpha.toFixed(3)})`;
          } else if (p.tone === 1) {
            ctx.fillStyle = `rgba(88,215,255,${alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(214,224,234,${alpha.toFixed(3)})`;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, TAU);
          ctx.fill();
        });

      // rim
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      const rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rim.addColorStop(0, "rgba(88,215,255,0.3)");
      rim.addColorStop(0.5, "rgba(255,255,255,0.07)");
      rim.addColorStop(1, "rgba(212,255,79,0.4)");
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1;
      ctx.stroke();

      // rotating rim highlight
      const scan = time * 0.00035;
      ctx.beginPath();
      ctx.arc(cx, cy, R, scan, scan + 0.55);
      ctx.strokeStyle = "rgba(212,255,79,0.5)";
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
      drawSat(orbitA, 1.2, "rgba(212,255,79,ALPHA)");
      drawSat(orbitB, 3.8, "rgba(139,123,255,ALPHA)");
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
