(function () {
  "use strict";

  var STORAGE_KEY = "flora-lang";
  var audit = null;
  var failed = false;
  var lang = document.documentElement.lang === "zh-Hans" ? "zh" : "en";

  var UI = {
    en: {
      nav: "Sections",
      language: "Language",
      subject: "Subject",
      headline: "Wynn on the 10 generic questions",
      mention: "Mention rate",
      top: "Top-pick rate",
      position: "Average position",
      positionHint: "1 means first.",
      voice: "Share of voice",
      voiceNote: "How many of the 10 generic answers name each group.",
      group: "Group",
      mentions: "Mentions",
      share: "Share of the 10",
      caption: "Share of voice on the 10 generic questions.",
      gapLabel: "English gap",
      source: "Rendered from data/geo_audit.json.",
      checked: "Claims this run could support",
      loadError: "Could not load data/geo_audit.json. Serve the site over HTTP from the repository root.",
      empty: "The audit file has no share-of-voice rows yet.",
      title: "Flora Huang (黄湘影) — AI Product Manager"
    },
    zh: {
      nav: "页面章节",
      language: "语言",
      subject: "观察对象",
      headline: "永利，在 10 道通用问题里",
      mention: "提及率",
      top: "首选率",
      position: "平均位次",
      positionHint: "1 表示最先出现。",
      voice: "声量",
      voiceNote: "10 道通用回答里，每个集团被点名的次数。",
      group: "集团",
      mentions: "被点名",
      share: "占 10 道的比例",
      caption: "10 道通用问题里的声量。",
      gapLabel: "英文里没出现永利的地方",
      source: "由 data/geo_audit.json 渲染。",
      checked: "这次会话能够支持的陈述",
      loadError: "无法读取 data/geo_audit.json。请从仓库根目录用 HTTP 打开站点。",
      empty: "审计文件里还没有声量数据。",
      title: "黄湘影（Flora Huang）— AI 产品经理"
    }
  };

  var VERIFIED = { verified: 1, accurate: 1, correct: 1, supported: 1, true: 1 };
  var BLOCKED = { unverifiable: 1, unverified: 1, unknown: 1, "not verifiable": 1 };

  function textOf(value) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    if (lang === "zh") return value.zh || value.en || "";
    return value.en || value.zh || "";
  }

  function formatPct(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    var rounded = Math.round(n * 10) / 10;
    var body = Math.abs(rounded - Math.round(rounded)) < 0.05
      ? String(Math.round(rounded))
      : rounded.toFixed(1);
    return body + "%";
  }

  function formatPos(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function statusOf(item) {
    return String(item && (item.status || item.verdict || "")).toLowerCase().trim();
  }

  function verifiedClaims(data) {
    var lists = [data.fact_checks, data.factChecks, data.checks];
    var items = [];
    lists.forEach(function (list) {
      if (Array.isArray(list)) items = items.concat(list);
    });
    return items.filter(function (item) {
      var status = statusOf(item);
      if (!status || BLOCKED[status]) return false;
      return !!VERIFIED[status];
    });
  }

  function renderAudit() {
    var error = document.getElementById("audit-error");
    var meta = document.getElementById("audit-meta");
    var charts = document.getElementById("audit-charts");
    var tableHost = document.getElementById("audit-table");
    var questions = document.getElementById("audit-questions");
    if (!error || !meta || !charts || !tableHost || !questions) return;

    var ui = UI[lang];
    error.hidden = !failed;
    error.textContent = failed ? ui.loadError : "";
    if (failed || !audit) {
      if (failed) {
        clear(meta);
        clear(charts);
        clear(tableHost);
        clear(questions);
      }
      return;
    }

    clear(meta);
    clear(charts);
    clear(tableHost);
    clear(questions);

    var study = audit.study || {};
    if (study.period_label || study.assistant) {
      var bits = [];
      if (study.period_label) bits.push(textOf(study.period_label));
      if (study.assistant) bits.push(study.assistant);
      if (study.session === "logged_out") bits.push(lang === "zh" ? "未登录" : "logged out");
      if (study.runs === 1) bits.push(lang === "zh" ? "一次" : "one run");
      meta.appendChild(el("p", "audit-kicker", bits.join(" · ")));
    }

    var headline = audit.headline || {};
    if (typeof headline.mention_rate_pct === "number") {
      meta.appendChild(el("h3", "audit-heading", ui.headline));
      var stats = el("ul", "stats headline-stats");
      function stat(num, label, sub) {
        var li = el("li");
        li.appendChild(el("span", "num", num));
        li.appendChild(el("span", "lbl", label));
        if (sub) li.appendChild(el("span", "stat-sub", sub));
        stats.appendChild(li);
      }
      var split = lang === "zh"
        ? "英文 " + formatPct(headline.mention_rate_en_pct) + " · 中文 " + formatPct(headline.mention_rate_zh_pct)
        : "EN " + formatPct(headline.mention_rate_en_pct) + " · ZH " + formatPct(headline.mention_rate_zh_pct);
      stat(formatPct(headline.mention_rate_pct), ui.mention, split);
      stat(formatPct(headline.top_pick_rate_pct), ui.top);
      stat(formatPos(headline.avg_position), ui.position, ui.positionHint);
      meta.appendChild(stats);
    }

    if (audit.gap) {
      var gap = el("aside", "callout");
      gap.appendChild(el("p", null, ui.gapLabel));
      var gapText = el("p");
      var strong = el("strong", null, textOf(audit.gap));
      gapText.appendChild(strong);
      gap.appendChild(gapText);
      meta.appendChild(gap);
    }

    var rows = Array.isArray(audit.share_of_voice) ? audit.share_of_voice : [];
    if (!rows.length) {
      charts.appendChild(el("p", null, ui.empty));
      return;
    }

    var figure = el("figure", "chart");
    figure.appendChild(el("figcaption", null, ui.voice));
    figure.appendChild(el("p", "chart-note", ui.voiceNote));
    var list = el("ul", "bars");
    list.setAttribute("aria-hidden", "true");
    rows.forEach(function (row) {
      var item = el("li", "bar-row" + (row.subject ? " is-focus" : ""));
      var name = el("span", "bar-name", textOf(row.name));
      if (row.subject) {
        name.appendChild(document.createTextNode(" "));
        name.appendChild(el("span", "focus-tag", ui.subject));
      }
      var of = row.of || 10;
      var mentions = typeof row.mentions === "number" ? row.mentions : 0;
      var track = el("span", "track");
      var fill = el("span", "fill");
      var width = of > 0 ? Math.max(0, Math.min(100, (mentions / of) * 100)) : 0;
      fill.style.width = width + "%";
      track.appendChild(fill);
      item.appendChild(name);
      item.appendChild(track);
      item.appendChild(el("span", "bar-value", mentions + "/" + of));
      list.appendChild(item);
    });
    figure.appendChild(list);
    charts.appendChild(figure);

    var table = document.createElement("table");
    table.className = "audit-table";
    var caption = document.createElement("caption");
    caption.textContent = ui.caption;
    table.appendChild(caption);
    var thead = document.createElement("thead");
    var headRow = document.createElement("tr");
    [ui.group, ui.mentions, ui.share].forEach(function (label, index) {
      var th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      if (index > 0) th.className = "num";
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = document.createElement("tbody");
    var headers = [ui.group, ui.mentions, ui.share];
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      if (row.subject) tr.className = "is-focus";
      var of = row.of || 10;
      var mentions = typeof row.mentions === "number" ? row.mentions : 0;
      var cells = [
        textOf(row.name),
        mentions + "/" + of,
        formatPct(of ? (mentions / of) * 100 : 0)
      ];
      cells.forEach(function (value, index) {
        var cell = document.createElement(index === 0 ? "th" : "td");
        if (index === 0) cell.scope = "row";
        if (index > 0) cell.className = "num";
        cell.textContent = value;
        cell.setAttribute("data-label", headers[index]);
        tr.appendChild(cell);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableHost.appendChild(table);
    tableHost.appendChild(el("p", "source-line", ui.source));

    var claims = verifiedClaims(audit);
    if (claims.length) {
      questions.appendChild(el("h3", null, ui.checked));
      var ul = el("ul", "question-list");
      claims.forEach(function (item) {
        var li = document.createElement("li");
        li.textContent = textOf(item.text || item.claim || item.statement || "");
        if (li.textContent) ul.appendChild(li);
      });
      if (ul.childNodes.length) questions.appendChild(ul);
    }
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
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (err) {
      /* Storage can be blocked. The page still switches for this visit. */
    }
    renderAudit();
  }

  var enBtn = document.getElementById("lang-en");
  var zhBtn = document.getElementById("lang-zh");
  if (enBtn) enBtn.addEventListener("click", function () { applyLang("en"); });
  if (zhBtn) zhBtn.addEventListener("click", function () { applyLang("zh"); });

  applyLang(lang);

  fetch("data/geo_audit.json", { headers: { Accept: "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("status " + response.status);
      return response.json();
    })
    .then(function (data) {
      if (!data || typeof data !== "object") throw new Error("shape");
      audit = data;
      failed = false;
      renderAudit();
    })
    .catch(function () {
      failed = true;
      audit = null;
      renderAudit();
    });
})();
