/* =============================================================
 * 夜神 · 符阵  NOCTURNE RUNE
 * core.js —— 引擎核心：循环 / 输入 / 粒子 / 音效 / 场景 / 工具
 * 原创玩法「代码即肉身」底层引擎
 * ============================================================= */
(function (global) {
  'use strict';

  const NG = global.NG = global.NG || {};

  /* ---------------- 工具函数 ---------------- */
  const U = NG.util = {
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp(a, b, t) { return a + (b - a) * t; },
    rand(a, b) { return a + Math.random() * (b - a); },
    randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); },
    now() { return (global.performance || Date).now(); },
    ease: {
      outQuad(t) { return t * (2 - t); },
      inQuad(t) { return t * t; },
      outCubic(t) { return 1 - Math.pow(1 - t, 3); },
      outBack(t) { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
      inOutSine(t) { return -(Math.cos(Math.PI * t) - 1) / 2; }
    },
    hexToRgb(hex) {
      hex = hex.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      const n = parseInt(hex, 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    },
    rgba(hex, a) { const c = U.hexToRgb(hex); return `rgba(${c.r},${c.g},${c.b},${a})`; },
    // 确定性伪随机（同一 seed 同一序列，用于"每日一题/每日卦象"）
    seeded(seed) {
      let s = seed >>> 0;
      return function () {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    },
    todaySeed() {
      const d = new Date();
      return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    }
  };

  /* ---------------- 事件总线 ---------------- */
  NG.bus = {
    _m: {},
    on(evt, fn) { (this._m[evt] = this._m[evt] || []).push(fn); },
    off(evt, fn) { const a = this._m[evt]; if (a) this._m[evt] = a.filter(f => f !== fn); },
    emit(evt, payload) { (this._m[evt] || []).forEach(fn => { try { fn(payload); } catch (e) { console.error(e); } }); }
  };

  /* ---------------- 输入 ---------------- */
  const Input = NG.input = {
    keys: {}, pressed: {}, mouse: { x: 0, y: 0, down: false, clicked: false },
    _bind(el) {
      global.addEventListener('keydown', e => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (!this.keys[e.key]) this.pressed[e.key] = true;
        this.keys[e.key] = true;
      });
      global.addEventListener('keyup', e => { this.keys[e.key] = false; });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        /* 绘制空间是 CSS 像素：resize() 里 this.w = c.clientWidth，dpr 只进 ctx.setTransform。
           原写法乘的是 el.width/r.width（backing store 倍率），在 Retina（dpr=2）上
           所有点击会整体偏一倍，菜单、秘境卡、按钮全都点不中。 */
        this.mouse.x = (e.clientX - r.left) * (NG.game.w / r.width);
        this.mouse.y = (e.clientY - r.top) * (NG.game.h / r.height);
      });
      el.addEventListener('mousedown', () => { this.mouse.down = true; this.mouse.clicked = true; });
      el.addEventListener('mouseup', () => { this.mouse.down = false; });
      global.addEventListener('mouseup', () => { this.mouse.down = false; });
      global.addEventListener('blur', () => { this.mouse.down = false; this.keys = {}; this.pressed = {}; });
    },
    // 每帧末清除瞬时状态
    endFrame() { this.pressed = {}; this.mouse.clicked = false; }
  };

  /* ---------------- 音效（WebAudio 合成，无外部文件） ---------------- */
  const Audio2 = NG.audio = {
    ctx: null, enabled: true, musicTimer: null, musicGain: null, musicVolume: 0.035,
    init() {
      if (!this.ctx) {
        try { this.ctx = new (global.AudioContext || global.webkitAudioContext)(); }
        catch (e) { this.enabled = false; }
      }
      if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') this.ctx.resume().catch(() => {});
    },
    blip(freq = 440, dur = 0.08, type = 'sine', gain = 0.08) {
      if (!this.enabled) return; this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur);
    },
    startMusic(songId, bpm) {
      this.stopMusic();
      if (!this.enabled) return;
      this.init(); if (!this.ctx) return;
      const patterns = {
        calm: [261.63,329.63,392,329.63,293.66,349.23,440,349.23],
        bright: [329.63,392,493.88,392,349.23,440,523.25,440],
        intense: [220,277.18,329.63,440,392,329.63,277.18,220]
      };
      const notes = patterns[songId] || patterns.calm;
      const interval = 60000 / Math.max(60, bpm || 120) / 2;
      let step = 0;
      const playStep = () => {
        if (!this.enabled || !this.ctx || this.ctx.state === 'closed') { this.stopMusic(); return; }
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator(), env = this.ctx.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(notes[step % notes.length], now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(Math.max(0.0002, this.musicVolume), now + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.28, interval / 1000 * 0.88));
        osc.connect(env); env.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + Math.min(0.3, interval / 1000));
        step++;
      };
      playStep();
      this.musicTimer = global.setInterval(playStep, interval);
    },
    stopMusic() {
      if (this.musicTimer) { global.clearInterval(this.musicTimer); this.musicTimer = null; }
      if (this.musicGain && this.ctx) { try { this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); } catch (_) {} }
      this.musicGain = null;
    },
    setVolume(value) { this.musicVolume = U.clamp(Number(value) || 0, 0, 0.12); },
    hit() { this.blip(180, 0.1, 'square', 0.1); },
    crit() { this.blip(520, 0.16, 'sawtooth', 0.09); },
    correct() { this.blip(660, 0.09, 'sine', 0.07); setTimeout(() => this.blip(880, 0.12, 'sine', 0.07), 70); },
    wrong() { if (NG.companion) NG.companion.say('lose'); this.blip(140, 0.18, 'sawtooth', 0.09); },
    click() { this.blip(380, 0.05, 'triangle', 0.05); },
    levelup() { if (NG.companion) NG.companion.say('win'); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.blip(f, 0.16, 'sine', 0.08), i * 90)); }
  };

  /* ---------------- 粒子系统 ---------------- */
  class Particle {
    constructor(cfg) {
      Object.assign(this, {
        x: 0, y: 0, vx: 0, vy: 0, life: 1, maxLife: 1, size: 3,
        color: '#7c6cff', gravity: 0, drag: 0.98, shape: 'circle', text: '', rot: 0, vr: 0
      }, cfg);
      this.maxLife = this.life;
    }
    update(dt) {
      /* 阻尼按秒归一化，避免 30/60/120 FPS 下粒子轨迹速度不同。 */
      const damping = Math.pow(this.drag, Math.max(0, dt) * 60);
      this.vx *= damping; this.vy *= damping;
      this.vy += this.gravity * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.rot += this.vr * dt;
      this.life -= dt;
    }
    draw(ctx) {
      const a = U.clamp(this.life / this.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      if (this.text) {
        ctx.fillStyle = this.color;
        ctx.font = `bold ${this.size * 2}px system-ui`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(this.text, 0, 0);
      } else if (this.shape === 'circle') {
        ctx.fillStyle = this.color;
        ctx.beginPath(); ctx.arc(0, 0, this.size * a, 0, Math.PI * 2); ctx.fill();
      } else if (this.shape === 'spark') {
        ctx.strokeStyle = this.color; ctx.lineWidth = this.size;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(this.vx * 0.02, this.vy * 0.02); ctx.stroke();
      } else if (this.shape === 'square') {
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size, -this.size, this.size * 2, this.size * 2);
      }
      ctx.restore();
    }
  }

  NG.Particle = Particle;
  NG.particles = {
    list: [],
    spawn(cfg) { this.list.push(new Particle(cfg)); },
    burst(x, y, n, base) {
      if (NG.game && NG.game.reduceMotion) n = Math.max(1, Math.floor(n * 0.25)); // 减少动效：粒子减 75%
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2, sp = U.rand(40, 220);
        this.spawn(Object.assign({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: U.rand(0.4, 0.9), size: U.rand(1.5, 3.5) }, base));
      }
    },
    floatText(x, y, text, color) {
      this.spawn({ x, y, vx: U.rand(-20, 20), vy: -60, life: 0.9, size: 9, color: color || '#fff', text, gravity: 40 });
    },
    update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; p.update(dt); if (p.life <= 0) this.list.splice(i, 1); } },
    draw(ctx) { for (const p of this.list) p.draw(ctx); },
    clear() { this.list.length = 0; }
  };

  /* ---------------- 场景管理 ---------------- */
  const Scenes = NG.scenes = {
    current: null,
    map: {},
    register(name, scene) { this.map[name] = scene; },
    go(name, data) {
      if (name !== 'rhythm' && NG.audio && NG.audio.stopMusic) NG.audio.stopMusic();
      if (this.current && this.current.exit) this.current.exit();
      NG.particles.clear();
      this.current = this.map[name];
      this.currentName = name;
      // 虫母：上报场景切换（匿名停留统计）
      if (NG.brood && NG.brood.onScene) { try { NG.brood.onScene(name); } catch (e) {} }
      if (this.current && this.current.enter) this.current.enter(data || {});
      // 每个玩法首次进入时显示三步入门卡；旧教程记录继续沿用。
      if (name !== 'menu' && NG.tutorial && NG.tutorial.begin) NG.tutorial.begin(name);
    }
  };

  /* ---------------- 游戏主循环 ---------------- */
  const Game = NG.game = {
    canvas: null, ctx: null, w: 960, h: 600, dpr: 1,
    _last: 0, time: 0, running: false, shake: 0, shakeX: 0, shakeY: 0,
    paused: false, userPaused: false, visibilityPaused: false,
    setPaused(value) {
      this.userPaused = !!value;
      this.paused = this.userPaused || this.visibilityPaused;
    },
    togglePause() { this.setPaused(!this.userPaused); },
    init(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.resize();
      Input._bind(canvas);
      global.addEventListener('resize', () => this.resize());
    },
    resize() {
      const c = this.canvas;
      if (!c) return;
      this.dpr = Math.min(2, Math.max(1, global.devicePixelRatio || 1));
      const rect = c.getBoundingClientRect();
      this.w = Math.max(1, Math.round(rect.width || c.clientWidth));
      this.h = Math.max(1, Math.round(rect.height || c.clientHeight));
      c.width = Math.round(this.w * this.dpr);
      c.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (!this._resizeObserver && typeof global.ResizeObserver === 'function') {
        this._resizeObserver = new global.ResizeObserver(() => this.resize());
        this._resizeObserver.observe(c);
      }
    },
    addShake(v) { if (NG.game && NG.game.reduceMotion) return; this.shake = Math.min(this.shake + v, 18); },
    start() {
      this.running = true; this._last = U.now();
      // 切到后台自动暂停，回来恢复（避免时间飞逝）
      global.addEventListener('visibilitychange', () => {
        this.visibilityPaused = !!document.hidden;
        this.paused = this.userPaused || this.visibilityPaused;
        if (!this.visibilityPaused) this._last = U.now();
      });
      const loop = (t) => {
        if (!this.running) return;
        let dt = (t - this._last) / 1000; this._last = t;
        dt = Math.min(dt, 0.05); // 防跳帧
        this.update(dt);
        this.render();
        Input.endFrame();
        global.requestAnimationFrame(loop);
      };
      global.requestAnimationFrame(loop);
    },
    update(dt) {
      // 系统面板、虫母输入和顶部控件优先处理。
      if (NG.systemsUpdate && NG.systemsUpdate(dt)) return;
      // P 键暂停/继续（设置面板打开时不响应）
      if (Input.pressed['p'] || Input.pressed['P']) {
        if (!(NG.panels && NG.panels.isOpen())) { this.togglePause(); if (NG.audio) NG.audio.click(); }
      }
      // 暂停必须同时冻结场景时钟、粒子和镜头震动；避免暂停期间 BugHunt 等计时仍然流逝。
      if (this.paused) return;
      this.time += dt;
      if (NG.companion) {
        NG.companion.update(dt);
        if (NG.companion.handleInput()) return;
      }
      NG.particles.update(dt);
      if (this.shake > 0) {
        this.shake = Math.max(0, this.shake - dt * 60);
        this.shakeX = U.rand(-this.shake, this.shake);
        this.shakeY = U.rand(-this.shake, this.shake);
      } else { this.shakeX = 0; this.shakeY = 0; }
      if (Scenes.current && Scenes.current.update) Scenes.current.update(dt);
    },
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.translate(this.shakeX, this.shakeY);
      if (Scenes.current && Scenes.current.render) Scenes.current.render(ctx);
      // 全局 HUD 固定占据顶部 48 CSS px；粒子也必须受同一裁切约束。
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 48, this.w, Math.max(0, this.h - 48)); ctx.clip();
      NG.particles.draw(ctx);
      ctx.restore();
      ctx.restore();
      if (NG.systemsRender) NG.systemsRender(ctx);
      // 统一暂停菜单：继续、重新挑战、返回地图。
      if (this.paused && !(NG.panels && NG.panels.isOpen())) {
        if (NG.pauseMenu && NG.pauseMenu.render) NG.pauseMenu.render(ctx, this.w, this.h);
        else {
          ctx.save(); ctx.fillStyle = 'rgba(5,5,15,0.7)'; ctx.fillRect(0, 0, this.w, this.h);
          ctx.fillStyle = '#c7c7ff'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('⏸ 已暂停 · 按 P 继续', this.w / 2, this.h / 2); ctx.restore();
        }
      }
    }
  };

  /* ---------------- 存档（localStorage） ---------------- */
  NG.save = {
    KEY: 'nocturne_rune_v1',
    data: null,
    load() {
      try { this.data = JSON.parse(localStorage.getItem(this.KEY)) || this.default(); }
      catch (e) { this.data = this.default(); }
      return this.data;
    },
    default() { return { cultivation: 0, level: 1, unlocked: ['weave'], best: {}, log: [] }; },
    /* 存档落盘后立刻把进度并进共享契约：桥接原来只靠 systems.js 的 5 秒定时器，
       结算完 5 秒内切回主站会看到「秘境还没留下战绩」。 */
    save() {
      try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) {}
      try { if (NG.bridge && NG.bridge.syncFromGame) NG.bridge.syncFromGame(); } catch (e) {}
    },
    addCultivation(n) { this.data.cultivation += n; this.checkLevel(); this.save(); },
    /* 升级曲线唯一出处：checkLevel 与「累计修为」换算都读它，别再各写一份 */
    need(lv) { return Math.floor(60 * Math.pow(1.35, lv - 1)); },
    /* 累计修为 = 当前余数 + 已升各级消耗之和。
       cultivation 在升级时会被扣掉，直接拿它当总量会越玩越小。 */
    totalCultivation() {
      const d = this.data;
      if (!d) return 0;
      let total = Math.max(0, d.cultivation || 0);
      for (let lv = 1; lv < (d.level || 1); lv++) total += this.need(lv);
      return total;
    },
    checkLevel() {
      const need = lv => this.need(lv);
      let leveled = false;
      while (this.data.cultivation >= need(this.data.level)) {
        this.data.cultivation -= need(this.data.level);
        this.data.level++; leveled = true;
      }
      if (leveled) NG.bus.emit('levelup', this.data.level);
    },
    unlock(name) { if (!this.data.unlocked.includes(name)) { this.data.unlocked.push(name); this.save(); NG.bus.emit('unlock', name); } }
  };

})(window);
