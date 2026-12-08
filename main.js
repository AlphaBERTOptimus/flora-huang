(function () {
  "use strict";

  var lang = document.documentElement.lang === "zh-Hans" ? "zh" : "en";

  var UI = {
    en: {
      nav: "Sections",
      language: "Language",
      themeDark: "Switch to dark theme",
      themeLight: "Switch to light theme",
      title: "Flora Huang (黄湘影) — AI Product Manager",
      portrait: "Flora Huang",
      hengce: "Screenshot of the public Hengce demo. The dialogue on screen is a fictional sample."
    },
    zh: {
      nav: "页面章节",
      language: "语言",
      themeDark: "切换到深色",
      themeLight: "切换到浅色",
      title: "黄湘影（Flora Huang）— AI 产品经理",
      portrait: "黄湘影",
      hengce: "衡策公开演示的截图。画面上的对话是虚构样例。"
    }
  };

  function formatCount(value, node) {
    var decimals = parseInt(node.getAttribute("data-decimals") || "0", 10);
    var prefix = node.getAttribute("data-prefix") || "";
    var suffix = node.getAttribute("data-suffix") || "";
    var grouped = node.getAttribute("data-group") === "true";
    var body;
    if (decimals) body = value.toFixed(decimals);
    else if (grouped) body = Math.round(value).toLocaleString("en-US");
    else body = String(Math.round(value));
    return prefix + body + suffix;
  }

  function runCount(node) {
    if (node.getAttribute("data-done") === "1") return;
    node.setAttribute("data-done", "1");
    var target = parseFloat(node.getAttribute("data-count"));
    if (!isFinite(target)) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      node.textContent = formatCount(target, node);
      return;
    }
    var start = performance.now();
    var duration = 700;
    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      node.textContent = formatCount(target * eased, node);
      if (t < 1) requestAnimationFrame(frame);
      else node.textContent = formatCount(target, node);
    }
    requestAnimationFrame(frame);
  }

  function watchCounts() {
    var nodes = document.querySelectorAll("[data-count]");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(runCount);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCount(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    nodes.forEach(function (node) { observer.observe(node); });
  }

  function setImage(id, alt) {
    var node = document.getElementById(id);
    if (!node) return;
    node.lang = lang === "zh" ? "zh-Hans" : "en";
    node.alt = alt;
  }

  function applyLang(next) {
    lang = next === "zh" ? "zh" : "en";
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
    document.title = UI[lang].title;
    var enBtn = document.getElementById("lang-en");
    var zhBtn = document.getElementById("lang-zh");
    if (enBtn) enBtn.setAttribute("aria-pressed", lang === "en" ? "true" : "false");
    if (zhBtn) zhBtn.setAttribute("aria-pressed", lang === "zh" ? "true" : "false");
    var nav = document.getElementById("site-nav");
    if (nav) nav.setAttribute("aria-label", UI[lang].nav);
    var switcher = document.querySelector(".lang-switch");
    if (switcher) switcher.setAttribute("aria-label", UI[lang].language);
    setImage("portrait", UI[lang].portrait);
    setImage("hengce-shot", UI[lang].hengce);
    try { localStorage.setItem("flora-lang", lang); } catch (err) {}
    syncThemeLabel();
  }

  function syncThemeLabel() {
    var button = document.getElementById("theme-toggle");
    if (!button) return;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    button.setAttribute("aria-pressed", dark ? "true" : "false");
    button.setAttribute("aria-label", dark ? UI[lang].themeLight : UI[lang].themeDark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#070b10" : "#e7eef0");
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light");
    try { localStorage.setItem("flora-theme", theme); } catch (err) {}
    syncThemeLabel();
  }

  document.getElementById("lang-en").addEventListener("click", function () { applyLang("en"); });
  document.getElementById("lang-zh").addEventListener("click", function () { applyLang("zh"); });
  document.getElementById("theme-toggle").addEventListener("click", function () {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    applyTheme(dark ? "light" : "dark");
  });

  function startField() {
    var canvas = document.getElementById("field");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var nodes = [];
    function size() {
      var parent = canvas.parentElement;
      var w = parent.clientWidth;
      var h = parent.clientHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h };
    }
    function seed(w, h) {
      nodes = [];
      var count = Math.max(26, Math.min(64, Math.round(w * h / 22000)));
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28
        });
      }
    }
    var box = size();
    seed(box.w, box.h);
    var running = true;
    function frame() {
      if (!running) return;
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      var i, j, a, b, dx, dy, dist;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (!reduce) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          dx = a.x - b.x;
          dy = a.y - b.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            ctx.strokeStyle = "rgba(126,240,228," + ((1 - dist / 130) * 0.38) + ")";
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = i % 5 === 0 ? "#f0c27a" : "#7ef0e4";
        ctx.beginPath();
        ctx.arc(a.x, a.y, i % 5 === 0 ? 2.6 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce) requestAnimationFrame(frame);
    }
    frame();
    window.addEventListener("resize", function () {
      var next = size();
      seed(next.w, next.h);
      if (reduce) frame();
    });
  }

  function watchReveal() {
    var nodes = document.querySelectorAll(".section, .hero-art, .diagram, .shot");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    nodes.forEach(function (node) { node.classList.add("reveal"); });
    if (reduce || !("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    nodes.forEach(function (node) { observer.observe(node); });
  }

  applyLang(lang);
  syncThemeLabel();
  watchCounts();
  startField();
  watchReveal();
})();
