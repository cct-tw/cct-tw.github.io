// 結果卡：用 canvas 畫 1080×1350（IG 貼文 4:5，限動與 Threads 也能直接用）
// 所有文字都經過自動換行；放不下時自動縮小字級，最後才用「…」截斷，保證不溢出。
(function (root) {
  "use strict";

  const W = 1080;
  const H = 1350;
  const PAD = 72;
  const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei","Heiti TC",system-ui,sans-serif';

  // 每種結局的主色與圖示（不需要美術，大字＋emoji）
  const THEME = {
    liver_burnout: ["#b42318", "🏥"],
    quit_burnout: ["#1d6fa5", "🌊"],
    fired: ["#5b5b5b", "📦"],
    algo_crushed: ["#6d4bb5", "📉"],
    scandal: ["#c2410c", "📰"],
    director: ["#a16207", "👑"],
    freelance_studio: ["#047857", "🏠"],
    influencer: ["#be185d", "🌟"],
    career_change: ["#0e7490", "🚪"],
    replaced_by_ai: ["#334155", "🤖"],
    work_life_balance: ["#15803d", "🌅"],
    lead_forever: ["#1e40af", "🛡️"],
    eternal_xiaobian: ["#9a3412", "☕"],
  };
  const RARITY_COLOR = { 常見: "#64748b", 少見: "#0284c7", 稀有: "#7c3aed", 超稀有: "#db2777" };

  function theme(id) {
    return THEME[id] || ["#334155", "📱"];
  }

  // 中文逐字斷行；英數字串盡量不拆開
  function tokenize(text) {
    return String(text).match(/[A-Za-z0-9_.%+\-]+|\s|./gu) || [];
  }
  function wrap(ctx, text, maxW) {
    const lines = [];
    for (const para of String(text).split("\n")) {
      let line = "";
      for (const tok of tokenize(para)) {
        if (ctx.measureText(line + tok).width <= maxW || !line) {
          // 單一 token 超寬（極長英文）→ 逐字拆
          if (!line && ctx.measureText(tok).width > maxW) {
            for (const ch of tok) {
              if (ctx.measureText(line + ch).width > maxW && line) {
                lines.push(line);
                line = "";
              }
              line += ch;
            }
          } else line += tok;
        } else {
          // 行首不放標點
          if (/^[，。、！？：；」）…]$/.test(tok)) {
            const last = line.slice(-1);
            line = line.slice(0, -1);
            lines.push(line);
            line = last + tok;
          } else {
            lines.push(line.replace(/\s+$/, ""));
            line = tok.trim();
          }
        }
      }
      lines.push(line);
    }
    return lines;
  }

  // 在 (x, y) 寬 maxW、高 maxH 的框內畫文字。從 size 開始，放不下就縮到 minSize；
  // 還是放不下就截斷加「…」。回傳 {height, size, truncated, overflow}
  function textBox(ctx, text, x, y, maxW, maxH, opt) {
    const { size, minSize = Math.round(size * 0.6), weight = 400, color = "#111", lh = 1.45, align = "left", draw = true } = opt;
    let s = size;
    let lines;
    for (;;) {
      ctx.font = `${weight} ${s}px ${FONT}`;
      lines = wrap(ctx, text, maxW);
      if (lines.length * s * lh <= maxH || s <= minSize) break;
      s -= 2;
    }
    let truncated = false;
    const maxLines = Math.max(1, Math.floor(maxH / (s * lh)));
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      let last = lines[maxLines - 1];
      while (last && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + "…";
      truncated = true;
    }
    let overflow = false;
    if (draw) {
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = "top";
      const ax = align === "center" ? x + maxW / 2 : x;
      lines.forEach((ln, i) => {
        if (ctx.measureText(ln).width > maxW + 1) overflow = true;
        ctx.fillText(ln, ax, y + i * s * lh + (s * (lh - 1)) / 2);
      });
      ctx.textAlign = "left";
    }
    return { height: lines.length * s * lh, size: s, truncated, overflow };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // info: {ending, name, seed, month, stage, stats, statDefs, moments, url}
  function renderCard(canvas, info) {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const [main, icon] = theme(info.ending.id);
    const report = { truncated: [], overflow: false };
    const track = (name, r) => {
      if (r.truncated) report.truncated.push(name);
      if (r.overflow) report.overflow = true;
      return r;
    };

    // 背景
    ctx.fillStyle = main;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(W - 60 - (i % 3) * 40, 80 + i * 18, 160 - i * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    // 白色內卡
    const cx = 40, cy = 150, cw = W - 80, ch = H - 150 - 110;
    ctx.fillStyle = "#fffdf8";
    roundRect(ctx, cx, cy, cw, ch, 36);
    ctx.fill();

    // 頂部：標題列
    track("header", textBox(ctx, "小編人生模擬器", PAD - 20, 48, 620, 60, { size: 44, weight: 800, color: "#fff" }));
    track("who", textBox(ctx, `${info.name} 的結局`, PAD - 20, 100, 620, 40, { size: 28, weight: 500, color: "rgba(255,255,255,.85)" }));

    // 稀有度標籤
    ctx.font = `700 30px ${FONT}`;
    const rar = info.ending.rarity;
    const rw = ctx.measureText(rar).width + 44;
    ctx.fillStyle = RARITY_COLOR[rar] || "#64748b";
    roundRect(ctx, W - PAD - rw + 20, 58, rw, 54, 27);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(rar, W - PAD + 20 - rw / 2, 86);
    ctx.textAlign = "left";

    const ix = cx + 50, iw = cw - 100;
    let y = cy + 44;
    // 圖示＋結局名稱
    ctx.font = `120px ${FONT}`;
    ctx.textBaseline = "top";
    ctx.fillText(icon, ix, y);
    const t = track("title", textBox(ctx, info.ending.title, ix + 170, y + 10, iw - 170, 130, { size: 76, minSize: 44, weight: 900, color: main, lh: 1.2 }));
    y += Math.max(150, t.height + 20);

    // 職位與月數
    track("meta", textBox(ctx, `第 ${info.month} 個月｜最終職位：${info.stage}`, ix, y, iw, 44, { size: 32, weight: 700, color: "#444" }));
    y += 60;

    // 結局文字
    const body = track("body", textBox(ctx, info.ending.text, ix, y, iw, 300, { size: 38, minSize: 26, color: "#222", lh: 1.5 }));
    y += body.height + 24;

    // 分享金句（結局的 share 文字），放在色塊裡
    if (info.shareLine) {
      const qh = textBox(ctx, info.shareLine, ix + 28, 0, iw - 56, 140, { size: 34, minSize: 24, weight: 700, lh: 1.45, draw: false });
      ctx.fillStyle = main + "1a";
      roundRect(ctx, ix, y, iw, qh.height + 40, 20);
      ctx.fill();
      ctx.fillStyle = main;
      ctx.fillRect(ix, y + 14, 8, qh.height + 12);
      track("quote", textBox(ctx, info.shareLine, ix + 28, y + 20, iw - 56, 140, { size: 34, minSize: 24, weight: 700, color: main, lh: 1.45 }));
      y += qh.height + 40 + 30;
    }

    // 數值條（3 欄 × 2 列）
    const keys = Object.keys(info.statDefs);
    const colW = iw / 3;
    keys.forEach((k, i) => {
      const def = info.statDefs[k];
      const bx = ix + (i % 3) * colW, by = y + Math.floor(i / 3) * 86;
      const v = info.stats[k];
      const label = def.label.replace(/（.*）/, "");
      const valTxt = k === "money" ? `${Math.round(v * 10) / 10} 萬` : String(Math.round(v));
      track("stat", textBox(ctx, `${label} ${valTxt}`, bx, by, colW - 24, 38, { size: 28, minSize: 20, weight: 700, color: "#333" }));
      if (k !== "money") {
        const pct = Math.max(0, Math.min(1, (v - def.min) / (def.max - def.min)));
        const bad = def.good === "low" ? pct : 1 - pct;
        ctx.fillStyle = "#e7e2d8";
        roundRect(ctx, bx, by + 44, colW - 30, 16, 8);
        ctx.fill();
        ctx.fillStyle = bad > 0.7 ? "#dc2626" : bad > 0.4 ? "#f59e0b" : "#16a34a";
        if (pct > 0) {
          roundRect(ctx, bx, by + 44, Math.max(16, (colW - 30) * pct), 16, 8);
          ctx.fill();
        }
      }
    });
    y += 2 * 86 + 16;

    // 關鍵時刻
    const bottomLimit = cy + ch - 40;
    if (info.moments && info.moments.length && bottomLimit - y > 90) {
      track("mh", textBox(ctx, "關鍵時刻", ix, y, iw, 40, { size: 28, weight: 800, color: main }));
      y += 46;
      const per = Math.min(48, (bottomLimit - y) / info.moments.length);
      for (const m of info.moments) {
        const line = m.type === "promotion" ? `第 ${m.month} 個月　升上${m.title}` : `第 ${m.month} 個月　${m.title}`;
        track("moment", textBox(ctx, line, ix, y, iw, per, { size: 28, minSize: 20, color: "#444", lh: 1.4 }));
        y += per;
      }
    }

    // 底部：種子碼與署名
    track("seed", textBox(ctx, `種子碼 ${info.seed}｜玩同一份人生：${info.url}`, PAD - 20, H - 96, W - 2 * (PAD - 20), 40, { size: 26, minSize: 18, weight: 600, color: "#fff" }));
    track("sign", textBox(ctx, "CCT｜Chin", PAD - 20, H - 54, W - 2 * (PAD - 20), 36, { size: 24, weight: 500, color: "rgba(255,255,255,.8)" }));

    return report;
  }

  root.XBCard = { renderCard, wrap, textBox, W, H, theme };
})(window);
