// 計算核心：calc.py 的 count() 逐行移植（規則以 calc.py／method.md 第 3 節為準），不碰 DOM。
// 用法：MC.count(DATA, {sex:"男", ageFrom:"30~34歲", ageTo:"30~34歲", marital:["未婚"], eduMin:"大學", income:100, height:180, county:"全國"})
// 回傳 {base, marital, edu, income, height}（人數，未四捨五入）；最終人數＝height，比例＝height/base。
(function (root) {
  "use strict";

  function count(D, q) {
    const DIM = D.dims;
    const NA = DIM.age.length, NM = DIM.marital.length, NE = DIM.edu.length;
    const s = DIM.sex.indexOf(q.sex);
    const a0 = DIM.age.indexOf(q.ageFrom), a1 = DIM.age.indexOf(q.ageTo);
    const county = q.county || "全國";
    const vals = D.pop.values[county];
    if (s < 0 || a0 < 0 || a1 < 0 || !vals) throw new Error("bad query: " + JSON.stringify(q));
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
    const ms = q.marital && q.marital.length ? q.marital.map((x) => DIM.marital.indexOf(x)) : null;
    const e0 = q.eduMin ? DIM.edu.indexOf(q.eduMin) : 0;
    const ti = q.income ? D.income.thresholds.indexOf(Number(q.income)) : -1;
    const hiIdx = q.height ? D.height.thresholds.indexOf(Number(q.height)) : -1;
    if ((q.income && ti < 0) || (q.height && hiIdx < 0) || e0 < 0) throw new Error("bad threshold: " + JSON.stringify(q));

    const st = { base: 0, marital: 0, edu: 0, income: 0, height: 0 };
    for (let a = lo; a <= hi; a++) {
      const emp = D.employment.values[q.sex][a];
      const hs = hiIdx >= 0 ? D.height.share[q.sex][a][hiIdx] : 1;
      for (let m = 0; m < NM; m++) {
        for (let e = 0; e < NE; e++) {
          const p = vals[((s * NA + a) * NM + m) * NE + e];
          st.base += p;
          if (ms && ms.indexOf(m) < 0) continue;
          st.marital += p;
          if (e < e0) continue;
          st.edu += p;
          const inc = ti >= 0 ? emp * D.income.share[q.sex][a][e][ti] : 1;
          st.income += p * inc;
          st.height += p * inc * hs;
        }
      }
    }
    return st;
  }

  // 顯示用的四捨五入（method.md 第 5 節：不要顯示假精確的數字）
  function fmtCount(n) {
    if (n >= 10000) {
      const w = n / 10000;
      return "約 " + (w >= 100 ? Math.round(w) : Math.round(w * 10) / 10) + " 萬人";
    }
    if (n >= 1000) return "約 " + (Math.round(n / 100) * 100).toLocaleString("en-US") + " 人";
    if (n >= 100) return "約 " + Math.round(n / 10) * 10 + " 人";
    if (n >= 1) return "不到 100 人";
    return "幾乎 0 人";
  }
  function fmtPct(ratio) {
    const p = ratio * 100;
    if (!(p > 0)) return "0%";
    if (p < 0.1) return "不到 0.1%";
    return (Math.round(p * 10) / 10).toFixed(1) + "%";
  }
  // 「大約每 N 人有 1 位」
  function oneIn(ratio) {
    if (!(ratio > 0)) return null;
    const n = 1 / ratio;
    if (n < 1.05) return 1;
    if (n < 20) return Math.round(n);
    if (n < 200) return Math.round(n / 5) * 5;
    if (n < 2000) return Math.round(n / 50) * 50;
    return Math.round(n / 500) * 500;
  }

  // 幽默評語：依比例分級（只評論「條件」，不評論任何人）
  const COMMENTS = [
    [0.30, ["條件很親民，問題可能只是你還沒出門。", "這種條件，捷運一個車廂就有好幾位。", "標準務實，月老表示這單接得下來。"]],
    [0.10, ["不算難，但也別在家等外送送來。", "大概一場婚宴就能遇到幾位，記得去喝喜酒。", "有點挑但很合理，月老還在微笑。"]],
    [0.03, ["開始有難度了，建議多參加社團和朋友聚會。", "一間百人公司裡大概只有幾位，還不一定在你部門。", "月老正在翻名冊，請耐心等候。"]],
    [0.01, ["每 100 人不到 3 位，你需要的是運氣加上行動力。", "這已經是「朋友的朋友的朋友」等級的條件了。", "月老默默把你的單子排到下一季。"]],
    [0.001, ["這比抽到演唱會搖滾區還難一點。", "加起來可能坐不滿一座小巨蛋。", "月老看完條件，默默去泡了一杯茶。"]],
    [0, ["這已經不是擇偶，是在找傳說中的神獸。", "月老表示：這單我需要加班費。", "符合的人可能早就有對象了，不然就是還在加班。"]],
  ];
  function comment(ratio, seed) {
    for (const [min, arr] of COMMENTS) {
      if (ratio >= min) return arr[Math.abs(seed | 0) % arr.length];
    }
    return COMMENTS[COMMENTS.length - 1][1][0];
  }

  const api = { count, fmtCount, fmtPct, oneIn, comment, COMMENTS };
  root.MC = api;
})(typeof window !== "undefined" ? window : globalThis);
