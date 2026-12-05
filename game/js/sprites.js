/* =============================================================
 * 渲染层 sprites.js —— 2D 图形 / 角色 / 敌人 / 动画
 * 全部用 Canvas 程序化绘制，无外部图片依赖
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util;
  const S = NG.sprites = {};

  /* ---------------- 星空背景（视差） ---------------- */
  const stars = [];
  let starfieldW = 0, starfieldH = 0, starfieldLastT = null, meteor = null;
  S.initStars = function (w, h, n) {
    stars.length = 0;
    starfieldW = w; starfieldH = h; starfieldLastT = null;
    for (let i = 0; i < n; i++) {
      stars.push({ x: Math.random() * w, y: Math.random() * h, z: U.rand(0.3, 1), r: U.rand(0.4, 1.8), tw: U.rand(0, Math.PI * 2) });
    }
  };
  S.drawStarfield = function (ctx, w, h, t) {
    /* 画布尺寸变化时重建星图；移动端旋转屏幕后不会留下旧尺寸的星点分布。 */
    if (!stars.length || w !== starfieldW || h !== starfieldH) S.initStars(w, h, 140);
    const reduceMotion = !!(NG.game && NG.game.reduceMotion);
    const motionTime = reduceMotion ? 0 : t;
    const dt = reduceMotion || starfieldLastT === null ? 0 : U.clamp(t - starfieldLastT, 0, 0.05);
    starfieldLastT = t;
    // 深空渐变
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#080b20'); g.addColorStop(0.52, '#11152f'); g.addColorStop(1, '#080a1b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 六大秘境使用独立原创背景图；中心暗化层为交互和文字预留安全区。
    if (!backgroundImage && !backgroundPromise) S.loadBackgroundAssets();
    const realmSlots = { weave: 0, rhythm: 1, bughunt: 2, hexagram: 3, danmaku: 4, alchemy: 5 };
    const realmSlot = NG.scenes && realmSlots[NG.scenes.currentName];
    if (backgroundImage && realmSlot !== undefined) {
      const col = realmSlot % 3, row = Math.floor(realmSlot / 3);
      ctx.save(); ctx.globalAlpha = 0.58;
      ctx.drawImage(backgroundImage, col * 1920, row * 1080, 1920, 1080, 0, 0, w, h);
      ctx.restore();
    }
    // 远景能量雾：克制的青紫光，不覆盖玩法主体。
    const haze = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.max(w, h) * 0.62);
    haze.addColorStop(0, 'rgba(75,91,180,0.10)'); haze.addColorStop(0.58, 'rgba(45,83,125,0.035)'); haze.addColorStop(1, 'rgba(5,7,20,0)');
    ctx.fillStyle = haze; ctx.fillRect(0, 0, w, h);
    // 三层星海：鼠标只产生轻微视差，减少动效时完全静止。
    const pointer = NG.input && NG.input.mouse;
    const px = reduceMotion || !pointer ? 0 : U.clamp((pointer.x / Math.max(1, w) - 0.5) * 16, -8, 8);
    const py = reduceMotion || !pointer ? 0 : U.clamp((pointer.y / Math.max(1, h) - 0.5) * 12, -6, 6);
    for (const s of stars) {
      const tw = reduceMotion ? 0.72 : 0.5 + 0.5 * Math.sin(motionTime * 1.7 + s.tw);
      const layer = s.z < 0.48 ? 0.35 : s.z < 0.76 ? 0.7 : 1.15;
      ctx.globalAlpha = 0.3 + 0.7 * tw * s.z;
      ctx.fillStyle = s.z > 0.7 ? '#d7e6ff' : '#888fc4';
      ctx.beginPath(); ctx.arc(s.x + px * layer, s.y + py * layer, s.r * s.z, 0, Math.PI * 2); ctx.fill();
      s.y += s.z * 9 * dt;
      if (s.y > h) { s.y = 0; s.x = Math.random() * w; }
    }
    ctx.globalAlpha = 1;

    // 月轮：留在画面上方侧边，避开中心操作与卡片区域。
    const moonX = w * 0.84 + px * 0.55, moonY = h * 0.17 + py * 0.45, moonR = Math.min(38, Math.max(22, w * 0.035));
    ctx.save();
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 2, moonX, moonY, moonR * 2.8);
    moonGlow.addColorStop(0, 'rgba(255,200,87,0.24)'); moonGlow.addColorStop(1, 'rgba(255,200,87,0)');
    ctx.fillStyle = moonGlow; ctx.beginPath(); ctx.arc(moonX, moonY, moonR * 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe7a8'; ctx.shadowColor = '#ffc857'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#11152f';
    ctx.beginPath(); ctx.arc(moonX + moonR * 0.42, moonY - moonR * 0.16, moonR * 0.88, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 远景灯河：三盏小灯缓慢漂浮，作为低对比装饰层。
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const lx = w * (0.16 + i * 0.31) + px * (0.3 + i * 0.1);
      const ly = h * (0.36 + (i % 2) * 0.16) + (reduceMotion ? 0 : Math.sin(motionTime * 0.35 + i * 2) * 5);
      ctx.globalAlpha = 0.32;
      ctx.shadowColor = '#ffc857'; ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(255,200,87,0.18)'; ctx.strokeStyle = 'rgba(255,200,87,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(lx - 5, ly - 8, 10, 16, 3); else ctx.rect(lx - 5, ly - 8, 10, 16);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx, ly - 12); ctx.lineTo(lx, ly - 8); ctx.stroke();
    }
    ctx.restore();

    // 流星偶发划过，粒子寿命短且数量固定。
    if (!reduceMotion) {
      if (!meteor && Math.random() < dt * 0.035) meteor = { x: Math.random() * w * 0.7, y: Math.random() * h * 0.28, vx: 340, vy: 190, life: 0.8 };
      if (meteor) {
        meteor.x += meteor.vx * dt; meteor.y += meteor.vy * dt; meteor.life -= dt;
        ctx.save(); ctx.globalAlpha = U.clamp(meteor.life / 0.8, 0, 1);
        const tail = ctx.createLinearGradient(meteor.x - 72, meteor.y - 40, meteor.x, meteor.y);
        tail.addColorStop(0, 'rgba(110,243,214,0)'); tail.addColorStop(1, 'rgba(255,231,168,0.9)');
        ctx.strokeStyle = tail; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(meteor.x - 72, meteor.y - 40); ctx.lineTo(meteor.x, meteor.y); ctx.stroke();
        ctx.restore();
        if (meteor.life <= 0) meteor = null;
      }
    } else meteor = null;
  };

  /* ---------------- 小夜吉祥物：六表情 3×2 分层 SVG 精灵图 ---------------- */
  let mascotImage = null, mascotPromise = null, mascotCell = 512;
  S.loadAssets = function (onProgress) {
    if (mascotPromise) return mascotPromise;
    if (typeof global.Image !== 'function') return Promise.resolve(false);
    mascotPromise = new Promise(resolve => {
      if (onProgress) onProgress(0, 1);
      const load = (src, fallback) => {
        const image = new global.Image();
        image.onload = function () {
          mascotImage = image;
          mascotCell = Math.floor(image.naturalWidth / 3) || 512;
          S.assetsReady = true;
          if (onProgress) onProgress(1, 1);
          resolve(true);
        };
        image.onerror = function () {
          if (!fallback) load('assets/xiao-ye-sheet.webp', true);
          else {
            S.assetsReady = false;
            if (onProgress) onProgress(1, 1);
            resolve(false);
          }
        };
        image.src = src;
      };
      load('assets/xiao-ye-sheet.svg', false);
    });
    return mascotPromise;
  };
  let enemyImage = null, enemyPromise = null;
  S.loadEnemyAssets = function () {
    if (enemyPromise) return enemyPromise;
    if (typeof global.Image !== 'function') return Promise.resolve(false);
    enemyPromise = new Promise(resolve => {
      const image = new global.Image();
      image.onload = function () { enemyImage = image; resolve(true); };
      image.onerror = function () { resolve(false); };
      image.src = 'assets/enemy-atlas.svg';
    });
    return enemyPromise;
  };

  let runeImage = null, runePromise = null;
  S.loadRuneAssets = function () {
    if (runePromise) return runePromise;
    if (typeof global.Image !== 'function') return Promise.resolve(false);
    runePromise = new Promise(resolve => {
      const image = new global.Image();
      image.onload = function () { runeImage = image; resolve(true); };
      image.onerror = function () { resolve(false); };
      image.src = 'assets/rune-atlas.svg';
    });
    return runePromise;
  };

  let backgroundImage = null, backgroundPromise = null;
  S.loadBackgroundAssets = function () {
    if (backgroundPromise) return backgroundPromise;
    if (typeof global.Image !== 'function') return Promise.resolve(false);
    backgroundPromise = new Promise(resolve => {
      const image = new global.Image();
      image.onload = function () { backgroundImage = image; resolve(true); };
      image.onerror = function () { resolve(false); };
      image.src = 'assets/realm-backgrounds.svg';
    });
    return backgroundPromise;
  };

  let stickerImage = null, stickerPromise = null;
  S.loadStickerAssets = function () {
    if (stickerPromise) return stickerPromise;
    if (typeof global.Image !== 'function') return Promise.resolve(false);
    stickerPromise = new Promise(resolve => {
      const image = new global.Image();
      image.onload = function () { stickerImage = image; resolve(true); };
      image.onerror = function () { resolve(false); };
      image.src = 'assets/sticker-atlas.svg';
    });
    return stickerPromise;
  };

  S.loadAllAssets = function (onProgress) {
    const loaders = [S.loadAssets, S.loadEnemyAssets, S.loadRuneAssets, S.loadBackgroundAssets, S.loadStickerAssets];
    const total = loaders.length;
    let loaded = 0;
    if (onProgress) onProgress(0, total);
    return Promise.all(loaders.map(load => Promise.resolve(load.call(S)).catch(() => false).then(result => {
      loaded++;
      if (onProgress) onProgress(loaded, total);
      return result;
    }))).then(results => results.every(Boolean));
  };

  S.drawMascot = function (ctx, x, y, size, expression) {
    const poses = { happy: 0, thinking: 1, surprised: 2, proud: 3, sad: 4, sleeping: 5 };
    const pose = Math.max(0, Math.min(5, poses[expression] === undefined ? 0 : poses[expression]));
    if (!mascotImage && !mascotPromise) S.loadAssets();
    ctx.save();
    if (mascotImage && mascotImage.complete && mascotImage.naturalWidth) {
      const col = pose % 3, row = Math.floor(pose / 3);
      ctx.shadowColor = 'rgba(155,123,255,0.55)'; ctx.shadowBlur = 14;
      ctx.drawImage(mascotImage, col * mascotCell, row * mascotCell, mascotCell, mascotCell, x - size / 2, y - size / 2, size, size);
    } else {
      // 图片尚未载入时的矢量回退：黑猫、月牙额印与星空斗篷。
      const r = size * 0.32;
      ctx.translate(x, y);
      ctx.shadowColor = '#9b7bff'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#19152f'; ctx.strokeStyle = '#b9a4ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, size * 0.12, r * 1.12, r * 0.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * .72, -r * .2); ctx.lineTo(-r * .7, -r * 1.12); ctx.lineTo(-r * .12, -r * .55); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * .72, -r * .2); ctx.lineTo(r * .7, -r * 1.12); ctx.lineTo(r * .12, -r * .55); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = '#ffc857';
      ctx.beginPath(); ctx.arc(0, -r * .55, r * .22, .35, Math.PI * 1.65); ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * .3, -r * .05, 3, 0, Math.PI * 2); ctx.arc(r * .3, -r * .05, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9b7bff'; ctx.beginPath(); ctx.moveTo(-r, r * .55); ctx.lineTo(0, r * 1.28); ctx.lineTo(r, r * .55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6ef3d6'; ctx.beginPath(); ctx.arc(-r * .52, r * .7, 2, 0, Math.PI * 2); ctx.arc(r * .5, r * .82, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /* ---------------- 小夜陪伴系统：胜负 / 连击 / 发呆各 8 句 ---------------- */
  const companionLines = {
    win: ['漂亮！这一招干净利落。','秘境的星光为你亮了一盏。','做得好，记得保存这份灵感。','胜利不是终点，是新地图的入口。','这次预判很稳，继续保持。','你的代码气息越来越强啦。','给你一枚月光小勋章！','漂亮通关，去看看下一座浮岛吧。'],
    lose: ['没关系，先看清是哪一行出了问题。','失败只是一次有用的测试。','喝口月光茶，我们再试一次。','先缩小问题范围，别急着重写。','这次记住边界条件，下次就稳了。','我帮你把错题收进卷轴啦。','停一下也没关系，慢慢来。','错误信息不是敌人，是线索。'],
    combo: ['妙啊！这节奏像星河一样顺。','行云流水，继续保持！','神之一手！','天人合一！','连击起来啦，小夜都看呆了。','这波操作可以刻进符阵。','手感正热，别忘了稳住节拍。','星轨正在为你加速！'],
    idle: ['要不要看看一条新的代码小技巧？','小夜在这里陪你，不着急。','伸伸手腕，休息十秒也很好。','远处那颗星星像一枚分号。','发呆也是思考的一部分。','要不去图鉴里看看新道纹？','今晚的月亮很适合重构。','准备好了再继续，我等你。']
  };
  NG.companion = {
    enabled: true, collapsed: false, mood: 'happy', message: '', timer: 0, idleTime: 0,
    indexes: { win: 0, lose: 0, combo: 0, idle: 0 },
    lines: companionLines,
    say(type) {
      const list = this.lines[type] || this.lines.idle;
      const index = this.indexes[type] % list.length;
      this.indexes[type]++;
      this.message = list[index]; this.timer = 4.2;
      this.mood = type === 'win' ? 'proud' : type === 'lose' ? 'sad' : type === 'combo' ? 'surprised' : 'thinking';
    },
    update(dt) {
      if (this.timer > 0) this.timer = Math.max(0, this.timer - dt);
      const input = NG.input;
      const active = input && (input.mouse.clicked || input.mouse.down || Object.keys(input.pressed || {}).length);
      if (active) this.idleTime = 0;
      else this.idleTime += dt;
      if (this.idleTime >= 18 && this.timer <= 0) { this.say('idle'); this.idleTime = 0; }
    },
    handleInput() {
      if (!NG.input || !NG.input.mouse.clicked) return false;
      const w = NG.game.w, h = NG.game.h, x = w - 34, y = h - 34;
      const dx = NG.input.mouse.x - x, dy = NG.input.mouse.y - y;
      if (dx * dx + dy * dy <= 26 * 26) {
        this.collapsed = !this.collapsed;
        NG.input.mouse.clicked = false;
        if (!this.collapsed && !this.message) this.say('idle');
        return true;
      }
      return false;
    },
    render(ctx, w, h) {
      if (!this.enabled || !NG.scenes || NG.scenes.currentName === 'menu') return;
      const x = w - 38, y = h - 40;
      if (this.collapsed) {
        ctx.save(); ctx.fillStyle = 'rgba(16,18,48,0.92)'; ctx.strokeStyle = '#9b7bff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffc857'; ctx.font = '22px system-ui'; ctx.textAlign = 'center'; ctx.fillText('☾', x, y + 7); ctx.restore(); return;
      }
      if (this.timer > 0 && this.message) {
        const bw = Math.min(270, w - 104), bx = Math.max(8, x - bw - 34), by = Math.max(54, y - 106);
        ctx.save(); ctx.fillStyle = 'rgba(9,11,32,0.9)'; ctx.strokeStyle = 'rgba(155,123,255,0.62)'; ctx.lineWidth = 1;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, bw, 54, 12); else ctx.rect(bx, by, bw, 54);
        ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e7e8ff'; ctx.font = '11px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(this.message, bx + 10, by + 30, bw - 20); ctx.restore();
      }
      S.drawMascot(ctx, x, y, 50, this.mood);
    }
  };

  /* ---------------- 玩家：夜神修士（几何法术体） ---------------- */
  // x,y 中心；scale 缩放；glow 发光强度；pose 姿态相位
  S.drawPlayer = function (ctx, x, y, scale, color, t, hurt) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    // 脚下光晕
    const glow = ctx.createRadialGradient(0, 20 * scale, 2, 0, 20 * scale, 46 * scale);
    glow.addColorStop(0, U.rgba(color, 0.5)); glow.addColorStop(1, U.rgba(color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(0, 20 * scale, 40 * scale, 12 * scale, 0, 0, Math.PI * 2); ctx.fill();

    const bob = NG.game && NG.game.reduceMotion ? 0 : Math.sin(t * 2.6) * 3 * scale;
    ctx.translate(0, bob);
    if (hurt) ctx.filter = 'brightness(2) saturate(0.3)';

    // 身体：菱形法袍
    ctx.fillStyle = U.rgba(color, 0.9);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -40 * scale);
    ctx.lineTo(24 * scale, 0);
    ctx.lineTo(0, 26 * scale);
    ctx.lineTo(-24 * scale, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 内层
    ctx.fillStyle = U.rgba(color, 0.5);
    ctx.beginPath();
    ctx.moveTo(0, -26 * scale); ctx.lineTo(12 * scale, 2 * scale);
    ctx.lineTo(0, 16 * scale); ctx.lineTo(-12 * scale, 2 * scale);
    ctx.closePath(); ctx.fill();
    // 头部光珠
    const headG = ctx.createRadialGradient(0, -46 * scale, 1, 0, -46 * scale, 10 * scale);
    headG.addColorStop(0, '#fff'); headG.addColorStop(1, U.rgba(color, 0.2));
    ctx.fillStyle = headG;
    ctx.beginPath(); ctx.arc(0, -46 * scale, 8 * scale, 0, Math.PI * 2); ctx.fill();
    // 环绕法环
    ctx.strokeStyle = U.rgba(color, 0.6);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) {
      const a = (NG.game && NG.game.reduceMotion ? 0 : t * 1.25) + i * Math.PI;
      ctx.beginPath();
      ctx.arc(0, -10 * scale, (30 + i * 8) * scale, a, a + Math.PI * 1.3);
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.restore();
  };

  /* ---------------- 敌人：代码实体 ---------------- */
  S.drawEnemy = function (ctx, x, y, scale, enemy, t, hurt) {
    scale = scale || 1;
    const enemySlots = { bug: 0, loop: 1, drain: 2, bounds: 3, legacyDragon: 4, guardian: 4, boss: 4, recursion: 4, deadlock: 4, shield: 3, stack: 3, mirror: 1 };
    if (!enemyImage && !enemyPromise) S.loadEnemyAssets();
    if (enemyImage && enemyImage.complete && enemyImage.naturalWidth && enemySlots[enemy.id] !== undefined) {
      const col = enemySlots[enemy.id], row = hurt ? 1 : 0, cell = 512;
      ctx.save();
      ctx.translate(x, y);
      const bob = NG.game && NG.game.reduceMotion ? 0 : Math.sin(t * 2 + col) * 3 * scale;
      ctx.translate(0, bob);
      const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 88 * scale);
      glow.addColorStop(0, U.rgba(enemy.color || '#9b7bff', 0.32));
      glow.addColorStop(1, U.rgba(enemy.color || '#9b7bff', 0));
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 88 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = enemy.color || '#9b7bff'; ctx.shadowBlur = hurt ? 28 : 14;
      ctx.drawImage(enemyImage, col * cell, row * cell, cell, cell,
        -72 * scale, -72 * scale, 144 * scale, 144 * scale);
      ctx.shadowBlur = 0;
      if (enemy.guard || enemy.charging || enemy.frozen) {
        const ringColor = enemy.frozen ? '#6cf0ff' : enemy.charging ? '#ffcf5c' : '#6cffb0';
        ctx.strokeStyle = ringColor; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 82 * scale, t, t + Math.PI * 1.55); ctx.stroke();
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    const motionTime = NG.game && NG.game.reduceMotion ? 0 : t;
    const bob = motionTime === 0 ? 0 : Math.sin(motionTime * 2.0 + 1) * 4 * scale;
    ctx.translate(0, bob);
    if (hurt) ctx.filter = 'brightness(2.2)';

    const col = enemy.color || '#8b5cf6';
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 60 * scale);
    glow.addColorStop(0, U.rgba(col, 0.35)); glow.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 60 * scale, 0, Math.PI * 2); ctx.fill();

    if (enemy.skin === 'boss') {
      // 夜神残念：多重旋涡 + 眼
      ctx.save();
      ctx.rotate(motionTime * 0.75);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = U.rgba(col, 0.7 - i * 0.15);
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 2; a += 0.2) {
          const r = (30 + i * 10) * scale + Math.sin(a * 5 + motionTime * 2.1) * 6 * scale;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
      // 核心眼
      ctx.fillStyle = U.rgba(col, 0.9);
      ctx.beginPath(); ctx.arc(0, 0, 24 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a0a1f';
      ctx.beginPath(); ctx.ellipse(0, 0, 6 * scale, 14 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, -4 * scale, 2.5 * scale, 0, Math.PI * 2); ctx.fill();
    } else {
      // 普通妖兽：多边形 + 抖动
      const sides = 5 + (enemy.skin === 'shield' ? 1 : 0);
      ctx.save();
      ctx.rotate(Math.sin(motionTime * 0.55) * 0.15);
      ctx.fillStyle = U.rgba(col, 0.85);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
        const r = 32 * scale + (i % 2 ? 4 : -4) * scale;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      // 两眼光点
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-9 * scale, -4 * scale, 3.5 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9 * scale, -4 * scale, 3.5 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a0a1f';
      ctx.beginPath(); ctx.arc(-9 * scale, -4 * scale, 1.6 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9 * scale, -4 * scale, 1.6 * scale, 0, Math.PI * 2); ctx.fill();
      // 防御壳有护盾环
      if (enemy.skin === 'shield') {
        ctx.strokeStyle = U.rgba('#6cffb0', 0.7); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 44 * scale, 0, Math.PI * 2); ctx.stroke();
      }
      // 死循环妖兽有旋转箭头
      if (enemy.skin === 'loop') {
        ctx.strokeStyle = U.rgba('#ffcf5c', 0.8); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 46 * scale, motionTime * 2, motionTime * 2 + Math.PI * 1.4); ctx.stroke();
      }
    }
    /* 敌方状态由真实战斗字段驱动：防御、蓄力和冻结各有独立视觉信号。 */
    if (enemy.guard || enemy.charging || enemy.frozen) {
      ctx.save();
      const ringColor = enemy.frozen ? '#6cf0ff' : enemy.charging ? '#ffcf5c' : '#6cffb0';
      ctx.strokeStyle = U.rgba(ringColor, 0.88);
      ctx.lineWidth = enemy.frozen ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, (enemy.skin === 'boss' ? 72 : 52) * scale, motionTime * 1.1, motionTime * 1.1 + Math.PI * (enemy.frozen ? 1.9 : 1.45));
      ctx.stroke();
      ctx.fillStyle = ringColor;
      ctx.font = `bold ${14 * scale}px system-ui`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (enemy.frozen) ctx.fillText('❄', 0, -58 * scale);
      else if (enemy.charging) ctx.fillText('⚡', 0, -55 * scale);
      else ctx.fillText('盾', 0, -54 * scale);
      ctx.restore();
    }
    ctx.filter = 'none';
    ctx.restore();
  };

  /* ---------------- 符文图标 ---------------- */
  S.drawRune = function (ctx, x, y, r, rune, t, selected) {
    const runeSlots = { slash: 0, guard: 1, burst: 2, heal: 3, pierce: 4, echo: 5, freeze: 6, drain: 7 };
    if (!runeImage && !runePromise) S.loadRuneAssets();
    ctx.save();
    ctx.translate(x, y);
    if (selected) {
      const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.9);
      g.addColorStop(0, U.rgba(rune.color, 0.55)); g.addColorStop(1, U.rgba(rune.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2); ctx.fill();
    }
    if (runeImage && runeImage.complete && runeImage.naturalWidth && runeSlots[rune.id] !== undefined) {
      ctx.shadowColor = rune.color; ctx.shadowBlur = selected ? 18 : 8;
      ctx.drawImage(runeImage, runeSlots[rune.id] * 128, 0, 128, 128, -r * 1.12, -r * 1.12, r * 2.24, r * 2.24);
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = U.rgba(rune.color, 0.9); ctx.lineWidth = selected ? 3 : 2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = U.rgba(rune.color, 0.5); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, NG.game && NG.game.reduceMotion ? 0 : t * 1.4,
        (NG.game && NG.game.reduceMotion ? 0 : t * 1.4) + Math.PI * 1.5); ctx.stroke();
    }
    ctx.fillStyle = '#fff7d8';
    ctx.strokeStyle = 'rgba(12,15,36,.8)'; ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.font = 'bold ' + (r * 0.82) + 'px system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = rune.name || rune.icon || '';
    if (typeof ctx.strokeText === 'function') ctx.strokeText(label, 0, 0, r * 1.5);
    ctx.fillText(label, 0, 0, r * 1.5);
    ctx.fillStyle = '#11152f'; ctx.beginPath(); ctx.arc(r * 0.73, r * 0.73, r * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffc857'; ctx.font = 'bold ' + (r * 0.42) + 'px system-ui';
    ctx.fillText(String(rune.cost), r * 0.73, r * 0.73);
    ctx.restore();
  };

  /* ---------------- 伤害飘字 & 血条 ---------------- */
  S.drawHpBar = function (ctx, x, y, w, h, ratio, color, label) {
    ratio = U.clamp(ratio, 0, 1);
    ctx.save();
    // 底槽
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x, y, w, h);
    // 血条
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, color); g.addColorStop(1, U.rgba(color, 0.6));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w * ratio, h);
    // 边框
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (label) {
      ctx.fillStyle = '#fff'; ctx.font = `${h}px system-ui`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w / 2, y + h / 2);
    }
    ctx.restore();
  };

  /* ---------------- 按钮 ---------------- */
  S.drawButton = function (ctx, btn, t) {
    const { x, y, w, h, label, color, hover, disabled } = btn;
    ctx.save();
    ctx.globalAlpha = disabled ? 0.4 : 1;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, hover ? U.rgba(color, 0.35) : U.rgba(color, 0.18));
    g.addColorStop(1, U.rgba(color, 0.05));
    ctx.fillStyle = g;
    ctx.strokeStyle = U.rgba(color, hover ? 0.9 : 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 10); else ctx.rect(x, y, w, h);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = hover ? '#fff' : U.rgba(color, 1);
    ctx.font = '600 16px system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
  };

  NG.hitRect = function (mx, my, b) { return mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h; };

})(window);
