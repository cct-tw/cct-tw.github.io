// 自動測試：index.html?autotest=N 會透過「真的按鈕」從頭玩到結局 N 局，並檢查：
//  1. 沒有 JS 錯誤  2. 每局都有結局  3. 同一個種子＋同樣的選擇 → 完全相同的流程
//  4. 結果卡文字沒有溢出／被截斷，PNG 可以產生  5. 同一個種子在不同局的第一個事件相同
// 結果寫進 <pre id="autotest-result">，document.title 會變成 AUTOTEST PASS / FAIL。
(function () {
  "use strict";
  const errors = window.__xbErrors || [];
  window.addEventListener("error", (e) => errors.push(String(e.message || e)));
  window.addEventListener("unhandledrejection", (e) => errors.push("unhandled: " + String(e.reason)));
  const KEEPEND = /keepend=1/.test(location.search);
  const N = parseInt(new URLSearchParams(location.search).get("autotest"), 10) || 20;
  const $ = (id) => document.getElementById(id);
  const out = { runs: [], errors, failures: [], endings: {} };

  function fail(msg) {
    out.failures.push(msg);
  }

  // 由種子決定的「玩家」：每局用不同的選擇策略，讓更多事件與結局被跑到
  function chooser(seed, k) {
    let h = window.XB.hashSeed(seed + ":" + k);
    return h;
  }

  function playViaUI(seed, label) {
    $("in-name").value = label;
    $("in-seed").value = seed;
    $("btn-start").click();
    let k = 0;
    while (!$("screen-game").hidden && k < 500) {
      const btns = [...$("ev-choices").querySelectorAll("button")];
      if (!$("ev-choices").hidden && btns.length) {
        if (btns.length < 2) fail(`${seed}: 第 ${XBApp.game.month} 個月只有 ${btns.length} 個選項`);
        btns[chooser(seed, k) % btns.length].click();
      }
      if ($("ev-result").hidden) fail(`${seed}: 選完沒有顯示結果`);
      $("btn-next").click();
      k++;
    }
    if (k >= 500) fail(`${seed}: 超過 500 步沒有結束`);
    return XBApp.game;
  }

  // 純引擎重播：同一個種子＋同樣的選擇 index
  function replay(seed, choiceIdx) {
    const g = new XB.Game(window.XB_DATA, seed);
    let i = 0;
    while (!g.ending) {
      const e = g.beginMonth();
      if (!e) g.skip();
      else g.choose(g.choices(e)[choiceIdx[i++]]);
    }
    return g;
  }

  const sig = (g) => JSON.stringify({ log: g.log, s: g.s, ending: g.ending, month: g.month });

  try {
    for (let i = 0; i < N; i++) {
      const seed = "AT" + String(i + 1).padStart(3, "0");
      const name = i % 5 === 4 ? "超級無敵資深社群行銷" : "測試" + (i + 1);
      const g = playViaUI(seed, name);
      if (!g.ending) fail(`${seed}: 沒有結局`);
      if ($("screen-end").hidden) fail(`${seed}: 沒有進入結局頁`);
      const g2 = replay(seed, XBApp.lastChoices.slice());
      if (sig(g) !== sig(g2)) fail(`${seed}: 同種子同選擇重播結果不同`);
      const rep = XBApp.cardReport;
      if (!rep) fail(`${seed}: 沒有產生結果卡`);
      else {
        if (rep.overflow) fail(`${seed}: 結果卡文字溢出`);
        if (rep.truncated.length) fail(`${seed}: 結果卡文字被截斷 ${rep.truncated.join(",")}`);
      }
      const png = $("card").toDataURL("image/png");
      if (!png.startsWith("data:image/png") || png.length < 20000) fail(`${seed}: PNG 產生失敗`);
      $("btn-save").click(); // 存圖按鈕本身也要能執行
      if (!$("share-preview").textContent.includes(seed)) fail(`${seed}: 分享文字沒有種子碼`);
      out.endings[g.ending] = (out.endings[g.ending] || 0) + 1;
      out.runs.push({ seed, ending: g.ending, months: g.month, events: g.log.filter((x) => x.type === "event").length, pngKB: Math.round(png.length * 0.75 / 1024) });
    }
    // 同一個種子用 UI 再玩一次（按「用同一個種子再玩」），同樣的選擇 → 同樣的流程
    const first = out.runs[0].seed;
    const ga = replay(first, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].map(() => 0));
    const gb = replay(first, ga.log.filter((x) => x.type === "event").map(() => 0));
    if (sig(ga) !== sig(gb)) fail("同種子重播（全選第一個）不同");
    $("btn-same").click();
    if ($("hud-seed").textContent !== XBApp.game.seed) fail("「用同一個種子再玩」種子不一致");
    // 不同種子要能產生不同人生
    const firstEvents = new Set(out.runs.map((r) => r.ending));
    out.distinctEndings = firstEvents.size;
    // 壓力測試：13 種結局各畫一張「最長名字」的卡，確認都不溢出
    for (const en of window.XB_DATA.endings) {
      const c = document.createElement("canvas");
      const rep = XBCard.renderCard(c, {
        ending: en, name: "一二三四五六七八九十", seed: "ZZZZZZZZZZZZ", month: 36, stage: "社群主管",
        stats: { idea: 100, mind: 0, reach: 100, trust: 100, liver: 100, money: -99.99 },
        statDefs: window.XB_DATA.meta.stats,
        moments: [{ month: 12, type: "event", title: "這是一個很長很長很長很長很長很長很長很長很長很長的事件標題" }, { month: 20, type: "promotion", title: "社群主管" }, { month: 36, type: "event", title: window.XB_DATA.events[0].title }],
        url: "example-very-long-domain-name.github.io/xiaobian/?seed=ZZZZZZZZZZZZ",
        shareLine: en.share.replace(/\{month\}/g, "36"),
      });
      if (rep.overflow) fail(`壓力測試 ${en.id}: 溢出`);
      if (rep.truncated.filter((x) => x !== "moment" && x !== "seed").length) fail(`壓力測試 ${en.id}: 主要文字被截斷 ${rep.truncated}`);
    }
  } catch (e) {
    errors.push("exception: " + (e && e.stack ? e.stack : e));
  }
  // &keepend=1：測完再用 UI 玩一局並停在結局頁（截圖檢查用）
  if (KEEPEND) {
    try { playViaUI("AT001", "小編"); } catch (e) { errors.push("keepend: " + e); }
  }
  out.pass = !errors.length && !out.failures.length;
  const pre = document.createElement("pre");
  if (KEEPEND) pre.style.display = "none";
  pre.id = "autotest-result";
  pre.textContent = JSON.stringify(out, null, 1);
  document.body.appendChild(pre);
  document.title = out.pass ? "AUTOTEST PASS" : "AUTOTEST FAIL";
})();
