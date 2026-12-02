/* =============================================================
 * 玩法 realms/rhythm.js —— 心流节奏
 * 落符到判定线按空格，Perfect/Good 计分连击
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;

  const Rhythm = {
    notes: [], lineY: 0, score: 0, combo: 0, maxCombo: 0, hit: 0, miss: 0, spawnT: 0, idx: 0, done: false,
    enter() {
      this.notes = []; this.score = 0; this.combo = 0; this.maxCombo = 0; this.hit = 0; this.miss = 0; this.spawnT = 0; this.idx = 0; this.done = false;
      this.lineY = G.h * 0.78;
      const cfg = D.RHYTHM;
      this.beatInterval = 60 / cfg.bpm; // 每拍间隔(秒)
      this.noteSpeed = 260; // px/s
    },
    spawn() {
      const lane = U.randInt(0, 3);
      this.notes.push({ lane, y: 48, judged: false });
      this.idx++;
    },
    judge(note) {
      const d = Math.abs(note.y - this.lineY);
      let acc = null;
      if (d <= D.RHYTHM.perfect) acc = 'perfect';
      else if (d <= D.RHYTHM.good) acc = 'good';
      if (acc) {
        const add = acc === 'perfect' ? 100 : 60;
        this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += add + this.combo * 5;
        this.hit++;
        note.judged = true;
        P.floatText(this.laneX(note.lane), this.lineY, acc === 'perfect' ? 'Perfect!' : 'Good', acc === 'perfect' ? '#ffcf5c' : '#6cf0ff');
        P.burst(this.laneX(note.lane), this.lineY, 8, { color: '#6cf0ff', shape: 'spark' });
        A.correct();
      } else {
        note.judged = true; this.combo = 0; this.miss++; A.wrong();
        P.floatText(this.laneX(note.lane), this.lineY, 'Miss', '#ff7c6c');
      }
    },
    laneX(lane) { const w = G.w; const lw = w / 5; return lw * (lane + 1); },
    update(dt) {
      const cfg = D.RHYTHM;
      if (!this.done) {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.idx < cfg.notes) { this.spawn(); this.spawnT = this.beatInterval; }
        for (const n of this.notes) if (!n.judged) n.y += this.noteSpeed * dt;
        // 漏判
        for (const n of this.notes) {
          if (!n.judged && n.y > this.lineY + D.RHYTHM.good) { n.judged = true; this.combo = 0; this.miss++; }
        }
        // 按空格判定最近未判音符
        if (NG.input.pressed[' ']) {
          let best = null, bd = 1e9;
          for (const n of this.notes) if (!n.judged) { const d = Math.abs(n.y - this.lineY); if (d < bd) { bd = d; best = n; } }
          if (best && bd <= D.RHYTHM.good) this.judge(best);
          else { this.combo = 0; A.wrong(); }
        }
        if (this.idx >= cfg.notes && this.notes.every(n => n.judged)) { this.done = true; this.finish(); }
      } else if (NG.input.pressed['Enter'] || NG.input.pressed[' ']) {
        NG.scenes.go('menu');
      }
      if (NG.input.pressed['Escape']) NG.scenes.go('menu');
    },
    finish() {
      const gain = Math.floor(this.score / 10) + this.maxCombo * 5;
      NG.save.addCultivation(gain);
      NG.save.data.best['rhythm'] = Math.max(NG.save.data.best['rhythm'] || 0, this.score);
      NG.save.data.best['rhythmCombo'] = Math.max(NG.save.data.best['rhythmCombo'] || 0, this.maxCombo);
      NG.save.save();
      this.gain = gain; A.levelup();
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);
      // 判定线
      ctx.save();
      ctx.strokeStyle = U.rgba('#6cf0ff', 0.6); ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(40, this.lineY); ctx.lineTo(w - 40, this.lineY); ctx.stroke();
      ctx.setLineDash([]);
      // 判定区
      ctx.fillStyle = U.rgba('#6cf0ff', 0.08);
      ctx.fillRect(40, this.lineY - D.RHYTHM.good, w - 80, D.RHYTHM.good * 2);
      // 音符
      for (const n of this.notes) {
        if (n.judged) continue;
        const x = this.laneX(n.lane);
        ctx.fillStyle = '#6cf0ff';
        ctx.beginPath(); ctx.arc(x, n.y, 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }
      // 分数
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(`分数 ${this.score}`, 20, 80);
      ctx.fillStyle = '#ffcf5c'; ctx.font = '16px system-ui';
      ctx.fillText(`连击 ${this.combo}  最高 ${this.maxCombo}`, 20, 108);
      ctx.textAlign = 'center'; ctx.fillStyle = '#8b8bb0'; ctx.font = '13px system-ui';
      ctx.fillText('空格：在判定线按拍 · 完美命中得高分', w / 2, h - 20);
      ctx.restore();

      if (this.done) {
        ctx.save(); ctx.fillStyle = 'rgba(10,10,31,0.92)'; ctx.fillRect(0, 0, w, h);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6cf0ff'; ctx.font = 'bold 36px system-ui'; ctx.fillText('心流已入定', w / 2, h / 2 - 40);
        ctx.fillStyle = '#fff'; ctx.font = '18px system-ui'; ctx.fillText(`命中 ${this.hit} · 漏 ${this.miss} · 最高连击 ${this.maxCombo}`, w / 2, h / 2 + 4);
        ctx.fillStyle = '#ffcf5c'; ctx.font = '17px system-ui'; ctx.fillText(`获得修为 +${this.gain}`, w / 2, h / 2 + 40);
        ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui'; ctx.fillText('按 Enter 返回', w / 2, h / 2 + 80);
        ctx.restore();
      }
    }
  };
  NG.scenes.register('rhythm', Rhythm);
})(window);
