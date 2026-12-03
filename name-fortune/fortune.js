// 抽籤核心：名字 → 結果編號。全部在瀏覽器內計算，同一個名字永遠得到同一支籤。
// 名字只拿來算雜湊，不送出、不儲存；分享碼只有三個題庫編號（例 3-12-7），反推不回名字。
(function (root) {
  "use strict";
  const C = root.NF_CONTENT;
  const SALT = "|cct-name-fortune|2027";

  // 正規化：全形轉半形（NFKC）、去掉所有空白、英文不分大小寫 → 「 陳 小美 」＝「陳小美」、「ＡＢＣ」＝「abc」
  function normalize(name) {
    return String(name || "").normalize("NFKC").replace(/\s+/gu, "").toLowerCase();
  }

  // FNV-1a 32 位元 ＋ murmur3 finalizer（讓相近的名字結果分散）
  function hash(str) {
    let h = 2166136261;
    for (const ch of str) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }

  function fromIdx(k, p, a) {
    return {
      k, p, a,
      code: `${k}-${p}-${a}`,
      no: ((k * C.prizes.length + p) * C.advice.length + a) % 999 + 1, // 籤號（純裝飾）
      keyword: C.keywords[k],
      prize: C.prizes[p],
      advice: C.advice[a],
    };
  }

  // 名字 → 籤；名字是空的回傳 null
  function draw(name) {
    const n = normalize(name);
    if (!n) return null;
    return fromIdx(
      hash(n + SALT + "|k") % C.keywords.length,
      hash(n + SALT + "|p") % C.prizes.length,
      hash(n + SALT + "|a") % C.advice.length
    );
  }

  // 分享碼 → 籤（不合法回傳 null）
  function fromCode(code) {
    const m = /^(\d{1,3})-(\d{1,3})-(\d{1,3})$/.exec(String(code || ""));
    if (!m) return null;
    const [k, p, a] = [+m[1], +m[2], +m[3]];
    if (k >= C.keywords.length || p >= C.prizes.length || a >= C.advice.length) return null;
    return fromIdx(k, p, a);
  }

  const total = C.keywords.length * C.prizes.length * C.advice.length;
  root.NF = { normalize, hash, draw, fromCode, total };
})(window);
