/* 星轨弹幕 —— 移动躲避弹幕，收集星尘，限时生存 */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;

  const Danmaku = {
    player: null, bullets: [], stardust: [], timeLeft: 45, t: 0, spawnT: 0, score: 0, done: false, patternIdx: 0,
    enter() {
      this.player = { x: G.w / 2, y: G.h - 80, r: 13, hp: 3, hurt: 0 };
      this.bullets = []; this.stardust = []; this.timeLeft = 45; this.t = 0; this.spawnT = 0; this.score = 0; this.done = false;
      this.patternIdx = 0;
    },
    update(dt) {
      if (this.done) { if (NG.input.pressed['Enter']) NG.scenes.go('menu'); return; }
      this.t += dt;
      this.timeLeft -= dt;
      if (this.player.hurt > 0) this.player.hurt -= dt;

      // 移动：键盘方向控制 + 按住鼠标/触屏拖动跟随，支持桌面与移动端。
      const speed = 380;
      if (NG.input.keys['a'] || NG.input.keys['ArrowLeft']) this.player.x -= speed * dt;
      if (NG.input.keys['d'] || NG.input.keys['ArrowRight']) this.player.x += speed * dt;
      if (NG.input.keys['w'] || NG.input.keys['ArrowUp']) this.player.y -= speed * dt;
      if (NG.input.keys['s'] || NG.input.keys['ArrowDown']) this.player.y += speed * dt;
      if (NG.input.mouse.down) {
        const targetX = U.clamp(NG.input.mouse.x, 20, G.w - 20);
        const targetY = U.clamp(NG.input.mouse.y, 72, G.h - 24);
        const follow = Math.min(1, dt * 14);
        this.player.x = U.lerp(this.player.x, targetX, follow);
        this.player.y = U.lerp(this.player.y, targetY, follow);
      }
      this.player.x = U.clamp(this.player.x, 20, G.w - 20);
      this.player.y = U.clamp(this.player.y, 72, G.h - 24);

      // 生成弹幕
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnPattern();
        this.spawnT = Math.max(0.35, 1.1 - this.t * 0.015);
      }
      // 更新弹幕
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < -20 || b.x > G.w + 20 || b.y < -20 || b.y > G.h + 20) { this.bullets.splice(i, 1); continue; }
        if (this.player.hurt <= 0 && U.dist(b.x, b.y, this.player.x, this.player.y) < this.player.r + b.r) {
          this.player.hp--; this.player.hurt = 0.8; this.bullets.splice(i, 1);
          G.addShake(8); A.hit(); P.burst(this.player.x, this.player.y, 14, { color: '#ff7c6c', shape: 'spark' });
          if (this.player.hp <= 0) { this.finish(true); return; }
        }
      }
      // 星尘
      for (let i = this.stardust.length - 1; i >= 0; i--) {
        const s = this.stardust[i];
        s.y += 60 * dt; s.rot += dt * 3;
        if (U.dist(s.x, s.y, this.player.x, this.player.y) < this.player.r + 12) {
          this.score += 20; this.stardust.splice(i, 1); A.correct();
          P.burst(s.x, s.y, 6, { color: '#ffcf5c', shape: 'circle' });
        }
        if (s.y > G.h + 20) this.stardust.splice(i, 1);
      }
      if (this.timeLeft <= 0) this.finish(false);
      if (NG.input.pressed['Escape']) NG.scenes.go('menu');
    },
    spawnPattern() {
      const pat = D.BULLET_PATTERNS[this.patternIdx % D.BULLET_PATTERNS.length];
      this.patternIdx++;
      const cx = G.w / 2, cy = 124;
      if (pat === 'ring') {
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.bullets.push({ x: cx, y: cy, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 6, color: '#ff7c6c' }); }
      } else if (pat === 'spiral') {
        const a = this.t * 3;
        this.bullets.push({ x: cx, y: cy, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, r: 5, color: '#c58cff' });
      } else if (pat === 'aimed') {
        const a = Math.atan2(this.player.y - cy, this.player.x - cx);
        for (let k = -1; k <= 1; k++) this.bullets.push({ x: cx, y: cy, vx: Math.cos(a + k * 0.2) * 220, vy: Math.sin(a + k * 0.2) * 220, r: 6, color: '#6cf0ff' });
      } else if (pat === 'wall') {
        for (let i = 0; i < 8; i++) this.bullets.push({ x: (G.w / 8) * i + 20, y: -10, vx: 0, vy: 140, r: 7, color: '#ffcf5c' });
      }
      // 限制实体数量，避免长时间运行时弹幕与粒子堆积。
      if (this.bullets.length > 180) this.bullets.splice(0, this.bullets.length - 180);
      if (Math.random() < 0.6 && this.stardust.length < 24) this.stardust.push({ x: U.rand(60, G.w - 60), y: 56, rot: 0 });
    },
    finish(dead) {
      this.done = true;
      const gain = Math.floor(this.score / 10) + (dead ? 0 : 30);
      NG.save.addCultivation(gain);
      NG.save.data.best['danmaku'] = Math.max(NG.save.data.best['danmaku'] || 0, this.score);
      if (!dead) NG.save.data.best['danmakuClear'] = 1;
      const elapsed = 45 - Math.max(0, this.timeLeft || 0);
      const stars = !dead ? 3 : elapsed >= 30 ? 2 : elapsed >= 15 ? 1 : 0;
      NG.save.data.best['danmakuStars'] = Math.max(NG.save.data.best['danmakuStars'] || 0, stars);
      NG.save.save();
      this.gain = gain; this.dead = dead;
      if (!dead) A.levelup();
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);
      if (!this.done) {
        // 顶部 48px 为全局 HUD：弹幕、星尘和玩家全部裁切在 HUD 下方。
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 48, w, Math.max(0, h - 48)); ctx.clip();
        // 弹幕
        for (const b of this.bullets) {
          ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.stroke();
        }
        // 星尘
        for (const s of this.stardust) {
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
          ctx.fillStyle = '#ffcf5c'; ctx.beginPath();
          for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); }
          ctx.closePath(); ctx.fill(); ctx.restore();
        }
        // 玩家：月牙坐骑外圈 + 青金双层光环，判定核心始终清晰可见。
        ctx.save();
        const flicker = this.player.hurt > 0 ? 0.42 : 1;
        ctx.globalAlpha = flicker;
        const aura = ctx.createRadialGradient(this.player.x, this.player.y, 3, this.player.x, this.player.y, 42);
        aura.addColorStop(0, 'rgba(110,243,214,0.42)');
        aura.addColorStop(0.55, 'rgba(155,123,255,0.2)');
        aura.addColorStop(1, 'rgba(155,123,255,0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 42, 0, Math.PI * 2); ctx.fill();
        // 月牙坐骑：清晰的金色弯月、星尘缰绳与小夜本体，判定点独立高亮。
        ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 5; ctx.shadowColor = '#ffc857'; ctx.shadowBlur = 22;
        ctx.beginPath(); ctx.arc(this.player.x, this.player.y + 7, 23, 0.12, Math.PI * 1.88); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,200,87,.18)';
        ctx.beginPath(); ctx.ellipse(this.player.x, this.player.y + 18, 25, 8, 0, 0, Math.PI * 2); ctx.fill();
        S.drawMascot(ctx, this.player.x, this.player.y - 7, 38, this.player.hurt > 0 ? 'surprised' : 'proud');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.shadowColor = '#6ef3d6'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(this.player.x, this.player.y + 2, this.player.r + 2, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#6ef3d6'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y + 2, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // 生命
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i < this.player.hp ? '#ff6c8c' : 'rgba(255,255,255,0.2)';
          ctx.font = '18px system-ui'; ctx.textAlign = 'left';
          ctx.fillText('♥', 20 + i * 22, 80);
        }
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'right';
        ctx.fillText(`星尘 ${this.score}`, w - 30, 80);
        ctx.fillStyle = '#ffcf5c'; ctx.font = '15px system-ui';
        ctx.fillText(`⏱ ${this.timeLeft.toFixed(1)}s`, w - 30, 104);
        ctx.fillStyle = '#8b8bb0'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('WASD / 方向键移动，按住鼠标或触屏拖动 · 躲避弹幕、收集星尘 · 生存 45 秒', w / 2, h - 44);
        ctx.restore();
      } else {
        ctx.save(); ctx.fillStyle = 'rgba(10,10,31,0.92)'; ctx.fillRect(0, 0, w, h);
        ctx.textAlign = 'center';
        ctx.fillStyle = this.dead ? '#ff7c6c' : '#ffcf5c'; ctx.font = 'bold 36px system-ui';
        ctx.fillText(this.dead ? '星轨陨落' : '星尘满载', w / 2, h / 2 - 30);
        ctx.fillStyle = '#fff'; ctx.font = '18px system-ui';
        ctx.fillText(`收集 ${this.score} · 获得修为 +${this.gain}`, w / 2, h / 2 + 10);
        ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui'; ctx.fillText('按 Enter 返回', w / 2, h / 2 + 50);
        ctx.restore();
      }
    }
  };
  NG.scenes.register('danmaku', Danmaku);
})(window);
