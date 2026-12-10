// 擇偶條件現實檢測器：畫面與互動（不收集任何個資；條件只存在網址參數裡，方便分享同一組條件）
(function () {
  "use strict";
  const D = window.MC_DATA;
  const CFG = window.MC_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const DIM = D.dims;
  let last = null; // {q, st, info, seed}

  // Abacus 免帳號計數（過渡方案，見 ventures/_shared/analytics-noaccount.md）：
  // GET <endpoint>/<遊戲>.<事件>.<台灣日期>，只送固定格式的 key；不送網址參數、作答內容、名字、完整來源網址。file: 不送。
  const AB_GAME = "mate-check";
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

  function track(name) {
    const a = CFG.analytics || {};
    try {
      if (window.MC_AUTOTEST) return;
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
      if (window.MC_AUTOTEST) return;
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

  function opt(sel, value, label) {
    const o = document.createElement("option");
    o.value = value;
    o.textContent = label;
    sel.appendChild(o);
  }
  const ageLabel = (a) => a.replace("~", "–").replace("歲", "");

  function fillSelects() {
    DIM.age.forEach((a, i) => {
      opt($("age-from"), a, a.split("~")[0] + " 歲");
      opt($("age-to"), a, a.split("~")[1].replace("歲", " 歲"));
    });
    $("age-from").value = "25~29歲";
    $("age-to").value = "30~34歲";
    opt($("edu"), "", "不限");
    DIM.edu.forEach((e) => opt($("edu"), e, e + (e === "國小以下" ? "" : "以上")));
    opt($("income"), "", "不限");
    D.income.thresholds.forEach((t) => opt($("income"), t, `${t} 萬以上（月均約 ${Math.round(t / 12 * 10) / 10} 萬）`));
    opt($("height"), "", "不限");
    D.height.thresholds.forEach((h) => opt($("height"), h, `${h} 公分以上`));
    DIM.county.forEach((c) => opt($("county"), c, c));
  }

  function readForm() {
    const sex = document.querySelector('input[name="sex"]:checked').value;
    let af = DIM.age.indexOf($("age-from").value), at = DIM.age.indexOf($("age-to").value);
    if (af > at) [af, at] = [at, af];
    const marital = [...document.querySelectorAll("#marital input:checked")].map((x) => x.value);
    return {
      sex,
      ageFrom: DIM.age[af],
      ageTo: DIM.age[at],
      marital: marital.length ? marital : ["未婚"],
      eduMin: $("edu").value || null,
      income: $("income").value ? Number($("income").value) : null,
      height: $("height").value ? Number($("height").value) : null,
      county: $("county").value || "全國",
    };
  }

  function writeForm(q) {
    for (const r of document.querySelectorAll('input[name="sex"]')) r.checked = r.value === q.sex;
    $("age-from").value = q.ageFrom;
    $("age-to").value = q.ageTo;
    for (const c of document.querySelectorAll("#marital input")) c.checked = q.marital.includes(c.value);
    $("edu").value = q.eduMin || "";
    $("income").value = q.income || "";
    $("height").value = q.height || "";
    $("county").value = q.county;
  }

  // 網址參數 ⇄ 條件（只有條件，沒有任何個資）
  function toParams(q) {
    const p = new URLSearchParams();
    p.set("s", q.sex === "男" ? "m" : "f");
    p.set("a", DIM.age.indexOf(q.ageFrom) + "-" + DIM.age.indexOf(q.ageTo));
    p.set("m", q.marital.map((x) => DIM.marital.indexOf(x)).join(""));
    if (q.eduMin) p.set("e", DIM.edu.indexOf(q.eduMin));
    if (q.income) p.set("i", q.income);
    if (q.height) p.set("h", q.height);
    if (q.county !== "全國") p.set("c", DIM.county.indexOf(q.county));
    return p.toString();
  }
  function fromParams(search) {
    const p = new URLSearchParams(search);
    if (!p.get("s")) return null;
    try {
      const [a0, a1] = (p.get("a") || "1-2").split("-").map(Number);
      const q = {
        sex: p.get("s") === "f" ? "女" : "男",
        ageFrom: DIM.age[a0] || DIM.age[1],
        ageTo: DIM.age[a1] || DIM.age[2],
        marital: (p.get("m") || "0").split("").map((i) => DIM.marital[+i]).filter((x) => x && x !== "有偶"),
        eduMin: p.has("e") ? DIM.edu[+p.get("e")] || null : null,
        income: D.income.thresholds.includes(+p.get("i")) ? +p.get("i") : null,
        height: D.height.thresholds.includes(+p.get("h")) ? +p.get("h") : null,
        county: p.has("c") ? DIM.county[+p.get("c")] || "全國" : "全國",
      };
      if (!q.marital.length) q.marital = ["未婚"];
      return q;
    } catch (_) {
      return null;
    }
  }

  function baseUrl() {
    return CFG.siteUrl || location.href.split(/[?#]/)[0];
  }
  // 結果卡上的網址：去掉 https:// 與 index.html；本機開啟（file://）時改成搜尋提示
  function cardUrl() {
    const u = baseUrl();
    if (!/^https?:/.test(u)) return "搜尋「擇偶條件現實檢測器 CCT」";
    return u.replace(/^https?:\/\//, "").replace(/index\.html$/, "");
  }
  function shareUrl(q) {
    return baseUrl() + "?" + toParams(q);
  }

  function condList(q) {
    const who = q.sex === "男" ? "男生" : "女生";
    const age = q.ageFrom === q.ageTo ? ageLabel(q.ageFrom) + " 歲" : `${q.ageFrom.split("~")[0]}–${q.ageTo.split("~")[1].replace("歲", "")} 歲`;
    const out = [`${age}${who}`, q.marital.join("或")];
    if (q.eduMin) out.push(q.eduMin + (q.eduMin === "國小以下" ? "" : "以上"));
    if (q.income) out.push(`年薪 ${q.income} 萬以上`);
    if (q.height) out.push(`身高 ${q.height} 以上`);
    if (q.county !== "全國") out.push(`戶籍${q.county}`);
    return out;
  }

  function hash(str) {
    let h = 2166136261;
    for (const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }

  // 地區用詞：全國＝「全台」，其他用縣市名（QA 11-29 M1／11-30 F1）
  function where(q) {
    return q.county === "全國" ? "全台" : q.county;
  }

  function funnelRows(q, st) {
    const rows = [
      [`${where(q)} ${condList(q)[0]}`, st.base],
      [q.marital.join("或"), st.marital],
    ];
    if (q.eduMin) rows.push([condList(q)[2], st.edu]);
    if (q.income) rows.push([`年薪 ${q.income} 萬以上`, st.income]);
    if (q.height) rows.push([`身高 ${q.height} 以上`, st.height]);
    return rows.map(([label, n]) => ({ label, n, ratio: st.base ? n / st.base : 0, pctText: MC.fmtPct(st.base ? n / st.base : 0) }));
  }

  function run(q, push) {
    const st = MC.count(D, q);
    const ratio = st.base ? st.height / st.base : 0;
    const seed = hash(toParams(q));
    const info = {
      pct: MC.fmtPct(ratio),
      cnt: MC.fmtCount(st.height),
      onein: MC.oneIn(ratio),
      comment: MC.comment(ratio, seed),
      conds: condList(q),
      funnel: funnelRows(q, st),
      url: cardUrl(),
      where: where(q),
    };
    $("r-pct").textContent = info.pct;
    $("r-cnt").textContent = `${info.where}${info.cnt}符合`;
    $("r-onein").textContent = info.onein ? `大約每 ${info.onein.toLocaleString("en-US")} 位${info.where === "全台" ? "" : info.where + " "}${condList(q)[0]}有 1 位` : "";
    $("r-comment").textContent = info.comment;
    const ol = $("funnel");
    ol.innerHTML = "";
    for (const r of info.funnel) {
      const li = document.createElement("li");
      const t = document.createElement("div");
      t.className = "t";
      const a = document.createElement("span");
      a.textContent = r.label;
      const b = document.createElement("span");
      b.textContent = `${MC.fmtCount(r.n)}｜${r.pctText}`;
      t.append(a, b);
      const bar = document.createElement("div");
      bar.className = "bar";
      const i = document.createElement("i");
      i.style.width = Math.max(0, Math.min(100, r.ratio * 100)) + "%";
      bar.appendChild(i);
      li.append(t, bar);
      ol.appendChild(li);
    }
    const cardReport = MCCard.render($("card"), info);
    $("card-img").hidden = true;
    $("save-hint").hidden = true;
    last = { q, st, ratio, info, cardReport };
    $("share-preview").textContent = shareText();
    $("result").hidden = false;
    if (push !== false) {
      try {
        history.replaceState(null, "", "?" + toParams(q));
      } catch (_) {}
    }
    track("calc");
    return last;
  }

  function shareText() {
    const { q, info } = last;
    return `我的擇偶條件：${info.conds.join("、")}\n${info.where}${info.cnt}符合，比例 ${info.pct}。\n「${info.comment}」\n你的條件有幾個人？👉 ${shareUrl(q)}`;
  }

  function saveImage() {
    track("share_image");
    const canvas = $("card");
    const name = `擇偶條件現實檢測_${last.info.pct.replace(/[^\d.]/g, "") || "0"}.png`;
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

  function setLink(a, url, ev) {
    if (!url) {
      a.hidden = true;
      return;
    }
    a.href = url;
    a.onclick = () => track(ev);
  }

  function fillFooter() {
    const ul = $("sources");
    for (const [k, s] of Object.entries(D.sources)) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = s.name;
      li.append(`${k} `, a, `（${s.year}）`);
      ul.appendChild(li);
    }
    const more = $("more-games");
    for (const g of CFG.moreGames || []) {
      const a = document.createElement("a");
      a.className = "mon-card";
      a.href = g.url;
      a.onclick = () => track("more_click");
      const b = document.createElement("b");
      b.textContent = "🎮 " + g.title;
      const sm = document.createElement("small");
      sm.textContent = g.desc;
      a.append(b, document.createElement("br"), sm);
      more.appendChild(a);
    }
  }

  function init() {
    fillSelects();
    fillFooter();
    setLink($("lnk-sponsor"), CFG.sponsorUrl, "sponsor_click");
    $("btn-calc").onclick = () => {
      run(readForm());
      $("result").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    $("btn-save").onclick = saveImage;
    $("btn-copy").onclick = copyShare;
    $("btn-again").onclick = () => $("form").scrollIntoView({ behavior: "smooth" });
    const q = fromParams(location.search);
    if (q) {
      writeForm(q);
      run(q, false);
    }
  }

  window.MCApp = { run, readForm, writeForm, toParams, fromParams, shareText, get last() { return last; } };
  init();

  if (/[?&]autotest=/.test(location.search)) {
    window.MC_AUTOTEST = true;
    const sc = document.createElement("script");
    sc.src = "../tests/autotest.js";
    document.body.appendChild(sc);
  }
})();
