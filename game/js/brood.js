/* =============================================================
 * brood.js —— 虫母 Broodmother · 网站管家（隐藏）
 *
 * 职责：在站内匿名采集"停留时长 / 功能使用"数据，供站长改进网站。
 *
 * 隐私红线（本模块刻意遵守）：
 *   - 只采集匿名聚合数据：功能停留时长、访问次数、会话时长
 *   - 不采集：姓名/账号/IP/设备指纹/输入内容/任何可识别个人的信息
 *   - 只存本机 localStorage，不上传任何服务器
 *   - 可在设置中一键关闭；关闭后立即停止采集
 *   - 口令错误 3 次锁定 60 秒，防止他人翻看
 *
 * 普通用户看不到：无任何可见入口，只能通过
 *   ① 键盘暗号 Ctrl+Shift+B   或   ② 连续点击标题 7 次
 * 才会弹出「口令框」，口令正确才显示面板。
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};

  const STORE_KEY = 'nocturne_brood_v1';
  const DEFAULT_PASS = 'NOCTURNE';     // 默认口令（站长可改）
  const MAX_SESSIONS = 200;            // 最多保留会话数

  const Brood = NG.brood = {
    enabled: false,        // 默认关闭：站长在设置面板显式打开才开始采集
    data: null,
    session: null,
    lastTick: 0,
    idleLimit: 60,       // 60 秒无操作算挂机，不计入停留
    idleTimer: 0,
    panelOpen: false,
    unlocked: false,
    failCount: 0, lockUntil: 0,
    inputBuf: '', inputActive: false,
    tapCount: 0, tapTimer: 0,

    /* ---------------- 初始化 ---------------- */
    init() {
      this.load();
      /* 默认关闭：只有存档里明确写了 enabled:true 才采集。
         信号绑定不能跟着开关走 —— 否则站长中途在设置里打开后，
         Ctrl+Shift+B 要等刷新才生效（口令与关页结算都得在线）。 */
      this.enabled = this.data.enabled === true;
      this.bindSignals();
      if (!this.enabled) return;
      this.startSession();
      this.lastTick = Date.now();
    },

    load() {
      try { this.data = JSON.parse(localStorage.getItem(STORE_KEY)) || this.blank(); }
      catch (e) { this.data = this.blank(); }
      if (!this.data.sessions) this.data.sessions = [];
      if (!this.data.features) this.data.features = {};
      if (!this.data.daily) this.data.daily = {};
      return this.data;
    },
    blank() { return { v: 1, enabled: false, sessions: [], features: {}, daily: {}, createdAt: Date.now() }; },
    save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch (e) {} },

    /* ---------------- 会话 ---------------- */
    startSession() {
      this.session = {
        id: 's_' + Math.random().toString(36).slice(2, 10),
        start: Date.now(),
        featureMs: {},      // 各功能停留毫秒
        interactions: 0,
        scenesVisited: [],
        current: 'menu', currentSince: Date.now()
      };
    },
    endSession() {
      if (!this.session) return;
      const now = Date.now();
      this.flushFeature(now);
      const dur = now - this.session.start;
      if (dur < 1000) { this.session = null; return; } // 太短不计
      this.session.duration = dur;
      this.session.end = now;
      this.data.sessions.push(this.session);
      if (this.data.sessions.length > MAX_SESSIONS) this.data.sessions.shift();
      // 日聚合
      const d = new Date(); const key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      const day = this.data.daily[key] || (this.data.daily[key] = { sessions: 0, ms: 0, interactions: 0 });
      day.sessions++; day.ms += dur; day.interactions += this.session.interactions;
      this.session = null;
      this.save();
    },
    flushFeature(now) {
      if (!this.session) return;
      const cur = this.session.current;
      const delta = now - this.session.currentSince;
      if (delta > 0) {
        this.session.featureMs[cur] = (this.session.featureMs[cur] || 0) + delta;
        this.session.currentSince = now;
      }
    },

    /* ---------------- 场景切换（由外部调用）---------------- */
    onScene(name) {
      if (!this.enabled || !this.session) return;
      const now = Date.now();
      this.flushFeature(now);
      this.session.current = name;
      if (!this.session.scenesVisited.includes(name)) this.session.scenesVisited.push(name);
      // 全局功能计数
      this.data.features[name] = this.data.features[name] || { visits: 0, totalMs: 0 };
      this.data.features[name].visits++;
    },

    /* ---------------- 交互计数 ---------------- */
    onInteract() {
      if (!this.enabled || !this.session) return;
      this.session.interactions++;
      this.idleTimer = 0;
    },

    /* ---------------- 事件绑定 ---------------- */
    bindSignals() {
      if (this._signalsBound) return;   // init 与设置面板都可能触发，监听只挂一次
      this._signalsBound = true;
      // 全局交互（节流：只要触发就重置挂机计时）
      const mark = () => { this.idleTimer = 0; if (this.enabled && this.session) this.session.interactions++; };
      global.addEventListener('mousedown', mark, { passive: true });
      global.addEventListener('keydown', mark, { passive: true });
      global.addEventListener('touchstart', mark, { passive: true });
      global.addEventListener('mousemove', () => { this.idleTimer = 0; }, { passive: true });

      // 页面切走/关闭时结算
      global.addEventListener('visibilitychange', () => {
        if (document.hidden) this.flushFeature(Date.now());
      });
      global.addEventListener('beforeunload', () => { this.endSession(); });

      // 暗号：Ctrl+Shift+B 呼出口令
      global.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.shiftKey && (e.key === 'B' || e.key === 'b')) { e.preventDefault(); this.promptPass(); }
      });
    },

    /* ---------------- 每帧节拍（由系统 update 调用）---------------- */
    tick(dt) {
      if (!this.enabled || !this.session) return;
      this.idleTimer += dt;
      const now = Date.now();
      if (this.idleTimer < this.idleLimit) {
        // 正常计时：把时长累加到当前功能
        this.flushFeature(now);
      } else {
        // 挂机：只推进时间基准，不累计（不刷停留）
        this.session.currentSince = now;
      }
      // 每 15 秒落一次盘，防丢
      if (!this._saveT || now - this._saveT > 15000) { this._saveT = now; this.save(); }
      // 点标题 7 次唤出
      if (this.tapTimer > 0) { this.tapTimer -= dt; if (this.tapTimer <= 0) this.tapCount = 0; }
    },

    /* 菜单标题点击（外部在标题命中区调用）*/
    onTitleTap() {
      this.tapCount++;
      this.tapTimer = 2.5;
      if (this.tapCount >= 7) { this.tapCount = 0; this.promptPass(); }
    },

    /* ---------------- 口令验证 ---------------- */
    promptPass() {
      if (!this.enabled) return;
      if (Date.now() < this.lockUntil) { this._toast('虫母休眠中，请稍后再试'); return; }
      if (this.unlocked) { this.panelOpen = true; return; }
      this.inputActive = true; this.inputBuf = '';
      this._toast('请输入虫母口令');
    },
    submitPass() {
      const pass = (this.data.pass || DEFAULT_PASS);
      if (this.inputBuf.toUpperCase() === pass.toUpperCase()) {
        this.unlocked = true; this.inputActive = false; this.panelOpen = true; this.failCount = 0;
        this._toast('虫母苏醒');
      } else {
        this.failCount++;
        this.inputActive = false; this.inputBuf = '';
        if (this.failCount >= 3) { this.lockUntil = Date.now() + 60000; this.failCount = 0; this._toast('口令错误过多，锁定 60 秒'); }
        else this._toast('口令错误（还可试 ' + (3 - this.failCount) + ' 次）');
      }
    },
    _toast(msg) { if (NG.ui && NG.ui._broodToast) NG.ui._broodToast(msg); else if (global.console) console.log('[虫母]', msg); },

    /* ---------------- 统计汇总 ---------------- */
    stats() {
      const d = this.data, sess = d.sessions || [];
      const totalSessions = sess.length;
      const totalMs = sess.reduce((s, x) => s + (x.duration || 0), 0);
      const avgMs = totalSessions ? Math.round(totalMs / totalSessions) : 0;
      // 各功能总停留
      const featAgg = {};
      sess.forEach(s => { for (const k in (s.featureMs || {})) { featAgg[k] = (featAgg[k] || 0) + s.featureMs[k]; } });
      // 排序
      const ranked = Object.keys(featAgg).map(k => ({ name: k, ms: featAgg[k] }))
        .sort((a, b) => b.ms - a.ms);
      return { totalSessions, totalMs, avgMs, ranked, features: d.features || {}, daily: d.daily || {} };
    },

    /* ---------------- 面板渲染 ---------------- */
    render(ctx, w, h) {
      if (!this.panelOpen) { if (this.inputActive) this.renderPrompt(ctx, w, h); return; }
      const st = this.stats();
      ctx.save();
      ctx.fillStyle = 'rgba(3,3,10,0.96)'; ctx.fillRect(0, 0, w, h);
      // 边框
      ctx.strokeStyle = 'rgba(160,90,255,0.6)'; ctx.lineWidth = 2;
      ctx.strokeRect(40, 30, w - 80, h - 60);

      ctx.fillStyle = '#c58cff'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('🐛 虫母 · 站内观测台', 64, 76);
      ctx.fillStyle = '#8b8bb0'; ctx.font = '13px system-ui';
      ctx.fillText('匿名 · 仅存本机 · 零上传 · 默认关闭', 64, 100);

      // 概览
      const fmt = (ms) => { const s = Math.floor(ms / 1000); return s < 60 ? s + 's' : Math.floor(s / 60) + 'm' + (s % 60) + 's'; };
      ctx.fillStyle = '#fff'; ctx.font = '15px system-ui';
      let y = 140;
      ctx.fillText(`会话总数：${st.totalSessions}`, 64, y);
      ctx.fillText(`平均停留：${fmt(st.avgMs)}`, 300, y);
      ctx.fillText(`累计停留：${fmt(st.totalMs)}`, 520, y);

      // 功能热度排行
      y += 44;
      ctx.fillStyle = '#c7c7ff'; ctx.font = 'bold 16px system-ui';
      ctx.fillText('功能停留排行（你花时间最多的地方）', 64, y);
      y += 20;
      const maxMs = st.ranked.length ? st.ranked[0].ms : 1;
      st.ranked.slice(0, 8).forEach((it, i) => {
        const barW = Math.max(4, (it.ms / maxMs) * (w - 320));
        ctx.fillStyle = 'rgba(124,108,255,0.15)'; ctx.fillRect(64, y + i * 30, w - 320, 22);
        const g = ctx.createLinearGradient(64, 0, 64 + barW, 0);
        g.addColorStop(0, '#7c9cff'); g.addColorStop(1, '#c58cff');
        ctx.fillStyle = g; ctx.fillRect(64, y + i * 30, barW, 22);
        ctx.fillStyle = '#fff'; ctx.font = '13px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(`${it.name}  ${fmt(it.ms)}`, 72, y + i * 30 + 16);
      });

      // 底部操作提示
      ctx.fillStyle = '#6a6a8a'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('ESC 关闭面板 · 设置里可关闭虫母采集', w / 2, h - 48);
      ctx.restore();
    },

    renderPrompt(ctx, w, h) {
      ctx.save();
      ctx.fillStyle = 'rgba(3,3,10,0.8)'; ctx.fillRect(0, 0, w, h);
      const bw = 320, bh = 120, bx = (w - bw) / 2, by = (h - bh) / 2;
      ctx.fillStyle = 'rgba(20,20,40,0.98)'; ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 2;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 12); else ctx.rect(bx, by, bw, bh);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c58cff'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('🐛 虫母口令', w / 2, by + 32);
      // 输入框
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx + 30, by + 50, bw - 60, 34);
      ctx.strokeStyle = 'rgba(160,90,255,0.6)'; ctx.strokeRect(bx + 30, by + 50, bw - 60, 34);
      ctx.fillStyle = '#fff'; ctx.font = '16px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('●'.repeat(this.inputBuf.length), bx + 42, by + 73);
      ctx.fillStyle = '#6a6a8a'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Enter 确认 · ESC 取消', w / 2, by + 104);
      ctx.restore();
    },

    /* ---------------- 输入处理 ---------------- */
    handleInput(pressed) {
      if (this.panelOpen) {
        if (pressed['Escape']) { this.panelOpen = false; this.unlocked = false; }
        return true;
      }
      if (this.inputActive) {
        const keys = Object.keys(pressed);
        for (const k of keys) {
          if (k === 'Enter') { this.submitPass(); return true; }
          if (k === 'Escape') { this.inputActive = false; return true; }
          if (k === 'Backspace') { this.inputBuf = this.inputBuf.slice(0, -1); return true; }
          if (k.length === 1) { this.inputBuf += k; }
        }
        return true;
      }
      return false;
    }
  };

})(window);
