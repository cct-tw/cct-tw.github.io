// 結果卡：1080×1350（IG 貼文 4:5）。文字排版沿用第 1 款的 XBCard.textBox（自動換行、放不下自動縮字、最後才截斷）。
(function (root) {
  "use strict";
  const { textBox, W, H } = root.XBCard;
  const MAIN = "#b4235a";

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // info: {pct, cnt, onein, comment, conds:[字串], funnel:[{label, ratio}], url, where:「全台」或縣市名}
  function render(canvas, info) {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const report = { truncated: [], overflow: false, texts: [] };
    const where = info.where || "全台";
    const track = (name, r) => {
      if (r.truncated) report.truncated.push(name);
      if (r.overflow) report.overflow = true;
      return r;
    };

    // 背景
    ctx.fillStyle = MAIN;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(W - 90 - (i % 3) * 30, 90 + i * 14, 150 - i * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    const cx = 40, cy = 150, cw = W - 80, ch = H - 150 - 110;
    ctx.fillStyle = "#fffdfb";
    roundRect(ctx, cx, cy, cw, ch, 36);
    ctx.fill();

    track("header", textBox(ctx, "擇偶條件現實檢測器", 52, 44, 820, 64, { size: 50, weight: 800, color: "#fff" }));
    report.texts.push(`我的理想對象，${where === "全台" ? "全台灣" : where}有幾位？`);
    track("sub", textBox(ctx, report.texts[report.texts.length - 1], 52, 102, 820, 40, { size: 28, weight: 500, color: "rgba(255,255,255,.88)" }));
    ctx.font = "84px sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText("💘", W - 160, 40);

    const ix = cx + 50, iw = cw - 100;
    let y = cy + 40;

    // 條件
    track("conds-h", textBox(ctx, "我的條件", ix, y, iw, 40, { size: 28, weight: 800, color: MAIN }));
    y += 44;
    const conds = track("conds", textBox(ctx, info.conds.join("・"), ix, y, iw, 130, { size: 32, minSize: 22, weight: 600, color: "#333", lh: 1.45 }));
    y += conds.height + 26;

    // 大數字
    track("pct", textBox(ctx, info.pct, ix, y, iw, 170, { size: 150, minSize: 80, weight: 900, color: MAIN, lh: 1.1, align: "center" }));
    y += 176;
    report.texts.push(`${where}${info.cnt}符合` + (info.onein ? `（約每 ${info.onein.toLocaleString("en-US")} 人有 1 位）` : ""));
    track("cnt", textBox(ctx, report.texts[report.texts.length - 1], ix, y, iw, 56, { size: 36, minSize: 24, weight: 700, color: "#222", align: "center" }));
    y += 76;

    // 評語
    const q = textBox(ctx, info.comment, ix + 28, 0, iw - 56, 120, { size: 36, minSize: 26, weight: 800, lh: 1.45, draw: false });
    ctx.fillStyle = MAIN + "1a";
    roundRect(ctx, ix, y, iw, q.height + 40, 20);
    ctx.fill();
    ctx.fillStyle = MAIN;
    ctx.fillRect(ix, y + 14, 8, q.height + 12);
    track("comment", textBox(ctx, info.comment, ix + 28, y + 20, iw - 56, 120, { size: 36, minSize: 26, weight: 800, color: MAIN, lh: 1.45 }));
    y += q.height + 40 + 30;

    // 漏斗條
    const bottom = cy + ch - 70;
    const rows = info.funnel;
    const per = Math.min(62, (bottom - y) / Math.max(1, rows.length));
    for (const r of rows) {
      const labW = 300, barX = ix + labW, barW = iw - labW - 150;
      track("f-label", textBox(ctx, r.label, ix, y, labW - 16, per - 22, { size: 26, minSize: 18, weight: 600, color: "#444" }));
      ctx.fillStyle = "#eadbd6";
      roundRect(ctx, barX, y + 8, barW, 20, 10);
      ctx.fill();
      ctx.fillStyle = MAIN;
      roundRect(ctx, barX, y + 8, Math.max(20, barW * Math.max(0, Math.min(1, r.ratio))), 20, 10);
      ctx.fill();
      track("f-val", textBox(ctx, r.pctText, barX + barW + 12, y, 138, per - 22, { size: 26, minSize: 18, weight: 700, color: "#444" }));
      y += per;
    }
    track("src", textBox(ctx, "資料：內政部 114 年底人口、主計總處 113 年薪資與就業、國健署身高調查；收入與身高為粗估", ix, cy + ch - 62, iw, 44, { size: 20, minSize: 16, color: "#888", lh: 1.3 }));

    track("url", textBox(ctx, `測測你的條件：${info.url}`, 52, H - 96, W - 104, 40, { size: 26, minSize: 18, weight: 600, color: "#fff" }));
    track("sign", textBox(ctx, "CCT｜Chin", 52, H - 54, W - 104, 36, { size: 24, weight: 500, color: "rgba(255,255,255,.8)" }));
    return report;
  }

  root.MCCard = { render, W, H };
})(window);
