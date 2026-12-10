// 站台設定：上線前由股東／行銷部填入。空字串＝不顯示該連結。
window.MC_CONFIG = {
  // 「請 Chin 喝杯咖啡」贊助連結（Portaly，等股東開通）。空字串＝贊助卡隱藏（QA 11-30 F7：沒有真網址前不可連到佔位／404）
  sponsorUrl: "https://portaly.cc/cct88",
  // 站內其他遊戲（CCT 遊戲站互相推薦）。相對路徑在部署後是 /xiaobian/
  moreGames: [
    { title: "小編人生模擬器", desc: "從實習小編到行銷總監，13 種結局", url: "../xiaobian/" },
    { title: "2027 新年名字籤", desc: "輸入名字抽一支 2027 籤", url: "../name-fortune/" },
  ],
  // 正式網址（分享文字、結果卡上會用到）。空字串＝用目前頁面網址
  siteUrl: "https://cct-tw.github.io/mate-check/",
  // 隱私友善的流量統計【佔位】：provider "" ＝ 不送任何資料（預設）；可改 "goatcounter"／"plausible"
  // 只記事件名稱（calc / share_image / share_text / sponsor_click / more_click），不記使用者選的條件、不用 cookie。
  //   provider: "abacus"，     endpoint: "https://abacus.jasoncameron.dev/hit/<namespace>"（免帳號過渡計數；由 set_analytics.py --abacus 填入）
  // analytics 必須維持單行：set_analytics.py 靠它切換。
  analytics: { provider: "abacus", endpoint: "https://abacus.jasoncameron.dev/hit/cct-tw-0dr9bf", domain: "" },
};
