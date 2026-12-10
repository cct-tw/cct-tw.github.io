// 小編人生模擬器：畫面與互動
(function () {
  "use strict";
  const DATA = window.XB_DATA;
  const CFG = window.XB_CONFIG || {};
  const { Game, normalizeSeed, randomSeed } = window.XB;
  const STAT_DEFS = DATA.meta.stats;
  const $ = (id) => document.getElementById(id);
  const COL_KEY = "xb_endings_v1";

  // ---------- 小工具 ----------
  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v ? JSON.parse(v) : d;
      } catch (_) {
        return d; // file:// 或隱私模式可能不能用 localStorage
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (_) {}
    },
  };

  // Abacus 免帳號計數（過渡方案，見 ventures/_shared/analytics-noaccount.md）：
  // GET <endpoint>/<遊戲>.<事件>.<台灣日期>，只送固定格式的 key；不送網址參數、作答內容、名字、完整來源網址。file: 不送。
  const AB_GAME = "xiaobian";
  function abacusHit(a, key) {
    if (location.protocol === "file:") return;
    const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, "");
    const k = `${AB_GAME}.${key}.${day}`.replace(/[^A-Za-z0-9_.-]/g, "_").slice(0, 64);
    fetch(`${a.endpoint.replace(/\/+$/, "")}/${k}`, { mode: "no-cors", keepalive: true }).catch(() => {});
  }
  // 來源只分固定桶（threads/facebook/instagram/line/google/ptt/dcard/direct/internal/other），不送網址
  function refBucket(r) {
    let h = "";
    try { h = r ? new URL(r).hostname.toLowerCase() : ""; } catch (_) { return "other"; }
    if (!h) return "direct";
    if (h === location.hostname) return "internal";
    const rules = [["threads", /(^|\.)threads\.(net|com)$/], ["facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me)$/], ["instagram", /(^|\.)instagram\.com$/],
      ["line", /(^|\.)line\.me$/], ["google", /(^|\.)google\.[a-z.]+$/], ["ptt", /(^|\.)ptt\.cc$/], ["dcard", /(^|\.)dcard\.tw$/]];
    for (const [b, re] of rules) if (re.test(h)) return b;
    return "other";
  }

  // 隱私友善流量統計（佔位）：預設不送任何資料，只記事件名稱，不記個資
  function track(name) {
    const a = CFG.analytics || {};
    try {
      if (window.XB_AUTOTEST) return;
      if (a.provider === "goatcounter" && a.endpoint) {
        const u = `${a.endpoint}?p=${encodeURIComponent("/event/" + name)}&e=true&t=${encodeURIComponent(name)}`;
        navigator.sendBeacon ? navigator.sendBeacon(u) : fetch(u, { mode: "no-cors" });
      } else if (a.provider === "abacus" && a.endpoint) {
        abacusHit(a, name);
      } else if (a.provider === "plausible" && a.domain) {
        fetch("https://plausible.io/api/event", {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ name, url: location.href.split("?")[0], domain: a.domain }),
          keepalive: true,
        });
      }
    } catch (_) {}
  }

  // 頁面瀏覽（GoatCounter 的「頁面」，不是事件）：遊戲頁不載入 count.js，所以載入時自己送一次。
  // 只送頁面路徑（不含 ?seed=／?r= 等參數）與來源網站，不送任何作答內容；統計關閉時不送。
  function pageview() {
    const a = CFG.analytics || {};
    try {
      if (window.XB_AUTOTEST) return;
      if (location.protocol === "file:") return;
      if (a.provider === "goatcounter" && a.endpoint) {
        const u = `${a.endpoint}?p=${encodeURIComponent(location.pathname)}&t=${encodeURIComponent(document.title)}&r=${encodeURIComponent(document.referrer)}`;
        navigator.sendBeacon ? navigator.sendBeacon(u) : fetch(u, { mode: "no-cors" });
      } else if (a.provider === "abacus" && a.endpoint) {
        abacusHit(a, "pv");
        abacusHit(a, "ref_" + refBucket(document.referrer));
      }
    } catch (_) {}
  }
  setTimeout(pageview, 0);

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 1800);
  }

  function show(id) {
    for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
    window.scrollTo(0, 0);
  }

  function baseUrl() {
    if (CFG.siteUrl) return CFG.siteUrl.replace(/\/?$/, "/");
    if (location.protocol === "file:") return location.href.split("?")[0];
    return location.origin + location.pathname;
  }
  function seedUrl(seed) {
    return `${baseUrl()}?seed=${encodeURIComponent(seed)}`;
  }
  function shortUrl(seed) {
    return seedUrl(seed).replace(/^https?:\/\//, "").replace(/^file:\/\/.*\//, "");
  }

  function setLink(el, url, ev) {
    if (!url) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.href = url;
    el.onclick = () => track(ev);
  }

  // ---------- 狀態 ----------
  let game = null;
  let playerName = "小編";
  let lastChoices = []; // 這局的選擇（choices 陣列中的 index），用來驗證可重現

  function fmt(k, v) {
    return k === "money" ? `${Math.round(v * 10) / 10}` : String(Math.round(v));
  }

  function renderStats() {
    const box = $("stats");
    box.innerHTML = "";
    for (const k in STAT_DEFS) {
      const d = STAT_DEFS[k];
      const v = game.s[k];
      const div = document.createElement("div");
      div.className = "stat";
      const lab = document.createElement("div");
      lab.className = "lab";
      lab.innerHTML = `<span></span><b></b>`;
      lab.children[0].textContent = d.label.replace(/（.*）/, "");
      lab.children[1].textContent = fmt(k, v) + (k === "money" ? " 萬" : "");
      div.appendChild(lab);
      const bar = document.createElement("div");
      bar.className = "bar";
      const i = document.createElement("i");
      let pct;
      if (k === "money") pct = Math.max(0, Math.min(1, v / 30));
      else pct = (v - d.min) / (d.max - d.min);
      const bad = d.good === "low" ? pct : 1 - pct;
      i.style.width = `${Math.max(2, pct * 100)}%`;
      i.style.background = k === "money" ? "#a16207" : bad > 0.7 ? "#dc2626" : bad > 0.4 ? "#f59e0b" : "#16a34a";
      bar.appendChild(i);
      div.appendChild(bar);
      box.appendChild(div);
    }
    $("hud-month").textContent = `第 ${game.month} 個月｜${game.cal()} 月`;
    $("hud-stage").textContent = game.stageTitle();
    $("hud-seed").textContent = game.seed;
  }

  function startGame(seed) {
    playerName = ($("in-name").value || "").trim().slice(0, 10) || "小編";
    game = new Game(DATA, seed);
    lastChoices = [];
    $("in-seed").value = game.seed;
    try {
      history.replaceState(null, "", `?seed=${encodeURIComponent(game.seed)}`);
    } catch (_) {}
    track("start");
    show("screen-game");
    nextMonth();
  }

  function nextMonth() {
    if (game.ending) return finish();
    const e = game.beginMonth();
    renderStats();
    $("ev-result").hidden = true;
    const box = $("ev-choices");
    box.innerHTML = "";
    box.hidden = false;
    if (!e) {
      $("ev-cat").textContent = "日常";
      $("ev-title").textContent = "平凡的一個月";
      $("ev-text").textContent = "這個月沒有特別的事。你發了 22 篇貼文，回了 140 則留言。";
      showResult(game.skip());
      return;
    }
    $("ev-cat").textContent = e.category;
    $("ev-month").textContent = `${game.cal()} 月`;
    $("ev-title").textContent = e.title;
    $("ev-text").textContent = e.text;
    game.choices(e).forEach((c, idx) => {
      const b = document.createElement("button");
      b.className = "btn choice";
      b.textContent = c.label;
      b.onclick = () => {
        lastChoices.push(idx);
        box.hidden = true;
        showResult(game.choose(c));
      };
      box.appendChild(b);
    });
  }

  function showResult(r) {
    renderStats();
    $("res-text").textContent = r.result || "";
    const d = $("res-delta");
    d.innerHTML = "";
    for (const k in r.delta) {
      const def = STAT_DEFS[k];
      const v = r.delta[k];
      const good = def.good === "low" ? v < 0 : v > 0;
      const s = document.createElement("span");
      s.className = good ? "good" : "bad";
      s.textContent = `${def.label.replace(/（.*）/, "")} ${v > 0 ? "+" : ""}${fmt(k, v)}`;
      d.appendChild(s);
    }
    const p = $("res-promo");
    if (r.promotion) {
      p.hidden = false;
      p.textContent = "🎉 " + r.promotion.text;
    } else p.hidden = true;
    $("btn-next").textContent = r.ending ? "看結局" : "下個月";
    $("ev-result").hidden = false;
  }

  let cardReport = null;
  function finish() {
    const en = game.endingObj();
    const col = store.get(COL_KEY, {});
    col[en.id] = (col[en.id] || 0) + 1;
    store.set(COL_KEY, col);
    updateColCount();
    track("finish");
    track("ending_" + en.id);
    show("screen-end");
    cardReport = XBCard.renderCard($("card"), {
      ending: en,
      name: playerName,
      seed: game.seed,
      month: game.month,
      stage: game.stageTitle(),
      stats: game.s,
      statDefs: STAT_DEFS,
      moments: game.keyMoments(3),
      url: shortUrl(game.seed),
      shareLine: game.shareText(),
    });
    $("card-img").hidden = true;
    $("save-hint").hidden = true;
    $("share-preview").textContent = shareText();
  }

  function shareText() {
    const en = game.endingObj();
    return `${game.shareText()}\n【${en.title}｜${en.rarity}】種子碼 ${game.seed}\n你會是哪一種小編？👉 ${seedUrl(game.seed)}`;
  }

  function saveImage() {
    track("share_image");
    const canvas = $("card");
    const name = `小編人生_${game.endingObj().title}_${game.seed}.png`;
    const done = (url) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // iOS 等不支援 download 屬性的情況：顯示圖片讓使用者長按儲存
      const img = $("card-img");
      img.src = url;
      img.hidden = false;
      $("save-hint").hidden = false;
    };
    try {
      if (canvas.toBlob) canvas.toBlob((b) => done(b ? URL.createObjectURL(b) : canvas.toDataURL("image/png")), "image/png");
      else done(canvas.toDataURL("image/png"));
    } catch (_) {
      done(canvas.toDataURL("image/png"));
    }
  }

  async function copyShare() {
    track("share_text");
    const text = shareText();
    try {
      if (navigator.share && /Mobi/i.test(navigator.userAgent)) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast("已複製分享文字");
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        toast("已複製分享文字");
      } catch (e) {
        toast("請手動複製下方文字");
      }
      ta.remove();
    }
  }

  function updateColCount() {
    const n = Object.keys(store.get(COL_KEY, {})).length;
    $("col-count").textContent = n;
    $("col-count2").textContent = n;
  }

  let colBack = "screen-title";
  function showCollection(from) {
    colBack = from;
    const col = store.get(COL_KEY, {});
    const ul = $("col-list");
    ul.innerHTML = "";
    for (const en of DATA.endings.slice().sort((a, b) => a.priority - b.priority)) {
      const li = document.createElement("li");
      const got = !!col[en.id];
      li.className = got ? "" : "locked";
      const ico = document.createElement("span");
      ico.className = "ico";
      ico.textContent = got ? XBCard.theme(en.id)[1] : "🔒";
      const txt = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = got ? en.title : "？？？";
      const sm = document.createElement("small");
      sm.textContent = `　${en.rarity}` + (got ? `｜達成 ${col[en.id]} 次` : "");
      txt.append(b, sm);
      li.append(ico, txt);
      ul.appendChild(li);
    }
    show("screen-collection");
  }

  // ---------- 綁定 ----------
  function init() {
    const params = new URLSearchParams(location.search);
    const s = normalizeSeed(params.get("seed"));
    if (s) $("in-seed").value = s;
    updateColCount();
    setLink($("lnk-sponsor"), CFG.sponsorUrl, "sponsor_click");
    setLink($("lnk-r1"), CFG.r1Url, "r1_click");
    // 「再玩一款」：沒有網址的項目不顯示；一個都沒有就整塊隱藏
    const more = $("more-games");
    const games = (CFG.moreGames || []).filter((g) => g && g.url);
    for (const g of games) {
      const a = document.createElement("a");
      a.className = "mon-card more";
      a.href = g.url;
      a.onclick = () => track("more_click");
      const b = document.createElement("b");
      b.textContent = "👉 " + g.title;
      const sm = document.createElement("small");
      sm.textContent = g.desc;
      a.append(b, document.createElement("br"), sm);
      more.appendChild(a);
    }
    if (!games.length) more.parentElement.hidden = true;
    $("btn-start").onclick = () => startGame(normalizeSeed($("in-seed").value) || randomSeed());
    $("btn-next").onclick = nextMonth;
    $("btn-save").onclick = saveImage;
    $("btn-copy").onclick = copyShare;
    $("btn-same").onclick = () => startGame(game.seed);
    $("btn-again").onclick = () => startGame(randomSeed());
    $("btn-collection").onclick = () => showCollection("screen-title");
    $("btn-collection2").onclick = () => showCollection("screen-end");
    $("btn-col-back").onclick = () => show(colBack);
  }

  // 給自動測試用（?autotest=N）
  window.XBApp = {
    get game() {
      return game;
    },
    get lastChoices() {
      return lastChoices;
    },
    get cardReport() {
      return cardReport;
    },
  };

  init();

  // ?autotest=N → 載入自動測試腳本（一般玩家不會載入）
  if (/[?&]autotest=/.test(location.search)) {
    window.XB_AUTOTEST = true;
    const sc = document.createElement("script");
    sc.src = "autotest.js";
    document.body.appendChild(sc);
  }
})();
