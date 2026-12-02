/* =============================================================
 * bridge.js —— 游戏 ↔ 主站 数据打通层
 *
 * 背景：主站(夜神)与游戏同源部署时，localStorage 共享。
 * 本模块建立一个"共享契约" nocturne_shared，双方读写同一份数据。
 *
 * 设计原则（防止互相破坏）：
 *   1. 双写：游戏自己的存档(nocturne_rune_v1)照旧，桥接是额外的一份
 *   2. 合并而非覆盖：XP/等级取最大值，徽章取并集，不归零对方数据
 *   3. 容错：主站存档键未知时用候选列表探测；读不到也不报错
 *   4. file:// 限制：localStorage 按来源隔离，跨文件不一定共享 —— 见文档
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};

  const SHARED_KEY = 'nocturne_shared';     // 统一共享契约键（主站+游戏都读写它）
  const SHARED_VER = 1;

  // 主站存档键：'yeshen-profile-v2' 是本站真实键（js/level.js 里的 KEY），放首位优先命中；
  // 其余是原方案给的候选，留着兼容别的部署。
  const MASTER_KEYS = ['yeshen-profile-v2', 'nocturne_v3', 'nocturne', 'yeshen', 'nocturne_save', 'nocturne_dev', 'nocturne_site'];

  const Bridge = NG.bridge = {
    available: typeof localStorage !== 'undefined',
    masterSource: null,   // 探测到的主站键名
    lastSyncAt: 0,

    /* ---------- 读取共享契约 ---------- */
    readShared() {
      if (!this.available) return null;
      try {
        const raw = JSON.parse(localStorage.getItem(SHARED_KEY));
        return raw || null;
      } catch (e) { return null; }
    },

    /* ---------- 写共享契约 ---------- */
    writeShared(data) {
      if (!this.available) return;
      try {
        data.v = SHARED_VER; data.updatedAt = Date.now();
        localStorage.setItem(SHARED_KEY, JSON.stringify(data));
      } catch (e) {}
    },

    /* ---------- 探测主站存档并导入（若存在）---------- */
    probeMaster() {
      if (!this.available) return null;
      for (const k of MASTER_KEYS) {
        try {
          const raw = localStorage.getItem(k);
          if (raw) {
            const d = JSON.parse(raw);
            // 简单识别：包含 xp/level/lv 之类字段才认为是主站存档
            if (d && (typeof d.xp === 'number' || typeof d.level === 'number' || typeof d.lv === 'number')) {
              this.masterSource = k;
              return d;
            }
          }
        } catch (e) {}
      }
      return null;
    },

    /* ---------- 初始化：读共享 + 探测主站，合并成内存态 ---------- */
    init() {
      const shared = this.readShared() || this.blank();
      const master = this.probeMaster();
      if (master) this.mergeMaster(shared, master);
      // 用游戏自己的存档补全（首次运行时把游戏进度也写进共享）
      this.syncFromGame(shared);
      this.writeShared(shared);
      this._cache = shared;
      return shared;
    },

    blank() {
      return { v: SHARED_VER, xp: 0, level: 1, badges: {}, stats: { runs: 0, sorts: 0, quizzes: 0, correct: 0, streak: 0, visits: 0, langs: 0 }, fromGame: { cultivation: 0, achievements: {}, plays: {} }, updatedAt: Date.now() };
    },

    /* ---------- 把主站存档并入共享（合并，不覆盖）---------- */
    mergeMaster(shared, master) {
      /* 主站存档里没有 level 字段（等级是从 xp 反推的），这里不替它臆造等级：
         主站侧适配器会带着真实等级 push 进共享契约，探测路径只补 xp 与徽章。 */
      const mLevel = master.level || master.lv || 0;
      const mXp = master.xp || master.cultivation || 0;
      if (mLevel > (shared.level || 0)) shared.level = mLevel;
      /* 单位提醒：主站 xp 与游戏修为不同尺度，shared.xp 只作展示，任何一侧都不要拿它换算等级 */
      if (mXp > (shared.xp || 0)) shared.xp = mXp;
      // 主站统计字段（若有）
      if (master.stats && typeof master.stats === 'object') {
        for (const k in master.stats) {
          const v = master.stats[k];
          if (typeof v === 'number') shared.stats[k] = Math.max(shared.stats[k] || 0, v);
        }
      }
      // 主站徽章：本站字段名是 ach（id 数组），兼容文档里写的 badges
      const badges = master.badges || master.ach;
      if (Array.isArray(badges)) badges.forEach(b => shared.badges[b] = true);
      else if (badges && typeof badges === 'object') Object.assign(shared.badges, badges);
    },

    /* ---------- 游戏 → 共享：把游戏进度写进共享契约 ---------- */
    syncFromGame(shared) {
      if (!shared) shared = this._cache || this.readShared() || this.blank();
      const g = NG.save && NG.save.data;
      if (!g) return shared;
      shared.fromGame = shared.fromGame || { cultivation: 0, achievements: {}, plays: {} };
      // 游戏等级 & 修为（合并取大）
      if ((g.level || 1) > (shared.level || 1)) shared.level = Math.max(shared.level || 1, g.level);
      /* 修为取游戏自己的累计值（含升级已消耗的部分），不再拿 best 的分数之和冒充：
         best 是各玩法最高分（一次 Bug 猎杀就能上千），和「修为」不是一个量纲。 */
      const earned = NG.save && NG.save.totalCultivation
        ? NG.save.totalCultivation()
        : Math.max(0, Number(g.cultivation) || 0);
      /* fromGame 是游戏独占区（只有游戏会写），这里直接权威赋值而不是取大：
         只增不减用在 xp / level / badges 这些跨来源字段上；
         取大反而会把旧版本误写的分数和（如 983）永久钉在契约里。 */
      shared.fromGame.cultivation = earned;
      // 游戏成就 → 共享徽章（加 game: 前缀避免和主站徽章 id 冲突）
      Object.keys(g.ach || {}).forEach(id => { shared.badges['game:' + id] = true; });
      shared.fromGame.achievements = g.ach || {};
      // 玩法记录
      shared.fromGame.plays = g.best || {};
      this.writeShared(shared);
      this._cache = shared; this.lastSyncAt = Date.now();
      return shared;
    },

    /* ---------- 共享 → 游戏：读取主站等级作为初始（若更高）---------- */
    pullToGame() {
      const shared = this._cache || this.readShared();
      if (!shared || !NG.save || !NG.save.data) return;
      // 不覆盖游戏已有进度，仅当共享等级显著更高时给一次"修为灌注"提示
      if ((shared.level || 0) > (NG.save.data.level || 1)) {
        NG.bus && NG.bus.emit && NG.bus.emit('bridge:pull', shared.level);
      }
    },

    /* ---------- 查询：当前"全局"等级（主站与游戏取大）---------- */
    globalLevel() {
      const shared = this._cache || this.readShared();
      const g = NG.save && NG.save.data ? NG.save.data.level : 1;
      return Math.max(g || 1, (shared && shared.level) || 1);
    },

    /* ---------- 查询：当前"全局"徽章数（主站 + 游戏去重）---------- */
    globalBadgeCount() {
      const shared = this._cache || this.readShared();
      if (!shared) return (NG.achievements ? NG.achievements.unlockedCount() : 0);
      return Object.keys(shared.badges || {}).length;
    }
  };

  /* ---------- 自动同步：监听游戏的升级/成就事件 ---------- */
  function hook() {
    if (!NG.bus) return;
    NG.bus.on('levelup', () => { try { Bridge.syncFromGame(); } catch (e) {} });
    NG.bus.on('achievement', () => { try { Bridge.syncFromGame(); } catch (e) {} });
  }

  // 暴露给其它模块
  Bridge.hook = hook;
  Bridge.SHARED_KEY = SHARED_KEY;

})(window);
