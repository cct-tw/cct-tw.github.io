// 結果卡：1080×1350（IG 貼文 4:5）。文字排版沿用第 1 款的 XBCard.textBox（自動換行、放不下自動縮字、最後才截斷）。
// 名字只畫在使用者自己手機上的 canvas 裡，不會上傳。
(function (root) {
  "use strict";
  const { textBox, W, H } = root.XBCard;
  const RED = "#b3261e", GOLD = "#e8b23a", INK = "#3a2a1a";

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // info: {who, f（NF.draw 的結果）, url}
  function render(canvas, info) {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const f = info.f;
    const report = { truncated: [], overflow: false };
    const track = (name, r) => {
      if (r.truncated) report.truncated.push(name);
      if (r.overflow) report.overflow = true;
      return r;
    };

    // 背景：紅底＋金色圓點
    ctx.fillStyle = RED;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(232,178,58,0.16)";
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(W - 90 - (i % 3) * 30, 90 + i * 14, 150 - i * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    const cx = 40, cy = 150, cw = W - 80, ch = H - 150 - 110;
    ctx.fillStyle = "#fffaf0";
    roundRect(ctx, cx, cy, cw, ch, 36);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    roundRect(ctx, cx + 14, cy + 14, cw - 28, ch - 28, 26);
    ctx.stroke();

    track("header", textBox(ctx, "2027 新年名字籤", 52, 40, 820, 64, { size: 52, weight: 800, color: "#fff" }));
    track("who", textBox(ctx, info.who, 52, 102, 820, 40, { size: 30, minSize: 20, weight: 600, color: "rgba(255,255,255,.9)" }));
    ctx.font = "84px sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText("🧧", W - 160, 36);

    const ix = cx + 60, iw = cw - 120;
    let y = cy + 50;

    // 年度關鍵字
    track("k-h", textBox(ctx, `第 ${f.no} 籤｜2027 年度關鍵字`, ix, y, iw, 40, { size: 30, weight: 800, color: RED, align: "center" }));
    y += 62;
    track("kw", textBox(ctx, `「${f.keyword.w}」`, ix, y, iw, 150, { size: 120, minSize: 70, weight: 900, color: RED, lh: 1.15, align: "center" }));
    y += 172;
    track("kd", textBox(ctx, f.keyword.d, ix, y, iw, 110, { size: 34, minSize: 26, weight: 500, color: INK, lh: 1.5, align: "center" }));
    y += 142;

    // 分隔線
    ctx.fillStyle = GOLD;
    ctx.fillRect(ix + iw / 2 - 120, y, 240, 5);
    y += 52;

    // 尾牙
    track("p-h", textBox(ctx, "🎁 尾牙會抽到", ix, y, iw, 40, { size: 30, weight: 800, color: RED }));
    y += 56;
    track("pw", textBox(ctx, f.prize.w, ix, y, iw, 72, { size: 58, minSize: 40, weight: 900, color: INK, lh: 1.2 }));
    y += 86;
    track("pd", textBox(ctx, f.prize.d, ix, y, iw, 96, { size: 32, minSize: 24, weight: 500, color: "#5a4a3a", lh: 1.45 }));
    y += 122;

    // 職場建議（色塊）
    track("a-h", textBox(ctx, "💼 一句職場建議", ix, y, iw, 40, { size: 30, weight: 800, color: RED }));
    y += 58;
    const q = textBox(ctx, f.advice, ix + 28, 0, iw - 56, 110, { size: 36, minSize: 26, weight: 800, lh: 1.45, draw: false });
    ctx.fillStyle = "rgba(179,38,30,0.08)";
    roundRect(ctx, ix, y, iw, q.height + 40, 20);
    ctx.fill();
    ctx.fillStyle = RED;
    ctx.fillRect(ix, y + 14, 8, q.height + 12);
    track("advice", textBox(ctx, f.advice, ix + 28, y + 20, iw - 56, 110, { size: 36, minSize: 26, weight: 800, color: RED, lh: 1.45 }));

    track("disc", textBox(ctx, "純屬娛樂，不是命理｜名字只在你的手機裡計算，不會傳出去", ix, cy + ch - 70, iw, 36, { size: 22, minSize: 16, color: "#8a7a6a", align: "center" }));

    track("url", textBox(ctx, `換你抽：${info.url}`, 52, H - 96, W - 104, 40, { size: 26, minSize: 18, weight: 600, color: "#fff" }));
    track("sign", textBox(ctx, "CCT｜Chin", 52, H - 54, W - 104, 36, { size: 24, weight: 500, color: "rgba(255,255,255,.8)" }));
    report.bottom = y + q.height + 40; // 職場建議色塊的底，測試用來確認沒有壓到免責聲明
    report.discTop = cy + ch - 70;
    return report;
  }

  root.NFCard = { render, W, H };
})(window);
