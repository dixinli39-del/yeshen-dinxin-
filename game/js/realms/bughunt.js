/* =============================================================
 * 玩法 realms/bughunt.js —— Bug 猎杀
 * 限时从代码中点击含 bug 的行，找对得分，找错扣时
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;

  const BugHunt = {
    round: 0, totalRounds: 5, sample: null, timeLeft: 20, score: 0, found: false, feedback: '', fbTimer: 0, done: false,
    lineBoxes: [],
    enter() {
      this.round = 0; this.score = 0; this.done = false; this.nextRound();
    },
    nextRound() {
      if (this.round >= this.totalRounds) { this.finish(); return; }
      const pool = D.BUG_SAMPLES.filter(s => s.bugLine >= 0);
      this.sample = pool[this.round % pool.length];
      this.timeLeft = 20; this.found = false; this.feedback = ''; this.fbTimer = 0;
      this.round++;
      this.buildBoxes();
    },
    buildBoxes() {
      this.lineBoxes = [];
      const w = G.w;
      const panelW = Math.max(260, Math.min(640, w - 32)), panelH = 60 + this.sample.code.length * 34;
      const px = (w - panelW) / 2, py = w < 520 ? 118 : 140;
      this.sample.code.forEach((line, i) => {
        this.lineBoxes.push({ x: px + 20, y: py + 44 + i * 34, w: panelW - 40, h: 30, line: i });
      });
      this.panel = { x: px, y: py, w: panelW, h: panelH };
    },
    update(dt) {
      if (this.done) { if (NG.input.pressed['Enter']) NG.scenes.go('menu'); return; }
      this.timeLeft -= dt;
      if (this.fbTimer > 0) this.fbTimer -= dt;
      if (this.timeLeft <= 0 && !this.found) {
        this.feedback = '时间到！正确答案：' + this.sample.answer; this.fbTimer = 2.2; this.found = true;
        A.wrong();
        /* 由 fbTimer 驱动反馈与下一题；不使用墙钟 setTimeout，暂停时不会跳题。 */
      }
      if (NG.input.mouse.clicked && !this.found) {
        const m = NG.input.mouse;
        for (const b of this.lineBoxes) {
          if (NG.hitRect(m.x, m.y, b)) {
            if (b.line === this.sample.bugLine) {
              this.score += Math.floor(this.timeLeft * 10);
              this.found = true;
              this.feedback = '✓ 找到妖兽！' + this.sample.answer; this.fbTimer = 1.8;
              A.correct(); P.burst(m.x, m.y, 20, { color: '#6cffb0', shape: 'spark' });
            } else {
              this.timeLeft = Math.max(0, this.timeLeft - 4);
              this.feedback = '✗ 行 ' + (b.line + 1) + ' 没有 bug，-4 秒'; this.fbTimer = 1.2;
              A.wrong();
            }
            break;
          }
        }
      }
      // 找到后延时进入下一轮
      if (this.found && this.fbTimer <= 0 && this.sample && this.sample.bugLine >= 0) {
        this.nextRound();
      }
      if (NG.input.pressed['Escape']) NG.scenes.go('menu');
    },
    finish() {
      this.done = true;
      const gain = Math.floor(this.score / 20);
      NG.save.addCultivation(gain);
      NG.save.data.best['bughunt'] = Math.max(NG.save.data.best['bughunt'] || 0, this.score);
      NG.save.save();
      this.gain = gain; A.levelup();
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);
      if (!this.sample || this.done) {
        if (this.done) {
          ctx.save(); ctx.fillStyle = 'rgba(10,10,31,0.92)'; ctx.fillRect(0, 0, w, h);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ff7c6c'; ctx.font = 'bold 36px system-ui'; ctx.fillText('Bug 猎杀结束', w / 2, h / 2 - 30);
          ctx.fillStyle = '#fff'; ctx.font = '18px system-ui'; ctx.fillText(`得分 ${this.score} · 获得修为 +${this.gain}`, w / 2, h / 2 + 10);
          ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui'; ctx.fillText('按 Enter 返回', w / 2, h / 2 + 50);
          ctx.restore();
        }
        return;
      }
      const p = this.panel;
      ctx.save();
      ctx.fillStyle = 'rgba(10,10,31,0.9)';
      ctx.strokeStyle = 'rgba(255,124,108,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(p.x, p.y, p.w, p.h, 10); else ctx.rect(p.x, p.y, p.w, p.h);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8b8bb0'; ctx.font = '13px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText(`第 ${this.round}/${this.totalRounds} 题 · 点击含有 Bug 的行`, p.x + 20, p.y + 26);

      this.sample.code.forEach((line, i) => {
        const b = this.lineBoxes[i];
        const hover = NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b);
        if (hover) { ctx.fillStyle = 'rgba(124,108,255,0.15)'; ctx.fillRect(b.x, b.y - 4, b.w, b.h + 4); }
        ctx.fillStyle = '#c7c7ff'; ctx.font = (w < 520 ? '12px' : '15px') + ' ui-monospace, monospace';
        ctx.fillText(`${String(i + 1).padStart(2, ' ')}  ${line}`, b.x + 6, b.y + 18);
      });
      ctx.restore();

      // 计时条
      S.drawHpBar(ctx, p.x, p.y - 40, p.w, 16, this.timeLeft / 20, this.timeLeft < 5 ? '#ff7c6c' : '#ffcf5c', `${this.timeLeft.toFixed(1)}s`);
      ctx.fillStyle = '#ffcf5c'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'right';
      ctx.fillText(`分数 ${this.score}`, w - 40, 90);
      if (this.fbTimer > 0) {
        ctx.textAlign = 'center'; ctx.font = '600 16px system-ui';
        ctx.fillStyle = this.feedback.startsWith('✓') ? '#6cffb0' : '#ff7c6c';
        ctx.fillText(this.feedback, w / 2, p.y + p.h + 40);
      }
    }
  };
  NG.scenes.register('bughunt', BugHunt);
})(window);
