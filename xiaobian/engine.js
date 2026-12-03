// 小編人生模擬器：遊戲引擎（sim.py 的 Game 類別逐行移植，規則以 sim.py 為準）
// 不碰 DOM，可以單獨測試。
(function (root) {
  "use strict";

  // ---------- 種子亂數 ----------
  // 字串種子 → 32-bit（FNV-1a），再用 mulberry32 產生亂數。
  function hashSeed(str) {
    let h = 0x811c9dc5;
    for (const ch of String(str)) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // 好念、好打的種子碼（去掉容易混淆的 0/O/1/I/L）
  const SEED_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  function randomSeed() {
    let s = "";
    const buf = new Uint32Array(6);
    (root.crypto || {}).getRandomValues ? root.crypto.getRandomValues(buf) : buf.forEach((_, i) => (buf[i] = Math.random() * 1e9));
    for (let i = 0; i < 6; i++) s += SEED_CHARS[buf[i] % SEED_CHARS.length];
    return s;
  }
  function normalizeSeed(s) {
    return String(s || "").trim().toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 12);
  }

  function round2(x) {
    return Math.round(x * 100) / 100;
  }

  // ---------- 遊戲 ----------
  class Game {
    constructor(data, seed) {
      this.data = data;
      this.meta = data.meta;
      this.STATS = data.meta.stats;
      this.endings = data.endings.slice().sort((a, b) => a.priority - b.priority);
      this.seed = normalizeSeed(seed) || randomSeed();
      const h = hashSeed(this.seed);
      // 事件抽選與機率結果用兩條獨立的亂數流：
      // 同一個種子＋同樣的選擇 → 完全相同的人生。
      this.rngEvent = mulberry32(h);
      this.rngOutcome = mulberry32(h ^ 0x9e3779b9);
      this.s = {};
      for (const k in this.STATS) this.s[k] = this.STATS[k].start;
      this.flags = new Set();
      this.month = 0;
      this.stage = 0;
      this.stageMonths = 0;
      this.seen = {};
      this.ending = null;
      this.log = []; // {month, type:'event'|'promotion', ...}
      this.current = null; // 本月的事件
    }

    cal() {
      return ((this.meta.start_calendar_month - 1 + this.month - 1) % 12 + 12) % 12 + 1;
    }

    clamp() {
      for (const k in this.STATS) {
        const v = this.STATS[k];
        this.s[k] = Math.max(v.min, Math.min(v.max, round2(this.s[k])));
      }
    }

    apply(obj) {
      const eff = obj.effects || {};
      for (const k in eff) this.s[k] += eff[k];
      (obj.set_flags || []).forEach((f) => this.flags.add(f));
      (obj.clear_flags || []).forEach((f) => this.flags.delete(f));
      this.clamp();
      if (obj.ending && !this.ending) this.ending = obj.ending;
    }

    condOk(cond) {
      if (!cond) return true;
      if ((cond.flags || []).some((f) => !this.flags.has(f))) return false;
      if ((cond.not_flags || []).some((f) => this.flags.has(f))) return false;
      if (this.month < (cond.month_min ?? 0)) return false;
      if (this.month > (cond.month_max ?? 1e9)) return false;
      if (this.stage < (cond.min_stage ?? 0)) return false;
      for (const k in cond.min || {}) if (this.s[k] < cond.min[k]) return false;
      for (const k in cond.max || {}) if (this.s[k] > cond.max[k]) return false;
      return true;
    }

    weight(e) {
      if (!e.stages.includes(this.stage)) return 0;
      if (e.id in this.seen) {
        if (e.once) return 0;
        if (this.month - this.seen[e.id] < (e.cooldown || 0)) return 0;
      }
      if (!this.condOk(e.cond)) return 0;
      if ("season" in e) return e.season.includes(this.cal()) ? e.season_weight : e.weight;
      return e.weight;
    }

    pickEvent() {
      const pool = [];
      for (const e of this.data.events) {
        const w = this.weight(e);
        if (w > 0) pool.push([e, w]);
      }
      if (!pool.length) return null;
      const total = pool.reduce((a, p) => a + p[1], 0);
      let r = this.rngEvent() * total;
      for (const [e, w] of pool) {
        r -= w;
        if (r <= 0) return e;
      }
      return pool[pool.length - 1][0];
    }

    choices(e) {
      return e.choices.filter((c) => this.condOk(c.cond));
    }

    // 第一段：進入新的月份，抽事件。回傳事件（可能是 null）。
    beginMonth() {
      if (this.ending) throw new Error("遊戲已結束");
      this.month += 1;
      this.stageMonths += 1;
      for (const k in this.meta.monthly) this.s[k] += this.meta.monthly[k];
      this.s.money += this.meta.stages[this.stage].salary;
      this.clamp();
      const e = this.pickEvent();
      this.current = e;
      if (e) this.seen[e.id] = this.month;
      return e;
    }

    // 第二段：玩家選了某個選項（傳入 choices(e) 回傳陣列中的物件）。
    // 回傳 {result, promotion, ending, delta}
    choose(c) {
      const e = this.current;
      const before = Object.assign({}, this.s);
      let result = null;
      if (e) {
        if (!this.choices(e).includes(c)) throw new Error("選項不可用");
        this.apply(c);
        result = c.result;
        if (c.outcomes && c.outcomes.length) {
          let r = this.rngOutcome();
          let o = c.outcomes[c.outcomes.length - 1];
          for (const cand of c.outcomes) {
            r -= cand.p;
            if (r <= 0) {
              o = cand;
              break;
            }
          }
          this.apply(o);
          result = o.result;
        }
        this.log.push({ month: this.month, type: "event", id: e.id, title: e.title, category: e.category, choice: c.label });
      }
      this.current = null;
      return this.endMonth(result, before);
    }

    // 沒有事件可抽時（理論上不會發生）直接結束這個月
    skip() {
      return this.endMonth(null, Object.assign({}, this.s));
    }

    endMonth(result, before) {
      let promotion = null;
      if (!this.ending) this.ending = this.checkEndings("immediate") || this.checkEndings("monthly");
      if (!this.ending) promotion = this.promote();
      if (!this.ending && this.month >= this.meta.max_months) this.ending = this.checkEndings("end");
      const delta = {};
      for (const k in this.s) {
        const d = round2(this.s[k] - before[k]);
        if (d) delta[k] = d;
      }
      return { result, promotion, ending: this.ending, delta };
    }

    checkEndings(trigger) {
      for (const en of this.endings) if (en.trigger === trigger && this.condOk(en.cond)) return en.id;
      return null;
    }

    promote() {
      const stages = this.meta.stages;
      for (const p of this.meta.promotions) {
        if (p.from !== this.stage || this.stageMonths < p.min_months_in_stage) continue;
        if (Object.keys(p.min || {}).some((k) => this.s[k] < p.min[k])) continue;
        if ((p.flags || []).some((f) => !this.flags.has(f))) continue;
        this.stage = p.to;
        this.stageMonths = 0;
        this.log.push({ month: this.month, type: "promotion", to: p.to, title: stages[p.to].title });
        if (this.stage === stages.length - 1) this.ending = "director";
        return p;
      }
      return null;
    }

    endingObj() {
      return this.data.endings.find((e) => e.id === this.ending) || null;
    }

    stageTitle() {
      return this.meta.stages[this.stage].title;
    }

    // 結果卡上的關鍵事件：升遷優先，再挑會開啟劇情的事件，最後補最近的事件
    keyMoments(n = 3) {
      const evById = {};
      for (const e of this.data.events) evById[e.id] = e;
      const storyIds = new Set();
      for (const e of this.data.events)
        for (const c of e.choices) {
          const has = (o) => (o.set_flags && o.set_flags.length) || o.ending;
          if (has(c) || (c.outcomes || []).some(has)) storyIds.add(e.id);
        }
      const picked = [];
      const add = (x) => {
        if (picked.length < n && !picked.includes(x)) picked.push(x);
      };
      const evs = this.log.filter((x) => x.type === "event");
      // 最後一個事件常常就是結局的導火線
      if (evs.length) add(evs[evs.length - 1]);
      this.log.filter((x) => x.type === "promotion").slice(-1).forEach(add);
      evs.filter((x) => storyIds.has(x.id)).reverse().forEach(add);
      evs.slice().reverse().forEach(add);
      return picked.sort((a, b) => a.month - b.month);
    }

    shareText() {
      const en = this.endingObj();
      return en ? en.share.replace(/\{month\}/g, String(this.month)) : "";
    }
  }

  root.XB = { Game, hashSeed, mulberry32, randomSeed, normalizeSeed };
})(typeof window !== "undefined" ? window : globalThis);
