(function () {
  "use strict";

  var lang = document.documentElement.lang === "zh-Hans" ? "zh" : "en";
  var audit = null;
  var failed = false;
  var view = "voice";
  var activeId = "";

  var UI = {
    en: {
      nav: "Sections",
      language: "Language",
      chart: "Chart",
      themeDark: "Switch to dark theme",
      themeLight: "Switch to light theme",
      voice: "Share of voice",
      voiceNote: "How many of the 10 generic answers name each group. Select a row to mark it in the table.",
      langTitle: "Wynn mention rate, English and Chinese",
      langNote: "This split is for Wynn only. The other groups were not scored by language.",
      subject: "Subject",
      group: "Group",
      mentions: "Mentions",
      share: "Share",
      caption: "Share of voice on the 10 generic questions.",
      source: "Rendered from data/geo_audit.json.",
      loadError: "Could not load data/geo_audit.json. Serve the site over HTTP from the repository root.",
      empty: "The audit file has no share-of-voice rows.",
      loggedOut: "logged out",
      oneRun: "one run",
      title: "Flora Huang (黄湘影) — AI Product Manager",
      portrait: "Flora Huang",
      hengce: "Screenshot of the public Hengce demo. The dialogue on screen is a fictional sample."
    },
    zh: {
      nav: "页面章节",
      language: "语言",
      chart: "图表",
      themeDark: "切换到深色",
      themeLight: "切换到浅色",
      voice: "声量",
      voiceNote: "10 道通用回答里，每个集团被点名的次数。选中一行，表格会标出同一行。",
      langTitle: "永利的提及率，英文与中文",
      langNote: "这个拆分只针对永利。其他集团没有按语言分开打分。",
      subject: "观察对象",
      group: "集团",
      mentions: "被点名",
      share: "比例",
      caption: "10 道通用问题里的声量。",
      source: "由 data/geo_audit.json 渲染。",
      loadError: "无法读取 data/geo_audit.json。请从仓库根目录用 HTTP 打开站点。",
      empty: "审计文件里还没有声量数据。",
      loggedOut: "未登录",
      oneRun: "一次",
      title: "黄湘影（Flora Huang）— AI 产品经理",
      portrait: "黄湘影",
      hengce: "衡策公开演示的截图。画面上的对话是虚构样例。"
    }
  };

  function textOf(value) {
    if (!value) return "";
    if (typeof value === "string") return value;
    return lang === "zh" ? (value.zh || value.en || "") : (value.en || value.zh || "");
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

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

  function pct(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    var rounded = Math.round(n * 10) / 10;
    return (Math.abs(rounded - Math.round(rounded)) < 0.05 ? String(Math.round(rounded)) : rounded.toFixed(1)) + "%";
  }

  function setActive(id) {
    activeId = id || "";
    document.querySelectorAll(".bar-row, #audit-table tbody tr").forEach(function (row) {
      var on = row.getAttribute("data-id") === activeId;
      row.classList.toggle("is-active", on);
    });
  }

  function barButton(label, width, valueText, id, subject) {
    var button = el("button", "bar-row" + (subject ? " is-subject" : ""));
    button.type = "button";
    button.setAttribute("data-id", id || "");
    if (id && id === activeId) button.classList.add("is-active");
    var name = el("span", "bar-name", label);
    if (subject) {
      name.appendChild(document.createTextNode(" "));
      name.appendChild(el("span", "tag", UI[lang].subject));
    }
    var track = el("span", "track");
    var fill = el("span", "fill");
    fill.style.width = Math.max(0, Math.min(100, width)) + "%";
    track.appendChild(fill);
    button.appendChild(name);
    button.appendChild(track);
    button.appendChild(el("span", "bar-value", valueText));
    button.addEventListener("click", function () { setActive(id); });
    return button;
  }

  function renderAudit() {
    var error = document.getElementById("audit-error");
    var kicker = document.getElementById("audit-kicker");
    var charts = document.getElementById("audit-charts");
    var tableHost = document.getElementById("audit-table");
    if (!error || !charts || !tableHost) return;
    var ui = UI[lang];
    error.hidden = !failed;
    error.textContent = failed ? ui.loadError : "";
    if (failed || !audit) {
      if (failed) {
        clear(kicker);
        clear(charts);
        clear(tableHost);
      }
      return;
    }
    clear(kicker);
    clear(charts);
    clear(tableHost);

    var study = audit.study || {};
    var bits = [];
    if (study.period_label) bits.push(textOf(study.period_label));
    if (study.assistant) bits.push(study.assistant);
    if (study.session === "logged_out") bits.push(ui.loggedOut);
    if (study.runs === 1) bits.push(ui.oneRun);
    if (kicker) kicker.textContent = bits.join(" / ");

    var rows = Array.isArray(audit.share_of_voice) ? audit.share_of_voice : [];
    var headline = audit.headline || {};
    var figure = el("figure", "chart");
    var list = el("ul", "bars");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (view === "lang") {
      figure.appendChild(el("figcaption", null, ui.langTitle));
      figure.appendChild(el("p", "chart-note", ui.langNote));
      var enWidth = headline.mention_rate_en_pct || 0;
      var zhWidth = headline.mention_rate_zh_pct || 0;
      var enBtn = barButton(lang === "zh" ? "英文" : "English", enWidth, pct(enWidth), "wynn-en", false);
      var zhBtn = barButton(lang === "zh" ? "中文" : "Chinese", zhWidth, pct(zhWidth), "wynn-zh", false);
      enBtn.querySelector(".fill").classList.add("en");
      zhBtn.querySelector(".fill").classList.add("zh");
      list.appendChild(enBtn);
      list.appendChild(zhBtn);
    } else if (!rows.length) {
      charts.appendChild(el("p", null, ui.empty));
      return;
    } else {
      figure.appendChild(el("figcaption", null, ui.voice));
      figure.appendChild(el("p", "chart-note", ui.voiceNote));
      rows.forEach(function (row) {
        var of = row.of || 10;
        var mentions = typeof row.mentions === "number" ? row.mentions : 0;
        var width = of ? (mentions / of) * 100 : 0;
        list.appendChild(barButton(textOf(row.name), width, mentions + "/" + of, row.id, !!row.subject));
      });
    }
    figure.appendChild(list);
    charts.appendChild(figure);
    if (!reduce) {
      requestAnimationFrame(function () {
        figure.querySelectorAll(".fill").forEach(function (fill) {
          var target = fill.style.width;
          fill.style.width = "0%";
          requestAnimationFrame(function () {
            fill.style.transition = "width 0.6s ease";
            fill.style.width = target;
          });
        });
      });
    }

    if (!rows.length) return;
    var table = document.createElement("table");
    table.className = "audit-table";
    var caption = document.createElement("caption");
    caption.textContent = ui.caption;
    table.appendChild(caption);
    var head = document.createElement("tr");
    [ui.group, ui.mentions, ui.share].forEach(function (label, index) {
      var th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      if (index) th.className = "num";
      head.appendChild(th);
    });
    var thead = document.createElement("thead");
    thead.appendChild(head);
    table.appendChild(thead);
    var tbody = document.createElement("tbody");
    var headers = [ui.group, ui.mentions, ui.share];
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.setAttribute("data-id", row.id || "");
      if (row.subject) tr.classList.add("is-subject");
      if (row.id === activeId) tr.classList.add("is-active");
      var of = row.of || 10;
      var mentions = typeof row.mentions === "number" ? row.mentions : 0;
      [textOf(row.name), mentions + "/" + of, pct(of ? (mentions / of) * 100 : 0)].forEach(function (value, index) {
        var cell = document.createElement(index ? "td" : "th");
        if (!index) cell.scope = "row";
        if (index) cell.className = "num";
        cell.textContent = value;
        cell.setAttribute("data-label", headers[index]);
        tr.appendChild(cell);
      });
      tr.addEventListener("click", function () { setActive(row.id); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableHost.appendChild(table);
    tableHost.appendChild(el("p", "source-line", ui.source));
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
    var charts = document.getElementById("chart-switch");
    if (charts) charts.setAttribute("aria-label", UI[lang].chart);
    setImage("portrait", UI[lang].portrait);
    setImage("hengce-shot", UI[lang].hengce);
    try { localStorage.setItem("flora-lang", lang); } catch (err) {}
    syncThemeLabel();
    renderAudit();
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
  var voiceBtn = document.getElementById("view-voice");
  var langBtn = document.getElementById("view-lang");
  if (voiceBtn && langBtn) {
    voiceBtn.addEventListener("click", function () {
      view = "voice";
      voiceBtn.setAttribute("aria-pressed", "true");
      langBtn.setAttribute("aria-pressed", "false");
      renderAudit();
    });
    langBtn.addEventListener("click", function () {
      view = "lang";
      voiceBtn.setAttribute("aria-pressed", "false");
      langBtn.setAttribute("aria-pressed", "true");
      renderAudit();
    });
  }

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

  if (document.getElementById("audit-charts")) {
    fetch("data/geo_audit.json", { headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(function (data) {
        audit = data;
        failed = false;
        renderAudit();
      })
      .catch(function () {
        failed = true;
        audit = null;
        renderAudit();
      });
  }
})();
