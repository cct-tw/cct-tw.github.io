// 站台設定：上線前由股東／行銷部填入真實網址。空字串＝不顯示該連結。
window.XB_CONFIG = {
  // 「請 Chin 喝杯咖啡」贊助連結（Portaly，等股東開通後填入）。目前空字串＝卡片不顯示
  sponsorUrl: "https://portaly.cc/cct88",
  // R1「2027 小編行事曆」導流：CCT 站內介紹頁（部署後是 /calendar/，有免費版下載與購買連結）
  r1Url: "../calendar/",
  // 「再玩一款」：CCT 遊戲站互相推薦。相對路徑在部署後是 /mate-check/、/name-fortune/
  moreGames: [
    { title: "擇偶條件現實檢測器", desc: "你的理想對象，全台灣有幾位？用政府開放資料算給你看", url: "../mate-check/" },
    { title: "2027 新年名字籤", desc: "輸入名字抽一支 2027 籤", url: "../name-fortune/" },
  ],
  // 正式網址（分享文字、結果卡上會用到）。空字串＝用目前頁面網址
  siteUrl: "https://cct-tw.github.io/xiaobian/",
  // 隱私友善的流量統計【佔位】：
  //   provider: "" 不送任何資料（預設）
  //   provider: "goatcounter"，endpoint: "https://<code>.goatcounter.com/count"
  //   provider: "plausible"，  domain: "<你的網域>"
  // 只記事件名稱（start / finish / ending_<id> / share_* / sponsor_click / r1_click / more_click），不記個資、不用 cookie。
  //   provider: "abacus"，     endpoint: "https://abacus.jasoncameron.dev/hit/<namespace>"（免帳號過渡計數；由 set_analytics.py --abacus 填入）
  // analytics 必須維持單行：set_analytics.py 靠它切換。
  analytics: { provider: "abacus", endpoint: "https://abacus.jasoncameron.dev/hit/cct-tw-0dr9bf", domain: "" },
};
