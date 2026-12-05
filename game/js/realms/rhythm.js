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
    timingMs(note) {
      return Math.abs(note.y - this.lineY) / this.noteSpeed * 1000;
    },
    judge(note) {
      /* 配置里的 perfect/good 单位是毫秒，必须先把像素位移换算成时间差。 */
      const deltaMs = this.timingMs(note);
      let acc = null;
      if (deltaMs <= D.RHYTHM.perfect) acc = 'perfect';
      else if (deltaMs <= D.RHYTHM.good) acc = 'good';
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
    laneX(lane) { return G.w * (lane + 0.5) / 4; },
    update(dt) {
      const cfg = D.RHYTHM;
      if (!this.done) {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.idx < cfg.notes) { this.spawn(); this.spawnT = this.beatInterval; }
        for (const n of this.notes) if (!n.judged) n.y += this.noteSpeed * dt;
        // 漏判：按毫秒判定窗换算成像素距离，和实际音符速度保持一致。
        const missPx = this.noteSpeed * D.RHYTHM.good / 1000;
        for (const n of this.notes) {
          if (!n.judged && n.y > this.lineY + missPx) {
            n.judged = true; this.combo = 0; this.miss++; A.wrong();
            P.floatText(this.laneX(n.lane), this.lineY, 'Miss', '#ff7c6c');
          }
        }
        // 键盘空格可打最近一颗音符；触屏/鼠标点击则打对应四分道内最近的音符。
        const tapped = NG.input.mouse.clicked;
        const keyboardHit = NG.input.pressed[' '];
        if (tapped || keyboardHit) {
          const lane = tapped ? U.clamp(Math.floor(NG.input.mouse.x / (G.w / 4)), 0, 3) : null;
          let best = null, bd = Infinity;
          for (const n of this.notes) {
            if (n.judged || (lane !== null && n.lane !== lane)) continue;
            const delta = this.timingMs(n);
            if (delta < bd) { bd = delta; best = n; }
          }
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
      const accuracy = this.hit + this.miss ? this.hit / (this.hit + this.miss) : 0;
      const stars = accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= 0.6 ? 1 : 0;
      NG.save.data.best['rhythmStars'] = Math.max(NG.save.data.best['rhythmStars'] || 0, stars);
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
      // 四条可点击音符轨道与毫秒判定区
      const laneW = w / 4;
      const goodPx = this.noteSpeed * D.RHYTHM.good / 1000;
      const perfectPx = this.noteSpeed * D.RHYTHM.perfect / 1000;
      for (let lane = 0; lane < 4; lane++) {
        ctx.fillStyle = lane % 2 ? 'rgba(124,108,255,0.035)' : 'rgba(108,240,255,0.045)';
        ctx.fillRect(lane * laneW, 48, laneW, this.lineY - 48);
        if (lane > 0) {
          ctx.strokeStyle = 'rgba(199,199,255,0.12)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(lane * laneW, 48); ctx.lineTo(lane * laneW, this.lineY + goodPx); ctx.stroke();
        }
      }
      ctx.fillStyle = U.rgba('#6cf0ff', 0.08);
      ctx.fillRect(40, this.lineY - goodPx, w - 80, goodPx * 2);
      ctx.fillStyle = U.rgba('#ffcf5c', 0.12);
      ctx.fillRect(40, this.lineY - perfectPx, w - 80, perfectPx * 2);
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
      ctx.fillText('空格 / 点击或触摸对应音符轨道 · 越接近判定线得分越高', w / 2, h - 20);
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
