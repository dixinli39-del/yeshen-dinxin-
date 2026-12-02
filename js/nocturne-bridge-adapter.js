/* ============================================================
   nocturne-bridge-adapter.js —— 主站侧数据打通适配器

   契约：与 game/js/bridge.js 共用同一份 localStorage 键 nocturne_shared，
   合并策略「只增不减」：等级/XP 取大、徽章取并集，双方都不会把对方清零。

   与交付包原稿的三处不同（按本站真实结构改的）：
     1. 进度来源直接走 window.NG（level.js 暴露的 state()/getLevel()），
        不再猜存档键名，也不复制一份 nocturne_site —— 主站真源只有 yeshen-profile-v2。
     2. 主站徽章字段是 ach（id 数组），写进契约时展开成 {id:true}。
     3. 等级由 RANKS 从 xp 反推，交给 NG.getLevel()，适配器不重复实现曲线。

   零依赖、零网络：只读写本机 localStorage。
   ============================================================ */
(function (global) {
  "use strict";

  const SHARED_KEY = "nocturne_shared";
  const SHARED_VER = 1;

  function readShared() {
    try { return JSON.parse(localStorage.getItem(SHARED_KEY)) || null; }
    catch (e) { return null; }
  }
  function writeShared(data) {
    try {
      data.v = SHARED_VER;
      data.updatedAt = Date.now();
      localStorage.setItem(SHARED_KEY, JSON.stringify(data));
    } catch (e) { /* 隐私模式或存满：静默降级，不影响主站 */ }
  }
  function blank() {
    return {
      v: SHARED_VER, xp: 0, level: 1, badges: {}, stats: {},
      fromGame: { cultivation: 0, achievements: {}, plays: {} },
      updatedAt: Date.now(),
    };
  }
  const num = v => (typeof v === "number" && isFinite(v) ? v : 0);

  const NGBridge = {
    SHARED_KEY: SHARED_KEY,
    read: readShared,

    /* ---------- 主站 → 共享：把当前进度并进契约 ---------- */
    /* 调用时机：level.js 的 save() 之后（所有 XP / 徽章 / 签到变动的必经出口） */
    pushSite() {
      const NG = global.NG;
      if (!NG || typeof NG.state !== "function") return null;
      const S = NG.state() || {};
      const shared = readShared() || blank();
      shared.badges = shared.badges || {};
      shared.stats = shared.stats || {};
      shared.fromGame = shared.fromGame || { cultivation: 0, achievements: {}, plays: {} };

      shared.xp = Math.max(num(shared.xp), num(S.xp));
      shared.level = Math.max(num(shared.level) || 1, typeof NG.getLevel === "function" ? NG.getLevel() : 1);
      if (Array.isArray(S.ach)) S.ach.forEach(id => { shared.badges[id] = true; });

      /* 统计字段对齐契约命名：runs/sorts/quizzes/correct/streak/visits/langs */
      const stat = (key, v) => { shared.stats[key] = Math.max(num(shared.stats[key]), num(v)); };
      stat("runs", S.runs);
      stat("sorts", S.sorts);
      stat("quizzes", S.quizzes);
      stat("correct", S.quizCorrect);
      stat("streak", S.streak);
      stat("visits", S.visitDays);
      stat("langs", Array.isArray(S.seenLangs) ? S.seenLangs.length : 0);

      writeShared(shared);
      return shared;
    },

    /* ---------- 游戏 → 主站：只读，用于展示 ---------- */
    gameContribution() {
      const shared = readShared() || {};
      const g = shared.fromGame || {};
      const badges = shared.badges || {};
      return {
        cultivation: num(g.cultivation),
        achievements: g.achievements || {},
        plays: g.plays || {},
        achievementCount: Object.keys(g.achievements || {}).length,
        gameBadges: Object.keys(badges).filter(k => k.indexOf("game:") === 0),
        level: num(shared.level),
        updatedAt: g && shared.updatedAt ? shared.updatedAt : 0,
      };
    },

    /* ---------- 全局等级：主站与游戏取大 ---------- */
    globalLevel() {
      const shared = readShared() || blank();
      const site = global.NG && typeof global.NG.getLevel === "function" ? global.NG.getLevel() : 1;
      return Math.max(num(shared.level) || 1, num(site) || 1);
    },

    /* ---------- 跨页变化通知：另一页（游戏）写过共享就回调 ---------- */
    onChange(cb) {
      if (typeof cb !== "function") return;
      global.addEventListener("storage", e => {
        if (e.key === SHARED_KEY) cb(readShared());
      });
      /* storage 事件不会回到写它的那一页，轮询兜底 */
      let last = localStorage.getItem(SHARED_KEY);
      setInterval(() => {
        const cur = localStorage.getItem(SHARED_KEY);
        if (cur !== last) { last = cur; cb(readShared()); }
      }, 3000);
    },
  };

  global.NGBridge = NGBridge;

  /* ---------- 自动接入：主站一加载就把现有进度并进契约 ---------- */
  function autoBoot() {
    try { NGBridge.pushSite(); } catch (e) { /* 桥接失败不影响主站运行 */ }
  }
  if (document.readyState === "loading") global.addEventListener("DOMContentLoaded", autoBoot);
  else autoBoot();

})(window);
