/* =============================================================
 * 心流节奏：DFJK 四轨、空格简易模式、长按/双押、三首 WebAudio 曲目
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;
  const KEY_LANES = { d: 0, f: 1, j: 2, k: 3, D: 0, F: 1, J: 2, K: 3 };

  const Rhythm = {
    keyLane: KEY_LANES,
    notes: [], lineY: 0, score: 0, combo: 0, maxCombo: 0, hit: 0, miss: 0, flowAnnounced: false,
    spawnT: 0, idx: 0, done: false, songIndex: 0, difficultyIndex: 1, flowActive: false,
    enter() { this.songIndex = 0; this.difficultyIndex = 1; this.resetRun(); },
    song() { return D.RHYTHM.songs[this.songIndex]; },
    difficulty() { return D.RHYTHM.difficulties[this.difficultyIndex]; },
    resetRun() {
      this.notes = []; this.score = 0; this.combo = 0; this.maxCombo = 0;
      this.hit = 0; this.miss = 0; this.spawnT = 0; this.idx = 0; this.done = false;
      this.flowActive = false; this.flowAnnounced = false; this.lineY = G.h * 0.78;
      this.beatInterval = 60 / this.song().bpm;
      this.noteSpeed = this.difficulty().speed;
      A.startMusic(this.song().id, this.song().bpm);
    },
    songRect(i) { return { x: 16 + i * 118, y: 58, w: 108, h: 26 }; },
    difficultyRect(i) { return { x: 16 + i * 90, y: 90, w: 82, h: 24 }; },
    spawn() {
      const pattern = this.song().pattern;
      const lane = pattern[this.idx % pattern.length];
      const type = this.idx % 7 === 4 ? 'hold' : this.idx % 5 === 3 ? 'double' : 'tap';
      const group = this.idx;
      this.notes.push({ lane, y: 48, judged: false, type, group, keyword: ['let','if','for','fn'][this.idx % 4], holdRemaining: type === 'hold' ? 0.48 : 0 });
      if (type === 'double') {
        const secondLane = (lane + 2) % 4;
        this.notes.push({ lane: secondLane, y: 48, judged: false, type: 'double', group, keyword: ['map','else','while','return'][this.idx % 4] });
      }
      this.idx++;
    },
    timingMs(note) { return Math.abs(note.y - this.lineY) / this.noteSpeed * 1000; },
    laneX(lane) { return G.w * (lane + 0.5) / 4; },
    laneHeld(lane) {
      const keys = NG.input.keys;
      const keyNames = ['d','f','j','k'];
      if (keys[keyNames[lane]] || keys[keyNames[lane].toUpperCase()]) return true;
      return NG.input.mouse.down && U.clamp(Math.floor(NG.input.mouse.x / (G.w / 4)), 0, 3) === lane;
    },
    missNote(note) {
      note.judged = true; note.holding = false; this.combo = 0; this.miss++;
      A.wrong(); P.floatText(this.laneX(note.lane), this.lineY, 'Miss', '#ff6b6b');
    },
    judge(note) {
      const deltaMs = this.timingMs(note);
      let acc = null;
      if (deltaMs <= D.RHYTHM.perfect) acc = 'perfect';
      else if (deltaMs <= D.RHYTHM.great) acc = 'great';
      else if (deltaMs <= D.RHYTHM.good) acc = 'good';
      if (!acc) { this.missNote(note); return; }
      this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.flowActive = this.combo >= 30;
      if (this.flowActive && !this.flowAnnounced) { this.flowAnnounced = true; if (NG.companion) NG.companion.say('combo'); }
      const base = acc === 'perfect' ? 120 : acc === 'great' ? 85 : 55;
      const typeBonus = note.type === 'hold' ? 1.35 : note.type === 'double' ? 1.2 : 1;
      const flowMultiplier = this.flowActive ? 2 : 1;
      const add = Math.round((base + this.combo * 5) * typeBonus * flowMultiplier);
      this.score += add; this.hit++; note.judged = true;
      const label = acc === 'perfect' ? 'Perfect!' : acc === 'great' ? 'Great!' : 'Good';
      const color = acc === 'perfect' ? '#ffc857' : acc === 'great' ? '#9b7bff' : '#6ef3d6';
      P.floatText(this.laneX(note.lane), this.lineY, label + (this.flowActive ? ' ×2' : ''), color);
      P.burst(this.laneX(note.lane), this.lineY, acc === 'perfect' ? 12 : 7, { color, shape: 'spark' });
      A.correct();
    },
    update(dt) {
      if (this.done) {
        if (NG.input.pressed['Enter'] || NG.input.pressed[' ']) NG.scenes.go('menu');
        if (NG.input.pressed['Escape']) NG.scenes.go('menu');
        return;
      }
      const m = NG.input.mouse;
      if (m.clicked) {
        for (let i = 0; i < D.RHYTHM.songs.length; i++) {
          if (NG.hitRect(m.x, m.y, this.songRect(i))) { this.songIndex = i; this.resetRun(); A.click(); return; }
        }
        for (let i = 0; i < D.RHYTHM.difficulties.length; i++) {
          if (NG.hitRect(m.x, m.y, this.difficultyRect(i))) { this.difficultyIndex = i; this.resetRun(); A.click(); return; }
        }
      }
      if (NG.input.pressed['Escape']) { NG.scenes.go('menu'); return; }

      const cfg = D.RHYTHM;
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.idx < this.difficulty().notes) {
        this.spawn(); this.spawnT = this.beatInterval;
      }
      for (const n of this.notes) if (!n.judged) n.y += this.noteSpeed * dt;

      for (const n of this.notes) {
        if (n.holding) {
          if (this.laneHeld(n.lane)) {
            n.holdRemaining -= dt;
            if (n.holdRemaining <= 0) { n.holding = false; this.judge(n); }
          } else this.missNote(n);
          continue;
        }
        if (!n.judged && !n.holding && n.y > this.lineY + this.noteSpeed * cfg.good / 1000) this.missNote(n);
      }

      // DFJK 四轨分别判定；空格仍可击打最近音符作为简易模式。
      const lanes = Object.keys(NG.input.pressed).filter(key => KEY_LANES[key] !== undefined).map(key => KEY_LANES[key]);
      if (m.clicked) lanes.push(U.clamp(Math.floor(m.x / (G.w / 4)), 0, 3));
      if (NG.input.pressed[' ']) lanes.push(null);
      const handled = new Set();
      for (const lane of lanes) {
        let best = null, bd = Infinity;
        for (const n of this.notes) {
          if (n.judged || n.holding || (lane !== null && n.lane !== lane) || handled.has(n)) continue;
          const delta = this.timingMs(n);
          if (delta < bd) { bd = delta; best = n; }
        }
        if (best && bd <= cfg.good) {
          handled.add(best);
          if (best.type === 'hold') {
            best.holding = true;
            best.holdKey = lane;
            best.y = this.lineY;
            best.holdRemaining = 0.48;
          } else this.judge(best);
        } else if (lane !== null) { this.combo = 0; A.wrong(); }
      }
      if (this.idx >= this.difficulty().notes && this.notes.every(n => n.judged)) {
        this.done = true; this.finish();
      }
    },
    finish() {
      A.stopMusic();
      const gain = Math.floor(this.score / 10) + this.maxCombo * 5;
      NG.save.addCultivation(gain);
      NG.save.data.best.rhythm = Math.max(NG.save.data.best.rhythm || 0, this.score);
      NG.save.data.best.rhythmCombo = Math.max(NG.save.data.best.rhythmCombo || 0, this.maxCombo);
      const accuracy = this.hit + this.miss ? this.hit / (this.hit + this.miss) : 0;
      const stars = accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= 0.6 ? 1 : 0;
      NG.save.data.best.rhythmStars = Math.max(NG.save.data.best.rhythmStars || 0, stars);
      NG.save.save();
      this.gain = gain; this.accuracy = accuracy;
      this.grade = accuracy >= 0.95 ? 'S' : accuracy >= 0.85 ? 'A' : accuracy >= 0.7 ? 'B' : 'C';
      A.levelup();
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      if (this.flowActive) { ctx.fillStyle = 'rgba(155,123,255,0.12)'; ctx.fillRect(0, 48, w, h - 48); }
      NG.ui.drawTopBar(ctx, w);

      D.RHYTHM.songs.forEach((song, i) => {
        const b = this.songRect(i);
        S.drawButton(ctx, { ...b, label: song.name, color: song.id === this.song().id ? '#ffc857' : '#9b7bff', hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b) }, G.time);
      });
      D.RHYTHM.difficulties.forEach((diff, i) => {
        const b = this.difficultyRect(i);
        S.drawButton(ctx, { ...b, label: diff.name, color: i === this.difficultyIndex ? '#6ef3d6' : '#9b7bff', hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b) }, G.time);
      });

      ctx.save();
      ctx.strokeStyle = this.flowActive ? 'rgba(255,200,87,0.95)' : 'rgba(110,243,214,0.6)';
      ctx.lineWidth = this.flowActive ? 4 : 2; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(40, this.lineY); ctx.lineTo(w - 40, this.lineY); ctx.stroke(); ctx.setLineDash([]);
      const laneW = w / 4, goodPx = this.noteSpeed * D.RHYTHM.good / 1000, perfectPx = this.noteSpeed * D.RHYTHM.perfect / 1000;
      for (let lane = 0; lane < 4; lane++) {
        ctx.fillStyle = this.flowActive ? 'rgba(155,123,255,0.08)' : (lane % 2 ? 'rgba(124,108,255,0.035)' : 'rgba(110,243,214,0.045)');
        ctx.fillRect(lane * laneW, 48, laneW, this.lineY - 48);
        ctx.fillStyle = '#bfc6e8'; ctx.font = 'bold 14px ui-monospace,monospace'; ctx.textAlign = 'center';
        ctx.fillText(['D','F','J','K'][lane], lane * laneW + laneW / 2, h - 28);
      }
      ctx.fillStyle = U.rgba('#6ef3d6', 0.08); ctx.fillRect(40, this.lineY - goodPx, w - 80, goodPx * 2);
      ctx.fillStyle = U.rgba('#ffc857', 0.12); ctx.fillRect(40, this.lineY - perfectPx, w - 80, perfectPx * 2);

      for (const n of this.notes) {
        if (n.judged) continue;
        const x = this.laneX(n.lane), color = n.type === 'hold' ? '#ffc857' : n.type === 'double' ? '#9b7bff' : '#6ef3d6';
        if (n.type === 'hold') {
          ctx.strokeStyle = 'rgba(255,200,87,0.55)'; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(x, n.y - 34); ctx.lineTo(x, n.y + 8); ctx.stroke();
        }
        ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - 24, n.y - 12, 48, 24, 8); else ctx.rect(x - 24, n.y - 12, 48, 24);
        ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#0b0a1f'; ctx.font = 'bold 10px ui-monospace,monospace'; ctx.textAlign = 'center';
        ctx.fillText(n.type === 'hold' ? 'HOLD' : n.type === 'double' ? '×2' : n.keyword, x, n.y + 4);
      }

      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('分数 ' + this.score, 18, 154);
      ctx.fillStyle = '#ffc857'; ctx.font = '14px system-ui';
      ctx.fillText('连击 ' + this.combo + ' · 最高 ' + this.maxCombo, 18, 178);
      if (this.flowActive) { ctx.fillStyle = '#ffc857'; ctx.font = 'bold 15px system-ui'; ctx.fillText('✦ 心流状态 · 得分 ×2', 18, 204); }
      ctx.textAlign = 'center'; ctx.fillStyle = '#8b8bb0'; ctx.font = '11px system-ui';
      ctx.fillText('DFJK 四轨 · 长按 HOLD · 双押 ×2 · 空格简易模式', w / 2, h - 8);
      ctx.restore();

      if (this.done) {
        ctx.save(); ctx.fillStyle = 'rgba(10,10,31,0.94)'; ctx.fillRect(0, 48, w, h - 48);
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 38px system-ui';
        ctx.fillText('心流结算 · ' + this.grade, w / 2, h / 2 - 58);
        ctx.fillStyle = '#fff'; ctx.font = '17px system-ui';
        ctx.fillText('命中 ' + this.hit + ' · 漏判 ' + this.miss + ' · 准确率 ' + Math.round(this.accuracy * 100) + '%', w / 2, h / 2 - 12);
        ctx.fillStyle = '#6ef3d6'; ctx.font = 'bold 18px system-ui';
        ctx.fillText('获得修为 +' + this.gain + ' · 最高连击 ' + this.maxCombo, w / 2, h / 2 + 28);
        ctx.fillStyle = '#aab5d9'; ctx.font = '13px system-ui'; ctx.fillText('按 Enter 返回秘境地图', w / 2, h / 2 + 70);
        ctx.restore();
      }
    }
  };
  NG.scenes.register('rhythm', Rhythm);
})(window);
