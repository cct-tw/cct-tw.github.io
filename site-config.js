// 全站設定：上線前由股東／行銷部填入。空字串或含 PLACEHOLDER ＝ 不顯示（按鈕會變成「即將上架」）。
window.CCT_SITE = {
  // 網站正式網址（不含結尾 /），例如 "https://<帳號>.github.io/autoearn-sites"【上線前填】
  // deploy.sh 會用它產生 canonical、og:url、og:image 絕對網址與 sitemap.xml；空字串＝略過（會警告）
  baseUrl: "https://cct-tw.github.io",
  // R1 付費版《2027 台灣小編行事曆》Portaly 商品頁【佔位，等股東開 Portaly】
  calendarBuyUrl: "https://portaly.cc/cct88/product/e8OEDXSUJ1Jk8pdJ9dSt",
  // 「請 Chin 喝杯咖啡」贊助頁【佔位】
  sponsorUrl: "https://portaly.cc/cct88",
  // 流量統計（見 ventures/_shared/analytics-options.md）。預設空＝不送任何資料。
  //   provider: "goatcounter"，code: "<你的代號>"（會送到 https://<code>.goatcounter.com/count）
  //   provider: "cloudflare"， token: "<Cloudflare Web Analytics token>"
  //   provider: "abacus"，     code: "<namespace>"（免帳號過渡計數，見 analytics-noaccount.md；只送 <頁面>.<事件>.<台灣日期> 計數 +1）
  // 這一行必須維持單行：set_analytics.py 靠它切換。
  analytics: { provider: "abacus", code: "cct-tw-0dr9bf", token: "" },
};
(function () {
  var C = window.CCT_SITE, ok = function (u) { return u && u.indexOf("PLACEHOLDER") < 0; };
  // 1) 有 data-link="calendarBuyUrl" 這類屬性的連結，依設定填網址或停用
  document.addEventListener("DOMContentLoaded", function () {
    var els = document.querySelectorAll("[data-link]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i], u = C[el.getAttribute("data-link")];
      if (ok(u)) { el.href = u; el.removeAttribute("aria-disabled"); }
      else { el.removeAttribute("href"); el.setAttribute("aria-disabled", "true"); el.textContent = el.getAttribute("data-off") || "即將上架"; }
    }
  });
  // 2) 流量統計（不使用 cookie、不記個資）
  var a = C.analytics || {}, s;
  if (location.protocol === "file:") return; // 本機預覽不送
  if (a.provider === "goatcounter" && a.code) {
    s = document.createElement("script"); s.async = true;
    s.src = "https://gc.zgo.at/count.js"; s.setAttribute("data-goatcounter", "https://" + a.code + ".goatcounter.com/count");
    document.head.appendChild(s);
  } else if (a.provider === "abacus" && a.code) {
    // Abacus：每個計數器 = <namespace>/<key>，GET 一次 +1。只送固定格式的 key，不送網址參數、輸入內容、完整來源網址。
    var AB = "https://abacus.jasoncameron.dev/hit/" + a.code + "/";
    var day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, ""); // 台灣時間日期
    var hit = function (k) {
      k = String(k).replace(/[^A-Za-z0-9_.-]/g, "_").slice(0, 64);
      try { fetch(AB + k, { mode: "no-cors", keepalive: true }); } catch (_) {}
    };
    // 頁面名：路徑各段用 - 連接，去掉 .html／index；首頁 = home；404 頁一律 404（不把使用者打錯的網址送出去）
    var page = /找不到這一頁/.test(document.title) ? "404" :
      (location.pathname.replace(/index\.html$/, "").replace(/\.html$/, "").split("/").filter(Boolean).join("-")
        .replace(/[^A-Za-z0-9_-]/g, "").slice(0, 30) || "home");
    // 來源只分固定桶，不送網址
    var refBucket = function (r) {
      var h = ""; try { h = r ? new URL(r).hostname.toLowerCase() : ""; } catch (_) { return "other"; }
      if (!h) return "direct";
      if (h === location.hostname) return "internal";
      var rules = [["threads", /(^|\.)threads\.(net|com)$/], ["facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me)$/], ["instagram", /(^|\.)instagram\.com$/],
        ["line", /(^|\.)line\.me$/], ["google", /(^|\.)google\.[a-z.]+$/], ["ptt", /(^|\.)ptt\.cc$/], ["dcard", /(^|\.)dcard\.tw$/]];
      for (var i = 0; i < rules.length; i++) if (rules[i][1].test(h)) return rules[i][0];
      return "other";
    };
    hit(page + ".pv." + day);
    hit(page + ".ref_" + refBucket(document.referrer) + "." + day);
    // 沿用 GoatCounter 的 data-goatcounter-click 屬性：按一下送 <屬性值>.<日期>
    document.addEventListener("click", function (e) {
      var el = e.target && e.target.closest && e.target.closest("[data-goatcounter-click]");
      if (el) hit(el.getAttribute("data-goatcounter-click") + "." + day);
    }, true);
  } else if (a.provider === "cloudflare" && a.token) {
    s = document.createElement("script"); s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js"; s.setAttribute("data-cf-beacon", JSON.stringify({ token: a.token }));
    document.head.appendChild(s);
  }
})();
