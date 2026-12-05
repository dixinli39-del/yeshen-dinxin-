/* 卦象推演 —— 每日一卦、今日运势卡、无奖励练习、图鉴与打卡日历 */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;
  const CARD_KEY = 'nocturne_hexagram_card_v1';
  const FORTUNES = [
    { yi: '重构', ji: '周五上线', note: '先理清结构，再增加新功能。' },
    { yi: '结对编程', ji: '闭门造车', note: '把思路讲给别人听，答案会更清楚。' },
    { yi: '补充日志', ji: '盲目猜测', note: '让状态可见，问题就有迹可循。' },
    { yi: '先写测试', ji: '跳过验证', note: '变化之前先建立安全网。' },
    { yi: '小步发布', ji: '一次改太多', note: '每次只改变一件事，方便回滚。' },
    { yi: '设置重试', ji: '无限循环重试', note: '恢复要有次数、退避和超时边界。' },
    { yi: '划清边界', ji: '越权修改', note: '先确认职责，再动手改状态。' },
    { yi: '夯实基础', ji: '忽略备份', note: '可靠系统从稳定的数据与基础设施开始。' }
  ];

  const Hex = {
    puzzle: null, options: [], chosen: null, answered: false, correct: false,
    done: false, practiceMode: false, practiceIndex: 0, panelMode: 'question',
    card: null, lastCard: null, gain: 0,
    enter() {
      const rng = U.seeded(U.todaySeed());
      if (!D.validateHexagrams || !D.validateHexagrams()) throw new Error('[夜神] 八卦数据校验失败，已阻止显示不一致题目。');
      this.puzzle = D.HEXAGRAMS[Math.floor(rng() * D.HEXAGRAMS.length)];
      const expectedPattern = D.HEXAGRAM_PATTERN_MAP[this.puzzle.name];
      const visiblePattern = this.puzzle.lines.map(v => v === 1 ? '1' : '0').join('');
      if (visiblePattern !== expectedPattern || this.puzzle.answer !== this.puzzle.name) {
        throw new Error('[夜神] 卦象图形与题目答案不一致：' + this.puzzle.name);
      }
      this.options = this.shuffleOptions(this.puzzle, rng);
      this.chosen = null; this.answered = false; this.correct = false;
      this.practiceMode = false; this.practiceIndex = 0; this.panelMode = 'question';
      const todayKey = 'hex_' + U.todaySeed();
      this.done = NG.save.data.log.includes(todayKey);
      this.card = this.readCard();
      if (this.done) {
        if (!this.card || this.card.date !== String(U.todaySeed())) this.card = this.createCard(this.puzzle);
        this.panelMode = 'home';
      }
    },
    shuffleOptions(puzzle, rng) {
      const opts = puzzle.options.slice();
      for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      return opts;
    },
    readCard() {
      try { return JSON.parse(global.localStorage.getItem(CARD_KEY) || 'null'); } catch (_) { return null; }
    },
    writeCard(card) {
      this.card = card;
      try { global.localStorage.setItem(CARD_KEY, JSON.stringify(card)); } catch (_) {}
    },
    createCard(puzzle) {
      const index = D.HEXAGRAMS.indexOf(puzzle);
      const fortune = FORTUNES[Math.max(0, index)];
      return {
        date: String(U.todaySeed()), name: puzzle.name, lines: puzzle.lines.slice(),
        meaning: puzzle.meaning, analogy: puzzle.analogy, hint: puzzle.hint,
        yi: fortune.yi, ji: fortune.ji, note: fortune.note,
        createdAt: new Date().toISOString()
      };
    },
    dateSeed(date) {
      return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    },
    getStreak() {
      let streak = 0;
      const now = new Date();
      for (let i = 0; i < 366; i++) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        if (NG.save.data.log.includes('hex_' + this.dateSeed(day))) streak++;
        else break;
      }
      return streak;
    },
    optionRect(i) {
      const w = G.w, gap = w < 620 ? 8 : 20, bh = 56;
      const bw = Math.min(160, (w - 40 - (this.options.length - 1) * gap) / this.options.length);
      const totalW = this.options.length * bw + (this.options.length - 1) * gap;
      return { x: (w - totalW) / 2 + i * (bw + gap), y: G.h * 0.62, w: bw, h: bh };
    },
    actionRect(i) {
      const w = G.w, gap = 10, cols = w < 560 ? 2 : 4;
      const bw = Math.min(180, (w - 32 - gap * (cols - 1)) / cols);
      const row = Math.floor(i / cols), col = i % cols;
      const totalW = cols * bw + (cols - 1) * gap;
      return { x: (w - totalW) / 2 + col * (bw + gap), y: G.h - 128 + row * 42, w: bw, h: 34 };
    },
    saveCardImage() {
      if (!global.document || !global.document.createElement) return;
      const canvas = global.document.createElement('canvas');
      canvas.width = 1200; canvas.height = 1500;
      const ctx = canvas.getContext && canvas.getContext('2d');
      if (!ctx || !canvas.toDataURL) return;
      const g = ctx.createLinearGradient(0, 0, 1200, 1500);
      g.addColorStop(0, '#0b0a1f'); g.addColorStop(0.55, '#1a1740'); g.addColorStop(1, '#090d24');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1200, 1500);
      ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 8; ctx.strokeRect(48, 48, 1104, 1404);
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 42px system-ui';
      ctx.fillText('NOCTURNE · 今日运势', 600, 145);
      ctx.fillStyle = '#f5efff'; ctx.font = 'bold 110px system-ui'; ctx.fillText(this.card.name + '卦', 600, 340);
      this.drawTrigram(ctx, 600, 540, this.card.lines, 2.6);
      S.drawMascot(ctx, 600, 800, 220, 'happy');
      ctx.fillStyle = '#6ef3d6'; ctx.font = 'bold 42px system-ui'; ctx.fillText('宜 · ' + this.card.yi, 600, 1030);
      ctx.fillStyle = '#ff8a8a'; ctx.fillText('忌 · ' + this.card.ji, 600, 1100);
      ctx.fillStyle = '#d6d9f5'; ctx.font = '28px system-ui'; ctx.fillText(this.card.meaning, 600, 1210);
      ctx.fillText(this.card.analogy, 600, 1270);
      ctx.fillStyle = '#aab3d7'; ctx.font = '22px system-ui'; ctx.fillText('仅作编程灵感，不构成现实决策建议', 600, 1360);
      const link = global.document.createElement('a');
      link.href = canvas.toDataURL('image/png'); link.download = 'nocturne-today-fortune.png';
      if (link.click) link.click();
    },
    drawTrigram(ctx, cx, cy, lines, scale) {
      // lines[0] 永远是画面最上爻；依次向下，不做隐式反转。
      if (!Array.isArray(lines) || lines.length !== 3 || lines.some(v => v !== 0 && v !== 1)) {
        throw new Error('[夜神] 卦象必须包含从上到下的三条阴阳爻。');
      }
      ctx.save(); ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 8 * scale; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const y = cy - 48 * scale + i * 48 * scale;
        if (lines[i] === 1) {
          ctx.beginPath(); ctx.moveTo(cx - 74 * scale, y); ctx.lineTo(cx + 74 * scale, y); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(cx - 74 * scale, y); ctx.lineTo(cx - 18 * scale, y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + 18 * scale, y); ctx.lineTo(cx + 74 * scale, y); ctx.stroke();
        }
      }
      ctx.restore();
    },
    startPractice() {
      this.practiceMode = true; this.practiceIndex = (this.practiceIndex + 1) % D.HEXAGRAMS.length;
      this.puzzle = D.HEXAGRAMS[this.practiceIndex];
      this.options = this.shuffleOptions(this.puzzle, U.seeded(U.todaySeed() + this.practiceIndex + 91));
      this.chosen = null; this.answered = false; this.correct = false; this.panelMode = 'question';
    },
    update(dt) {
      const m = NG.input.mouse;
      if (this.panelMode === 'home') {
        if (NG.input.pressed['Escape']) { NG.scenes.go('menu'); return; }
        const actions = ['save', 'practice', 'index', 'calendar'];
        for (let i = 0; i < actions.length; i++) {
          if (m.clicked && NG.hitRect(m.x, m.y, this.actionRect(i))) {
            if (actions[i] === 'save') this.saveCardImage();
            if (actions[i] === 'practice') this.startPractice();
            if (actions[i] === 'index') this.panelMode = 'index';
            if (actions[i] === 'calendar') this.panelMode = 'calendar';
            A.click(); return;
          }
        }
        if (NG.input.pressed['Enter']) NG.scenes.go('menu');
        return;
      }
      if (this.panelMode === 'index' || this.panelMode === 'calendar') {
        if (NG.input.pressed['Escape'] || NG.input.pressed['Enter'] || m.clicked) this.panelMode = 'home';
        return;
      }
      if (this.answered) {
        if (NG.input.pressed['Escape']) { this.panelMode = this.practiceMode ? 'question' : 'home'; return; }
        if (NG.input.pressed['Enter'] || m.clicked) {
          if (this.practiceMode) this.startPractice();
          else if (!this.correct) { this.answered = false; this.chosen = null; }
          else this.panelMode = 'home';
        }
        return;
      }
      if (m.clicked) {
        for (let i = 0; i < this.options.length; i++) {
          if (!NG.hitRect(m.x, m.y, this.optionRect(i))) continue;
          this.chosen = this.options[i]; this.answered = true;
          this.correct = this.chosen === this.puzzle.answer;
          if (this.correct) {
            A.correct();
            if (!this.practiceMode) { this.gain = 50; NG.save.addCultivation(this.gain);
            const todayKey = 'hex_' + U.todaySeed();
            if (!NG.save.data.log.includes(todayKey)) NG.save.data.log.push(todayKey);
            this.writeCard(this.createCard(this.puzzle));
            NG.save.data.best['hexagram'] = Math.max(NG.save.data.best['hexagram'] || 0, 1);
            NG.save.data.best['hexagramStars'] = Math.max(NG.save.data.best['hexagramStars'] || 0, 3);
            NG.save.save();
            P.burst(G.w / 2, G.h * 0.5, 30, { color: '#c58cff', shape: 'circle' });
            }
          } else A.wrong();
          break;
        }
      }
      if (NG.input.pressed['Escape']) NG.scenes.go('menu');
    },
    renderHeader(ctx, w, title) {
      ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857';
      ctx.font = 'bold 28px system-ui'; ctx.fillText(title, w / 2, 104); ctx.restore();
    },
    renderHome(ctx, w, h) {
      const c = this.card || this.createCard(this.puzzle);
      ctx.save();
      ctx.fillStyle = 'rgba(12,13,38,0.9)'; ctx.strokeStyle = 'rgba(255,200,87,0.65)'; ctx.lineWidth = 1.5;
      const compact = h < 680;
      const cardW = Math.min(w - 32, 620), cardX = (w - cardW) / 2, cardY = compact ? 122 : 144, cardH = h - (compact ? 250 : 300);
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cardX, cardY, cardW, cardH, 18); else ctx.rect(cardX, cardY, cardW, cardH);
      ctx.fill(); ctx.stroke();
      S.drawMascot(ctx, w / 2, cardY + (compact ? 48 : 78), compact ? 50 : 68, 'happy');
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857'; ctx.font = compact ? 'bold 19px system-ui' : 'bold 25px system-ui';
      ctx.fillText(c.name + '卦 · 今日运势', w / 2, cardY + (compact ? 94 : 140));
      ctx.fillStyle = '#e7e9ff'; ctx.font = compact ? '10px system-ui' : '13px system-ui'; ctx.fillText(c.meaning, w / 2, cardY + (compact ? 122 : 174));
      this.drawTrigram(ctx, w / 2, cardY + (compact ? 168 : 235), c.lines, compact ? 0.52 : 0.72);
      ctx.fillStyle = '#6ef3d6'; ctx.font = compact ? 'bold 14px system-ui' : 'bold 18px system-ui'; ctx.fillText('宜 · ' + c.yi, w / 2, cardY + (compact ? 218 : 302));
      ctx.fillStyle = '#ff8585'; ctx.fillText('忌 · ' + c.ji, w / 2, cardY + (compact ? 244 : 334));
      ctx.fillStyle = '#c9cbee'; ctx.font = compact ? '10px system-ui' : '12px system-ui'; ctx.fillText(c.note, w / 2, cardY + (compact ? 270 : 366));
      ctx.fillStyle = '#aeb8dc'; ctx.fillText('编程类比：' + c.analogy, w / 2, cardY + (compact ? 294 : 394));
      ctx.fillStyle = '#9b7bff'; ctx.fillText('连续参悟 ' + this.getStreak() + ' 天', w / 2, cardY + (compact ? 318 : 422));
      ctx.restore();
      const labels = ['保存今日卡片', '无奖励练习', '卦象图鉴', '打卡日历'];
      labels.forEach((label, i) => {
        const b = this.actionRect(i);
        S.drawButton(ctx, { ...b, label, color: ['#ffc857','#6ef3d6','#9b7bff','#ff8bba'][i], hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b) }, G.time);
      });
    },
    renderIndex(ctx, w, h) {
      this.renderHeader(ctx, w, '八卦图鉴 · 从上到下读爻');
      const cols = 2, gap = 10, margin = 18, compact = h < 680, cw = (w - margin * 2 - gap) / cols, ch = compact ? 82 : 108;
      D.HEXAGRAMS.forEach((hex, i) => {
        const x = margin + (i % cols) * (cw + gap), y = (compact ? 112 : 132) + Math.floor(i / cols) * (ch + 10);
        ctx.fillStyle = 'rgba(16,18,48,0.88)'; ctx.strokeStyle = 'rgba(155,123,255,0.45)';
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, cw, ch, 12); else ctx.rect(x, y, cw, ch);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 16px system-ui'; ctx.fillText(hex.name + '卦', x + 12, y + 24);
        this.drawTrigram(ctx, x + cw - 42, y + 44, hex.lines, compact ? 0.28 : 0.34);
        ctx.fillStyle = '#d5daf4'; ctx.font = '10px system-ui'; ctx.fillText(hex.meaning, x + 12, y + 44, cw - 72);
        ctx.fillStyle = '#6ef3d6'; ctx.fillText('类比：' + hex.analogy, x + 12, y + (compact ? 64 : 76), cw - 24);
      });
      ctx.textAlign = 'center'; ctx.fillStyle = '#9ca7cb'; ctx.font = '12px system-ui'; ctx.fillText('点击任意处返回今日卡片', w / 2, h - 24);
    },
    renderCalendar(ctx, w, h) {
      this.renderHeader(ctx, w, '连续参悟日历');
      const today = new Date(), gap = 8, cols = 7, cell = Math.min(46, (w - 44 - gap * 6) / 7);
      const totalW = cols * cell + gap * 6, sx = (w - totalW) / 2, sy = 200;
      for (let i = 13; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
        const row = Math.floor((13 - i) / 7), col = (13 - i) % 7;
        const x = sx + col * (cell + gap), y = sy + row * (cell + 18);
        const done = NG.save.data.log.includes('hex_' + this.dateSeed(date));
        ctx.fillStyle = done ? 'rgba(110,243,214,0.18)' : 'rgba(20,22,52,0.82)';
        ctx.strokeStyle = done ? '#6ef3d6' : 'rgba(155,123,255,0.3)';
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, cell, cell, 9); else ctx.rect(x, y, cell, cell);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = done ? '#6ef3d6' : '#9ba4c7';
        ctx.font = '11px system-ui'; ctx.fillText(String(date.getDate()), x + cell / 2, y + cell / 2 + 4);
      }
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 16px system-ui';
      ctx.fillText('当前连续 ' + this.getStreak() + ' 天', w / 2, 160);
      ctx.fillStyle = '#9ca7cb'; ctx.font = '12px system-ui'; ctx.fillText('青色代表已完成 · 点击返回', w / 2, h - 24);
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);
      if (this.panelMode === 'home') { this.renderHome(ctx, w, h); return; }
      if (this.panelMode === 'index') { this.renderIndex(ctx, w, h); return; }
      if (this.panelMode === 'calendar') { this.renderCalendar(ctx, w, h); return; }
      this.renderHeader(ctx, w, this.practiceMode ? '无奖励练习 · ' + this.puzzle.name + '卦' : '每日卦象推演');
      const cx = w / 2, cy = h * 0.32;
      ctx.fillStyle = '#aab5d9'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('爻序按画面从上到下读取', w / 2, 132);
      this.drawTrigram(ctx, cx, cy, this.puzzle.lines, 0.78);
      ctx.fillStyle = '#c7c7ff'; ctx.font = '15px system-ui';
      ctx.fillText('「' + this.puzzle.hint + '」', w / 2, cy + 82);
      this.options.forEach((opt, i) => {
        const b = this.optionRect(i);
        const hover = NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b);
        let col = '#9b7bff';
        if (this.answered && opt === this.puzzle.answer) col = '#6ef3d6';
        else if (this.answered && opt === this.chosen) col = '#ff6b6b';
        S.drawButton(ctx, { ...b, label: opt + '卦', color: col, hover }, G.time);
      });
      if (this.answered) {
        ctx.textAlign = 'center'; ctx.fillStyle = this.correct ? '#6ef3d6' : '#ff6b6b';
        ctx.font = 'bold 16px system-ui';
        ctx.fillText(this.correct ? (this.practiceMode ? '练习正确 · 不发放修为' : '悟道成功 · 修为 +50') : '再观察爻序：正确答案是 ' + this.puzzle.answer + '卦', w / 2, h * 0.8);
        ctx.fillStyle = '#c5c9e8'; ctx.font = '12px system-ui';
        ctx.fillText(this.puzzle.meaning, w / 2, h * 0.8 + 24);
        ctx.fillText('编程类比：' + this.puzzle.analogy, w / 2, h * 0.8 + 44);
        ctx.fillText(this.practiceMode ? '按 Enter / 点击继续下一卦' : '按 Enter / 点击继续', w / 2, h * 0.8 + 68);
      }
    }
  };
  NG.scenes.register('hexagram', Hex);
})(window);
