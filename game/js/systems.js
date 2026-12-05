/* =============================================================
 * systems.js —— 补齐提案不足：设置 / 无障碍 / 成就 / 触摸 / 存档迁移
 * 这是对原方案"只做了核心玩法、缺周边系统"的补强
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util;

  /* ============ 1) 设置系统（持久化，补齐"无设置/无无障碍"的不足）============ */
  const Settings = NG.settings = {
    KEY: 'nocturne_settings_v1',
    data: { sound: true, reduceMotion: false, highContrast: false, volume: 0.7 },
    load() {
      let stored = null;
      try { stored = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) {}
      if (stored && typeof stored === 'object') Object.assign(this.data, stored);
      else if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.data.reduceMotion = true;
      }
      /* 用户已保存的显式选项优先；首次访问跟随系统减少动态效果偏好。 */
      this.apply();
    },
    save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) {} this.apply(); },
    apply() {
      NG.audio.enabled = this.data.sound;
      if (NG.audio.setVolume) NG.audio.setVolume(this.data.volume * 0.12);
      if (!this.data.sound && NG.audio.stopMusic) NG.audio.stopMusic();
      if (this.data.sound && NG.scenes && NG.scenes.currentName === 'rhythm' && NG.scenes.current && NG.audio.startMusic) {
        const rhythm = NG.scenes.current;
        if (rhythm.song && rhythm.song()) NG.audio.startMusic(rhythm.song().id, rhythm.song().bpm);
      }
      document.body && document.body.classList.toggle('reduce-motion', this.data.reduceMotion);
      document.body && document.body.classList.toggle('high-contrast', this.data.highContrast);
    },
    toggle(key) { this.data[key] = !this.data[key]; this.save(); NG.audio.click ? NG.audio.click() : null; }
  };

  /* ============ 2) 成就系统（补齐"数据里有成就概念但没实现"的不足）============ */
  const Ach = NG.achievements = {
    list: [
      { id: 'first_blood', name: '初次试炼', desc: '完成任意一次玩法', check: d => Object.keys(d.best || {}).length > 0 },
      { id: 'weave_clear', name: '破阵者', desc: '通关符文织阵第一秘境', check: d => (d.best.weave || 0) >= 1 },
      { id: 'weave_all', name: '夜神征服者', desc: '通关全部 7 个秘境', check: d => (d.best.weave || 0) >= 7 },
      { id: 'rhythm_1000', name: '节奏大师', desc: '心流节奏得分破千', check: d => (d.best.rhythm || 0) >= 1000 },
      { id: 'bug_100', name: '猎虫人', desc: 'Bug 猎杀得分破百', check: d => (d.best.bughunt || 0) >= 100 },
      { id: 'danmaku_300', name: '星尘猎人', desc: '星轨弹幕收集星尘破百', check: d => (d.best.danmaku || 0) >= 300 },
      { id: 'alchemy_3', name: '炼金术士', desc: '代码炼金发现 3 种道纹', check: d => (d.best.alchemy || 0) >= 3 },
      { id: 'hex_master', name: '参悟天机', desc: '答对一次每日卦象', check: d => (d.log || []).some(x => String(x).startsWith('hex_')) },
      { id: 'rhythm_combo50', name: '连击如流', desc: '心流节奏单局连击达 20', check: d => (d.best.rhythmCombo || 0) >= 20 },
      { id: 'danmaku_clear', name: '星轨执念', desc: '星轨弹幕撑满 45 秒通关', check: d => (d.best.danmakuClear || 0) >= 1 },
      { id: 'level_5', name: '五重天', desc: '修为达到 Lv.5', check: d => (d.level || 1) >= 5 },
      { id: 'level_10', name: '夜神之名', desc: '修为达到 Lv.10', check: d => (d.level || 1) >= 10 }
    ],
    // 检查并发放成就，返回本次新解锁
    check() {
      const d = NG.save.data; d.ach = d.ach || {};
      const newly = [];
      for (const a of this.list) {
        if (!d.ach[a.id] && a.check(d)) { d.ach[a.id] = true; newly.push(a); }
      }
      if (newly.length) {
        NG.save.save();
        newly.forEach(a => NG.bus.emit('achievement', a));
        const last = newly[newly.length - 1];
        NG.particles.floatText(NG.game ? NG.game.w / 2 : 480, 160, '🏆 ' + last.name, '#ffcf5c');
        if (NG.audio.correct) NG.audio.correct();
      }
      return newly;
    },
    unlockedCount() { return Object.keys((NG.save.data && NG.save.data.ach) || {}).length; },
    isUnlocked(id) { return !!(NG.save.data && NG.save.data.ach && NG.save.data.ach[id]); }
  };

  /* ============ 3) 触摸输入（补齐"只支持键鼠、移动端不可玩"的不足）============ */
  const Touch = NG.touch = {
    init(canvas) {
      const map = (e) => {
        const t = e.touches[0] || e.changedTouches[0]; if (!t) return null;
        const r = canvas.getBoundingClientRect();
        /* 与 core.js 的鼠标同一套换算：映射到 CSS 像素的绘制空间，不是 backing store */
        return { x: (t.clientX - r.left) * (NG.game.w / r.width), y: (t.clientY - r.top) * (NG.game.h / r.height) };
      };
      canvas.addEventListener('touchstart', e => {
        e.preventDefault();
        const p = map(e); if (!p) return;
        NG.input.mouse.x = p.x; NG.input.mouse.y = p.y;
        NG.input.mouse.down = true; NG.input.mouse.clicked = true;
        NG.audio.init && NG.audio.init();
      }, { passive: false });
      canvas.addEventListener('touchmove', e => {
        e.preventDefault();
        const p = map(e); if (!p) return;
        NG.input.mouse.x = p.x; NG.input.mouse.y = p.y;
      }, { passive: false });
      canvas.addEventListener('touchend', e => { e.preventDefault(); NG.input.mouse.down = false; }, { passive: false });
      canvas.addEventListener('touchcancel', () => { NG.input.mouse.down = false; }, { passive: true });
      if (canvas.style) canvas.style.touchAction = 'none';
      this.enabled = true;
    }
  };

  /* ============ 4) 面板：设置 & 成就（补齐"没有菜单/没有设置 UI"的不足）============ */
  const Panels = NG.panels = {
    state: null, // null | 'settings' | 'achievements'
    open(name) { this.state = name; },
    close() { this.state = null; },
    isOpen() { return this.state !== null; },
    _btn(x, y, w, h, mx, my) { return mx >= x && mx <= x + w && my >= y && my <= y + h; },

    update(dt) {
      if (!this.isOpen()) return;
      const m = NG.input.mouse;
      // 关闭
      if (NG.input.pressed['Escape']) { this.close(); return; }
      if (m.clicked) {
        const w = NG.game.w;
        // 面板关闭按钮
        if (this._btn(w / 2 + 180, 70, 80, 34, m.x, m.y)) { this.close(); NG.audio.click(); return; }
        if (this.state === 'settings') this.handleSettingsClick(m);
        // 点击面板外关闭
        if (Math.abs(m.x - w / 2) > 320 || m.y < 60 || m.y > NG.game.h - 40) this.close();
      }
    },

    handleSettingsClick(m) {
      const w = NG.game.w, cx = w / 2;
      const rows = [
        { key: 'sound', y: 180, label: '音效' },
        { key: 'reduceMotion', y: 240, label: '减少动效' },
        { key: 'highContrast', y: 300, label: '高对比度' },
        { key: 'brood', y: 360, label: '虫母·站内匿名统计' }
      ];
      for (const r of rows) {
        if (this._btn(cx - 200, r.y, 400, 44, m.x, m.y)) {
          if (r.key === 'brood') {
            // 虫母开关：读写独立于 settings，关闭即停止采集
            if (NG.brood) {
              NG.brood.enabled = !NG.brood.enabled;
              NG.brood.data.enabled = NG.brood.enabled;
              NG.brood.save();
              if (NG.brood.enabled) NG.brood.startSession(); else NG.brood.endSession();
            }
          } else {
            NG.settings.toggle(r.key);
            NG.game.reduceMotion = NG.settings.data.reduceMotion;
          }
          return;
        }
      }
      // 背景音乐音量滑杆
      if (this._btn(cx - 200, 420, 400, 44, m.x, m.y)) {
        NG.settings.data.volume = U.clamp((m.x - (cx - 200)) / 400, 0, 1);
        NG.settings.save(); return;
      }
      // 重置存档
      if (this._btn(cx - 120, 480, 240, 44, m.x, m.y)) {
        if (this._confirmReset) { NG.save.reset(); this._confirmReset = false; this.close(); NG.scenes.go('menu'); }
        else { this._confirmReset = true; }
      }
    },

    render(ctx) {
      if (!this.isOpen()) return;
      const w = NG.game.w, h = NG.game.h, cx = w / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(5,5,15,0.85)'; ctx.fillRect(0, 0, w, h);
      // 面板底
      ctx.fillStyle = 'rgba(13,13,38,0.98)';
      ctx.strokeStyle = 'rgba(124,108,255,0.6)'; ctx.lineWidth = 2;
      const px = cx - 320, py = 66, pw = 640, ph = h - 132;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 16); else ctx.rect(px, py, pw, ph);
      ctx.fill(); ctx.stroke();

      if (this.state === 'settings') {
        ctx.fillStyle = '#c7c7ff'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'left';
        ctx.fillText('⚙ 设置', px + 30, py + 44);
        const rows = [
          { key: 'sound', label: '音效', v: NG.settings.data.sound },
          { key: 'reduceMotion', label: '减少动效（关闭粒子/震动）', v: NG.settings.data.reduceMotion },
          { key: 'highContrast', label: '高对比度模式', v: NG.settings.data.highContrast },
          { key: 'brood', label: '虫母·站内匿名统计（默认关闭·仅存本机）', v: NG.brood ? NG.brood.enabled : false }
        ];
        rows.forEach((r, i) => {
          const y = 180 + i * 60;
          ctx.fillStyle = 'rgba(124,108,255,0.08)';
          ctx.fillRect(cx - 200, y, 400, 44);
          ctx.fillStyle = '#c7c7ff'; ctx.font = '16px system-ui'; ctx.textAlign = 'left';
          ctx.fillText(r.label, cx - 185, y + 28);
          // 开关
          ctx.fillStyle = r.v ? '#6cffb0' : '#555577';
          ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx + 130, y + 10, 50, 24, 12); else ctx.rect(cx + 130, y + 10, 50, 24);
          ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r.v ? cx + 168 : cx + 142, y + 22, 9, 0, Math.PI * 2); ctx.fill();
        });
        // 音量滑杆：范围 0–100%，静音开关仍独立保留。
        ctx.fillStyle = 'rgba(124,108,255,0.08)'; ctx.fillRect(cx - 200, 420, 400, 44);
        ctx.fillStyle = '#c7c7ff'; ctx.font = '14px system-ui'; ctx.textAlign = 'left';
        ctx.fillText('背景音乐音量', cx - 185, 447);
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(cx + 10, 438, 150, 6);
        ctx.fillStyle = '#6ef3d6'; ctx.fillRect(cx + 10, 438, 150 * NG.settings.data.volume, 6);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 10 + 150 * NG.settings.data.volume, 441, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#aeb8dc'; ctx.font = '11px system-ui'; ctx.textAlign = 'right';
        ctx.fillText(Math.round(NG.settings.data.volume * 100) + '%', cx + 185, 447);
        // 重置
        ctx.fillStyle = '#ff7c6c'; ctx.font = '15px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(this._confirmReset ? '再点一次确认重置（不可恢复）' : '重置全部存档', cx, 504);
        ctx.strokeStyle = '#ff7c6c'; ctx.lineWidth = 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - 120, 480, 240, 44, 10); else ctx.rect(cx - 120, 480, 240, 44);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#c7c7ff'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(`🏆 成就（${Ach.unlockedCount()}/${Ach.list.length}）`, px + 30, py + 44);
        /* 两列成就墙：12 枚成就完整落在面板内，不再溢出画布底部。 */
        const cols = 2, gapX = 10, gapY = 8;
        const cardW = (pw - 60 - gapX) / cols, cardH = 52;
        Ach.list.forEach((a, i) => {
          const col = i % cols, row = Math.floor(i / cols);
          const x = px + 30 + col * (cardW + gapX), y = 126 + row * (cardH + gapY);
          const on = Ach.isUnlocked(a.id);
          ctx.globalAlpha = on ? 1 : 0.55;
          ctx.fillStyle = on ? 'rgba(255,207,92,0.12)' : 'rgba(124,108,255,0.06)';
          ctx.strokeStyle = on ? 'rgba(255,207,92,0.38)' : 'rgba(124,108,255,0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, cardW, cardH, 7); else ctx.rect(x, y, cardW, cardH);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = on ? '#ffcf5c' : '#a9a9c9'; ctx.font = '14px system-ui'; ctx.textAlign = 'left';
          ctx.fillText((on ? '🏆 ' : '🔒 ') + a.name, x + 10, y + 21);
          ctx.fillStyle = '#8b8bb0'; ctx.font = '11px system-ui';
          ctx.fillText(a.desc, x + 10, y + 40, cardW - 20);
          ctx.globalAlpha = 1;
        });
      }

      // 关闭按钮
      ctx.fillStyle = 'rgba(124,108,255,0.2)'; ctx.strokeStyle = 'rgba(124,108,255,0.7)';
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx + 180, 70, 80, 34, 8); else ctx.rect(cx + 180, 70, 80, 34);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c7c7ff'; ctx.font = '15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('关闭 ✕', cx + 220, 87);
      ctx.restore();
    }
  };

  /* ============ 5) 存档迁移 + 重置（补齐"改版本就丢档"的不足）============ */
  const VERSION = 2;
  const origDefault = NG.save.default.bind(NG.save);
  NG.save.default = function () { return Object.assign(origDefault(), { v: VERSION, ach: {} }); };
  NG.save.load = function () {
    try {
      const raw = JSON.parse(localStorage.getItem(this.KEY));
      if (!raw) { this.data = this.default(); return this.data; }
      this.data = this.migrate(raw);
    } catch (e) { this.data = this.default(); }
    return this.data;
  };
  NG.save.migrate = function (raw) {
    // v1 无 v 字段 -> 补 v 与 ach
    if (!raw.v) { raw.v = 1; }
    if (raw.v < 2) { raw.ach = raw.ach || {}; raw.v = VERSION; }
    // 保证字段存在
    raw.best = raw.best || {}; raw.log = raw.log || []; raw.unlocked = raw.unlocked || ['weave'];
    return raw;
  };
  NG.save.reset = function () {
    this.data = this.default();
    try { localStorage.removeItem(this.KEY); } catch (e) {}
    this.save();
  };

  /* ============ 6) 首次引导（补齐"新玩家不知道怎么玩"的不足）============ */
  const Tutorial = NG.tutorial = {
    KEY: 'nocturne_tutorial_v1',
    seen: {},
    load() { try { this.seen = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { this.seen = {}; } },
    shouldShow(id) { return !this.seen[id]; },
    mark(id) { this.seen[id] = true; try { localStorage.setItem(this.KEY, JSON.stringify(this.seen)); } catch (e) {} },
    active: false, gameId: null, step: 0,
    titles: { weave: '符文织阵', rhythm: '心流节奏', bughunt: 'Bug 猎杀', hexagram: '卦象推演', danmaku: '星轨弹幕', alchemy: '代码炼金' },
    tips: {
      weave: ['阅读右上角敌方源码，观察它的下一步意图', '数字键 1–8 或点击玉牌，编排最多六枚符文', '按 Enter 执行；用「御」格挡、用「斩」破防'],
      rhythm: ['先选曲目与难度，熟悉判定线和节拍', '音符抵达判定线时按空格；长按音符要按住', '保持连击；连续命中 30 次进入心流状态'],
      bughunt: ['观察卷轴代码，找出唯一存在问题的那一行', '点错会扣心或时间；放大镜可缩小候选范围', '答题后阅读解析，错题会自动进入错题本'],
      hexagram: ['先从最上爻向下读三条阴阳爻', '对照八卦图鉴与古文线索，再选择卦名', '完成后查看今日运势卡，也可进入无奖励练习'],
      danmaku: ['WASD / 方向键移动，鼠标或触屏可跟随', 'Shift 慢速精确移动；注意弹幕预警和安全空隙', '擦弹积攒星尘，空格释放清屏大招'],
      alchemy: ['选择两张道纹卡牌，拖入丹炉或点击选择', '按 Enter 合成；失败也会得到配方线索', '发现新道纹后查看代码示例，再完成客人订单']
    },
    begin(id) {
      this.active = false; this.gameId = id; this.step = 0;
      if (id === 'menu' || !this.tips[id] || !this.shouldShow(id)) return;
      this.active = true;
    },
    finish() {
      if (!this.active) return;
      this.mark(this.gameId); this.active = false;
    },
    handleInput() {
      if (!this.active || !NG.input) return false;
      const m = NG.input.mouse;
      if (NG.input.pressed['Escape']) { this.finish(); return true; }
      if (NG.input.pressed['Enter'] || NG.input.pressed[' '] || m.clicked) {
        if (this.step >= this.tips[this.gameId].length - 1) this.finish();
        else this.step++;
        return true;
      }
      return true;
    },
    render(ctx, w, h) {
      if (!this.active) return;
      const title = this.titles[this.gameId] || '秘境试炼';
      const tips = this.tips[this.gameId] || [];
      const cardW = Math.min(560, w - 28), cardH = 250;
      const x = (w - cardW) / 2, y = Math.max(70, (h - cardH) / 2);
      ctx.save();
      ctx.fillStyle = 'rgba(5,7,24,.84)'; ctx.fillRect(0, 48, w, Math.max(0, h - 48));
      ctx.fillStyle = 'rgba(15,17,48,.98)'; ctx.strokeStyle = '#9b7bff'; ctx.lineWidth = 2;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, cardW, cardH, 18); else ctx.rect(x, y, cardW, cardH);
      ctx.fill(); ctx.stroke();
      if (NG.sprites && NG.sprites.drawMascot) NG.sprites.drawMascot(ctx, w / 2, y + 58, 64, 'thinking');
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 22px system-ui';
      ctx.fillText(title + ' · 入门指引', w / 2, y + 112);
      ctx.fillStyle = '#9b7bff'; ctx.font = '12px system-ui';
      ctx.fillText('第 ' + (this.step + 1) + ' / ' + tips.length + ' 步', w / 2, y + 140);
      ctx.fillStyle = '#edf0ff'; ctx.font = '15px system-ui';
      ctx.fillText(tips[this.step] || '', w / 2, y + 174, cardW - 38);
      ctx.fillStyle = '#6ef3d6'; ctx.font = '13px system-ui';
      ctx.fillText(this.step === tips.length - 1 ? '点击 / Enter 开始试炼' : '点击 / Enter 继续 · Esc 跳过', w / 2, y + 216);
      ctx.restore();
    }
  };

  NG.pauseMenu = {
    buttons(w, h) {
      const bw = Math.min(240, w - 48), bh = 42, gap = 12;
      const x = (w - bw) / 2, y = h / 2 + 12;
      return [
        { id: 'resume', label: '继续修行', x, y, w: bw, h: bh, color: '#6ef3d6' },
        { id: 'restart', label: '重新挑战', x, y: y + bh + gap, w: bw, h: bh, color: '#9b7bff' },
        { id: 'menu', label: '返回秘境地图', x, y: y + (bh + gap) * 2, w: bw, h: bh, color: '#ffc857' }
      ];
    },
    update() {
      const input = NG.input, m = input && input.mouse;
      if (!input) return;
      if (input.pressed['Escape'] || input.pressed['p'] || input.pressed['P']) {
        NG.game.setPaused(false); return;
      }
      if (!m || !m.clicked) return;
      const hit = this.buttons(NG.game.w, NG.game.h).find(b =>
        m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h);
      if (!hit) return;
      const name = NG.scenes.currentName;
      const current = NG.scenes.current;
      if (hit.id === 'resume') { NG.game.setPaused(false); NG.audio.click(); return; }
      if (hit.id === 'restart') {
        const data = name === 'weave' ? { realmIndex: current.realmIndex } : {};
        NG.game.setPaused(false); NG.scenes.go(name, data); NG.audio.click(); return;
      }
      NG.game.setPaused(false); NG.scenes.go('menu'); NG.audio.click();
    },
    render(ctx, w, h) {
      ctx.save();
      ctx.fillStyle = 'rgba(5,6,22,.88)'; ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 30px system-ui';
      ctx.fillText('修行暂歇', w / 2, h / 2 - 118);
      ctx.fillStyle = '#bfc6eb'; ctx.font = '13px system-ui';
      ctx.fillText('进度已自动保留 · 选择接下来要做的事', w / 2, h / 2 - 88);
      this.buttons(w, h).forEach(b => {
        ctx.fillStyle = b.color; ctx.globalAlpha = .16;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, 12); else ctx.rect(b.x, b.y, b.w, b.h);
        ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = b.color; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#f2f2ff'; ctx.font = '600 14px system-ui'; ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
      });
      ctx.restore();
    }
  };

  /* ============ 7) 成就巡检 + 桥接定期同步 ============ */
  let achTimer = 0, bridgeTimer = 0;
  NG.systemsUpdate = function (dt) {
    if (NG.ui && NG.ui._broodToastTick) NG.ui._broodToastTick(dt);
    // 首次进入每个秘境时显示三步引导，期间不让底层玩法偷跑。
    if (NG.tutorial && NG.tutorial.handleInput && NG.tutorial.active) { NG.tutorial.handleInput(); return true; }
    // 暂停菜单独立处理输入，避免暂停期间游戏场景继续响应。
    if (NG.game && NG.game.paused && NG.pauseMenu) { NG.pauseMenu.update(dt); return true; }
    // 虫母输入优先（口令/面板打开时拦截所有输入，对外不可见）
    if (NG.brood && NG.brood.handleInput && NG.brood.handleInput(NG.input.pressed)) return true;
    // 面板优先拦截输入
    if (Panels.isOpen()) { Panels.update(dt); return true; }
    // 顶部通用按钮（静音/暂停/返回）
    if (NG.ui && NG.ui.handleTopButtons && NG.ui.handleTopButtons()) return true;
    // 虫母节拍：匿名停留计时
    if (NG.brood && NG.brood.tick) { try { NG.brood.tick(dt); } catch (e) {} }
    achTimer += dt;
    if (achTimer > 1) { achTimer = 0; Ach.check(); }
    // 每 5 秒把游戏进度写回共享契约（供主站读取）
    bridgeTimer += dt;
    if (bridgeTimer > 5) { bridgeTimer = 0; if (NG.bridge && NG.bridge.syncFromGame) { try { NG.bridge.syncFromGame(); } catch (e) {} } }
    return false;
  };

  NG.systemsRender = function (ctx) {
    Panels.render(ctx);
    if (NG.tutorial && NG.tutorial.render) NG.tutorial.render(ctx, NG.game.w, NG.game.h);
    // 虫母面板/口令框（只有被暗号唤出时才有内容，普通用户永远看不到）
    if (NG.brood && (NG.brood.panelOpen || NG.brood.inputActive)) {
      try { NG.brood.render(ctx, NG.game.w, NG.game.h); } catch (e) {}
    }
    // 虫母轻提示（口令反馈）
    if (NG.ui && NG.ui.drawBroodToast) { try { NG.ui.drawBroodToast(ctx, NG.game.w, NG.game.h); } catch (e) {} }
  };

})(window);
