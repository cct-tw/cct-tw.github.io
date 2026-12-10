// 站台設定：上線前由股東／行銷部填入。空字串＝不顯示該連結。
window.NF_CONFIG = {
  // 「請 Chin 喝杯咖啡」贊助連結（Portaly，等股東開通後填入真網址）。
  // 空字串＝贊助卡整張隱藏（QA F7：沒有真網址前不能讓使用者點到 404）。
  sponsorUrl: "https://portaly.cc/cct88",
  // 「再玩一款」：CCT 遊戲站互相推薦。相對路徑在部署後是 /xiaobian/、/mate-check/
  moreGames: [
    { title: "小編人生模擬器", desc: "抽到職場籤了？來看看你當小編會走到哪個結局（13 種）", url: "../xiaobian/" },
    { title: "擇偶條件現實檢測器", desc: "你的理想對象，全台灣有幾位？用政府開放資料算給你看", url: "../mate-check/" },
  ],
  // 正式網址（分享文字、結果卡上會用到）。空字串＝用目前頁面網址
  siteUrl: "https://cct-tw.github.io/name-fortune/",
  // 隱私友善的流量統計【佔位】：provider "" ＝ 不送任何資料（預設）；可改 "goatcounter"／"plausible"
  // 只記事件名稱（draw / share_image / share_text / sponsor_click / more_click），絕不送名字、不用 cookie。
  //   provider: "abacus"，     endpoint: "https://abacus.jasoncameron.dev/hit/<namespace>"（免帳號過渡計數；由 set_analytics.py --abacus 填入）
  // analytics 必須維持單行：set_analytics.py 靠它切換。
  analytics: { provider: "abacus", endpoint: "https://abacus.jasoncameron.dev/hit/cct-tw-0dr9bf", domain: "" },
};
