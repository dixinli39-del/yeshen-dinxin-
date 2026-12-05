/* 卦象推演 —— 每日一卦，读线索猜卦名 */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;

  const Hex = {
    puzzle: null, chosen: null, answered: false, correct: false, won: false,
    enter() {
      const rng = U.seeded(U.todaySeed());
      this.puzzle = D.HEXAGRAMS[Math.floor(rng() * D.HEXAGRAMS.length)];
      this.chosen = null; this.answered = false; this.correct = false;
      const opts = this.puzzle.options.slice();
      for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      this.options = opts;
      this.done = NG.save.data.log.includes('hex_' + U.todaySeed());
    },
    optionRect(i) {
      const w = G.w, mobile = w < 620, gap = mobile ? 8 : 20, bh = 56;
      const bw = Math.min(160, (w - 40 - (this.options.length - 1) * gap) / this.options.length);
      const totalW = this.options.length * bw + (this.options.length - 1) * gap;
      const startX = (w - totalW) / 2;
      return { x: startX + i * (bw + gap), y: G.h * 0.62, w: bw, h: bh };
    },
    update(dt) {
      if (this.done) { if (NG.input.pressed['Enter']) NG.scenes.go('menu'); return; }
      if (!this.answered && NG.input.mouse.clicked) {
        const m = NG.input.mouse;
        for (let i = 0; i < this.options.length; i++) {
          if (NG.hitRect(m.x, m.y, this.optionRect(i))) {
            this.chosen = this.options[i];
            this.answered = true;
            this.correct = (this.chosen === this.puzzle.answer);
            if (this.correct) {
              A.correct();
              const gain = 50;
              NG.save.addCultivation(gain);
              NG.save.data.log.push('hex_' + U.todaySeed());
              NG.save.save();
              this.gain = gain;
              P.burst(G.w / 2, G.h * 0.5, 30, { color: '#c58cff', shape: 'circle' });
            } else { A.wrong(); }
            break;
          }
        }
      }
      if (this.answered && NG.input.pressed['Enter']) NG.scenes.go('menu');
      if (NG.input.pressed['Escape']) NG.scenes.go('menu');
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);
      ctx.save(); ctx.textAlign = 'center';
      ctx.fillStyle = '#c58cff'; ctx.font = 'bold 30px system-ui';
      ctx.fillText('☯ 每日卦象', w / 2, 110);

      if (this.done) {
        ctx.fillStyle = '#8b8bb0'; ctx.font = '18px system-ui';
        ctx.fillText('今日已参悟，明日再来', w / 2, h / 2);
        ctx.fillText('按 Enter 返回', w / 2, h / 2 + 40);
        ctx.restore(); return;
      }

      const cx = w / 2, cy = h * 0.32;
      ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.fillStyle = '#9b7bff'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('卦象爻序（上 → 下）', cx - 60, cy - 64);
      const lines = this.puzzle.lines;
      for (let i = 0; i < 3; i++) {
        const y = cy - 36 + i * 38;
        if (lines[i] === 1) {
          ctx.beginPath(); ctx.moveTo(cx - 58, y); ctx.lineTo(cx + 58, y); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(cx - 58, y); ctx.lineTo(cx - 14, y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + 14, y); ctx.lineTo(cx + 58, y); ctx.stroke();
        }
        ctx.fillStyle = '#bfc6ef'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(lines[i] === 1 ? '阳' : '阴', cx + 74, y + 4);
      }
      ctx.fillStyle = '#c7c7ff'; ctx.font = '18px system-ui';
      ctx.fillText('「' + this.puzzle.hint + '」', w / 2, cy + 90);

      this.options.forEach((opt, i) => {
        const b = this.optionRect(i);
        const hover = NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b);
        let col = '#c58cff';
        if (this.answered) {
          if (opt === this.puzzle.answer) col = '#6cffb0';
          else if (opt === this.chosen) col = '#ff7c6c';
        }
        S.drawButton(ctx, { x: b.x, y: b.y, w: b.w, h: b.h, label: opt + '卦', color: col, hover }, G.time);
      });

      if (this.answered) {
        ctx.fillStyle = this.correct ? '#6cffb0' : '#ff7c6c';
        ctx.font = '600 18px system-ui';
        ctx.fillText(this.correct ? `悟道！获得修为 +${this.gain}` : `未悟，正确为「${this.puzzle.answer}」`, w / 2, h * 0.8);
        ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui';
        ctx.fillText('按 Enter 返回', w / 2, h * 0.8 + 36);
      }
      ctx.restore();
    }
  };
  NG.scenes.register('hexagram', Hex);
})(window);
