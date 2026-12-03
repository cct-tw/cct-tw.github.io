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
  analytics: { provider: "", code: "", token: "" },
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
  } else if (a.provider === "cloudflare" && a.token) {
    s = document.createElement("script"); s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js"; s.setAttribute("data-cf-beacon", JSON.stringify({ token: a.token }));
    document.head.appendChild(s);
  }
})();
