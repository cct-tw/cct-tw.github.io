// 2027 新年名字籤：畫面與互動。
// 隱私：名字只存在輸入框與記憶體裡；不送出、不寫 localStorage／cookie、不放進網址。網址只帶分享碼 ?r=k-p-a。
(function () {
  "use strict";
  const CFG = window.NF_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  let last = null; // {f, mine, cardReport}

  function track(name) {
    const a = CFG.analytics || {};
    try {
      if (window.NF_AUTOTEST && !window.NF_AUTOTEST_TRACK) return;
      if (a.provider === "goatcounter" && a.endpoint) {
        const u = `${a.endpoint}?p=${encodeURIComponent("/event/" + name)}&e=true&t=${encodeURIComponent(name)}`;
        navigator.sendBeacon ? navigator.sendBeacon(u) : fetch(u, { mode: "no-cors" });
      } else if (a.provider === "plausible" && a.domain) {
        fetch("https://plausible.io/api/event", {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ name, url: location.href.split(/[?#]/)[0], domain: a.domain }),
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
      if (window.NF_AUTOTEST && !window.NF_AUTOTEST_TRACK) return;
      if (location.protocol === "file:") return;
      if (a.provider === "goatcounter" && a.endpoint) {
        const u = `${a.endpoint}?p=${encodeURIComponent(location.pathname)}&t=${encodeURIComponent(document.title)}&r=${encodeURIComponent(document.referrer)}`;
        navigator.sendBeacon ? navigator.sendBeacon(u) : fetch(u, { mode: "no-cors" });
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

  function baseUrl() {
    return CFG.siteUrl || location.href.split(/[?#]/)[0];
  }
  // 結果卡上的網址：去掉 https:// 與 index.html；本機開啟（file://）時改成搜尋提示
  function cardUrl() {
    const u = baseUrl();
    if (!/^https?:/.test(u)) return "搜尋「2027 新年名字籤 CCT」";
    return u.replace(/^https?:\/\//, "").replace(/index\.html$/, "");
  }
  function shareUrl(f) {
    return baseUrl() + "?r=" + f.code;
  }

  // mine=true：自己輸入名字抽的（結果卡印名字，只在本機畫）；false：開別人分享的連結
  function show(f, displayName, mine) {
    const who = mine ? `${displayName} 的 2027 新年籤` : "朋友抽到的 2027 新年籤";
    $("r-who").textContent = mine ? who : who + "｜輸入你的名字，換你抽一支 👆";
    $("r-no").textContent = f.no;
    $("r-kw").textContent = `「${f.keyword.w}」`;
    $("r-kd").textContent = f.keyword.d;
    $("r-pw").textContent = f.prize.w;
    $("r-pd").textContent = f.prize.d;
    $("r-advice").textContent = f.advice;
    const cardReport = NFCard.render($("card"), { who, f, url: cardUrl() });
    $("card-img").hidden = true;
    $("save-hint").hidden = true;
    last = { f, mine, cardReport };
    $("share-preview").textContent = shareText();
    $("result").hidden = false;
    try {
      history.replaceState(null, "", "?r=" + f.code); // 只有籤的編號，沒有名字
    } catch (_) {}
    return last;
  }

  function drawFromInput() {
    const raw = $("nf-input").value;
    const f = NF.draw(raw);
    if (!f) {
      toast("先輸入一個名字");
      $("nf-input").focus();
      return null;
    }
    const r = show(f, raw.trim().replace(/\s+/g, " "), true);
    track("draw");
    return r;
  }

  function shareText() {
    const f = last.f;
    return `我的 2027 新年名字籤：年度關鍵字「${f.keyword.w}」，尾牙會抽到「${f.prize.w}」！\n職場建議：${f.advice}\n輸入你的名字抽一支 👉 ${shareUrl(f)}`;
  }

  function saveImage() {
    track("share_image");
    const canvas = $("card");
    const name = `2027新年名字籤_${last.f.keyword.w.replace(/\s+/g, "")}.png`; // 檔名不含名字
    const done = (url) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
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

  function init() {
    const sp = $("lnk-sponsor");
    if (CFG.sponsorUrl) {
      sp.href = CFG.sponsorUrl;
      sp.onclick = () => track("sponsor_click");
    } else sp.hidden = true;
    const more = $("more-games");
    for (const g of CFG.moreGames || []) {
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
    $("btn-draw").onclick = () => {
      if (drawFromInput()) $("result").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    $("nf-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) $("btn-draw").click();
    });
    $("btn-save").onclick = saveImage;
    $("btn-copy").onclick = copyShare;
    $("btn-again").onclick = () => {
      $("nf-input").value = "";
      $("entry").scrollIntoView({ behavior: "smooth" });
      $("nf-input").focus();
    };
    const f = NF.fromCode(new URLSearchParams(location.search).get("r"));
    if (f) show(f, "", false);
  }

  window.NFApp = { show, drawFromInput, shareText, shareUrl, get last() { return last; } };
  init();

  if (/[?&]autotest=/.test(location.search)) {
    window.NF_AUTOTEST = true;
    const sc = document.createElement("script");
    sc.src = "../tests/autotest.js";
    document.body.appendChild(sc);
  }
})();
