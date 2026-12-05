/* =============================================================
 * 玩法 realms/bughunt.js —— Bug 猎杀
 * 60 题 / 4 语言 / 3 难度 / 每 5 题首领 / 错题本与道具
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;
  const BOOK_KEY = 'nocturne_bug_book_v1';
  const DIFFICULTIES = [
    { id: 'easy', label: '初阶', seconds: 30, color: '#6ef3d6' },
    { id: 'medium', label: '进阶', seconds: 24, color: '#ffc857' },
    { id: 'hard', label: '高阶', seconds: 20, color: '#ff6b6b' }
  ];

  const BugHunt = {
    round: 0, totalRounds: 0, sample: null, timeLeft: 30, score: 0,
    found: false, feedback: '', fbTimer: 0, done: false, hearts: 3,
    difficulty: 'easy', pool: [], lineBoxes: [], panel: null,
    tools: null, shieldReady: false, candidateLines: null,
    wrongBook: [], practiceWrong: false, explanation: null,
    splat: null, laughTimer: 0, laughX: 0, laughY: 0,
    correctCount: 0,

    enter() {
      this.difficulty = 'easy';
      this.practiceWrong = false;
      this.loadWrongBook();
      this.startRun();
    },
    loadWrongBook() {
      try {
        const saved = JSON.parse(global.localStorage.getItem(BOOK_KEY) || '{"ids":[]}');
        this.wrongBook = Array.isArray(saved.ids) ? Array.from(new Set(saved.ids)) : [];
      } catch (_) { this.wrongBook = []; }
    },
    saveWrongBook() {
      try { global.localStorage.setItem(BOOK_KEY, JSON.stringify({ v: 1, ids: this.wrongBook.slice(-120) })); } catch (_) {}
    },
    startRun() {
      const all = D.BUG_SAMPLES || [];
      this.pool = this.practiceWrong
        ? all.filter(q => this.wrongBook.includes(q.id))
        : all.filter(q => q.difficulty === this.difficulty);
      this.round = 0; this.totalRounds = this.pool.length;
      this.score = 0; this.correctCount = 0; this.hearts = 3;
      this.done = false; this.sample = null; this.explanation = null;
      this.tools = { magnifier: 1, hourglass: 1, shield: 1 };
      this.shieldReady = false; this.nextRound();
    },
    difficultyRect(i) {
      const w = G.w, width = w < 380 ? 68 : 78;
      return { x: 14 + i * (width + 8), y: 58, w: width, h: 27 };
    },
    toolRect(i) {
      const w = G.w, width = w < 420 ? 92 : 104;
      return { x: 14 + i * (width + 8), y: 92, w: width, h: 27 };
    },
    buildBoxes() {
      this.lineBoxes = [];
      const w = G.w, codeLines = this.sample.code.length;
      const panelW = Math.max(280, Math.min(760, w - 28));
      const lineH = w < 520 ? 32 : 35;
      const panelH = 64 + codeLines * lineH;
      const px = (w - panelW) / 2;
      const py = 154;
      this.sample.code.forEach((line, i) => {
        this.lineBoxes.push({ x: px + 14, y: py + 48 + i * lineH, w: panelW - 28, h: lineH - 2, line: i });
      });
      this.panel = { x: px, y: py, w: panelW, h: panelH, lineH };
    },
    nextRound() {
      if (this.round >= this.totalRounds) { this.finish(); return; }
      this.sample = this.pool[this.round];
      this.timeLeft = DIFFICULTIES.find(d => d.id === this.difficulty).seconds;
      this.found = false; this.feedback = ''; this.fbTimer = 0;
      this.explanation = null; this.candidateLines = null;
      this.round++;
      this.buildBoxes();
    },
    useTool(name) {
      if (!this.tools || !this.tools[name] || this.found || this.done) return;
      this.tools[name]--;
      if (name === 'hourglass') {
        this.timeLeft += 8;
        this.feedback = '⏳ 沙漏为你争取了 8 秒'; this.fbTimer = 1.1;
      } else if (name === 'shield') {
        this.shieldReady = true;
        this.feedback = '🛡 护盾已展开：下一次误点不扣心'; this.fbTimer = 1.1;
      } else if (name === 'magnifier') {
        const candidates = this.sample.code.map((_, i) => i).filter(i => i !== this.sample.bugLine);
        candidates.sort(() => Math.random() - 0.5);
        this.candidateLines = [this.sample.bugLine].concat(candidates.slice(0, 2)).sort((a, b) => a - b);
        this.feedback = '🔍 放大镜：已缩小可疑行范围'; this.fbTimer = 1.1;
      }
      A.click();
    },
    resolve(correct, x, y, chosenLine) {
      this.found = true;
      this.fbTimer = 4.6;
      this.explanation = {
        title: correct ? '小虫被拍扁了！' : '发现错误，来看看解析',
        chosenLine: chosenLine,
        wrongLine: this.sample.bugLine,
        answer: this.sample.answer,
        fix: this.sample.fix,
        explanation: this.sample.explanation,
        mnemonic: this.sample.mnemonic
      };
      if (correct) {
        this.correctCount++;
        const gain = Math.max(10, Math.floor(this.timeLeft * 10));
        this.score += gain;
        this.feedback = '✓ 命中！+' + gain + ' 分';
        this.splat = { x, y, t: 0.65 };
        P.burst(x, y, 28, { color: '#1b1734', shape: 'circle' });
        P.burst(x, y, 14, { color: '#6ef3d6', shape: 'spark' });
        A.correct();
      } else {
        if (this.shieldReady) {
          this.shieldReady = false;
          this.feedback = '🛡 护盾挡住了误点！';
        } else {
          this.hearts = Math.max(0, this.hearts - 1);
          this.feedback = '✗ 小虫嘲笑你：嘿嘿，再检查一遍！ -1 心';
        }
        this.laughTimer = 1.2; this.laughX = x; this.laughY = y;
        this.wrongBook.push(this.sample.id);
        this.wrongBook = Array.from(new Set(this.wrongBook)).slice(-120);
        this.saveWrongBook();
        A.wrong();
      }
    },
    update(dt) {
      if (this.done) {
        if (NG.input.pressed['Enter'] || NG.input.mouse.clicked) NG.scenes.go('menu');
        return;
      }
      if (this.laughTimer > 0) this.laughTimer -= dt;
      if (this.splat) { this.splat.t -= dt; if (this.splat.t <= 0) this.splat = null; }

      const m = NG.input.mouse;
      if (NG.input.pressed['Escape']) { NG.scenes.go('menu'); return; }

      // 难度切换会开启该档完整题库；错题练习独立入口。
      if (m.clicked && !this.found) {
        for (let i = 0; i < DIFFICULTIES.length; i++) {
          if (NG.hitRect(m.x, m.y, this.difficultyRect(i))) {
            this.difficulty = DIFFICULTIES[i].id;
            this.practiceWrong = false; this.startRun(); A.click(); return;
          }
        }
        const wrongRect = { x: G.w - 150, y: 58, w: 136, h: 27 };
        if (NG.hitRect(m.x, m.y, wrongRect)) {
          this.practiceWrong = true; this.startRun();
          if (!this.totalRounds) this.feedback = '错题本还是空的，先完成几道题吧。';
          A.click(); return;
        }
        for (let i = 0; i < 3; i++) {
          if (NG.hitRect(m.x, m.y, this.toolRect(i))) {
            this.useTool(['magnifier', 'hourglass', 'shield'][i]); return;
          }
        }
      }

      if (this.found) {
        this.fbTimer -= dt;
        if (this.fbTimer <= 0) {
          if (this.hearts <= 0) this.finish();
          else this.nextRound();
        }
        if (m.clicked || NG.input.pressed['Enter']) { this.fbTimer = 0; }
        return;
      }

      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.resolve(false, this.panel.x + this.panel.w / 2, this.panel.y + this.panel.h, -1);
        this.feedback = '时间到！本题扣一颗心。';
        return;
      }

      if (m.clicked) {
        for (const b of this.lineBoxes) {
          if (!NG.hitRect(m.x, m.y, b)) continue;
          if (this.candidateLines && !this.candidateLines.includes(b.line)) {
            this.feedback = '放大镜提示：先检查高亮范围。'; this.fbTimer = 0.9; A.click(); break;
          }
          this.resolve(b.line === this.sample.bugLine, m.x, m.y, b.line);
          break;
        }
      }
    },
    finish() {
      this.done = true;
      const gain = Math.floor(this.score / 20);
      NG.save.addCultivation(gain);
      NG.save.data.best['bughunt'] = Math.max(NG.save.data.best['bughunt'] || 0, this.score);
      const accuracy = this.totalRounds ? this.correctCount / this.totalRounds : 0;
      const stars = accuracy >= 0.9 ? 3 : accuracy >= 0.7 ? 2 : accuracy >= 0.5 ? 1 : 0;
      NG.save.data.best['bughuntStars'] = Math.max(NG.save.data.best['bughuntStars'] || 0, stars);
      NG.save.save();
      this.gain = gain; this.stars = stars; A.levelup();
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);

      // 难度与道具栏
      DIFFICULTIES.forEach((d, i) => {
        const b = this.difficultyRect(i), active = !this.practiceWrong && this.difficulty === d.id;
        S.drawButton(ctx, { ...b, label: d.label, color: d.color, hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b), alpha: active ? 1 : 0.56 }, G.time);
      });
      const wrongRect = { x: w - 150, y: 58, w: 136, h: 27 };
      S.drawButton(ctx, { ...wrongRect, label: '错题重练 ' + this.wrongBook.length, color: '#9b7bff', hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, wrongRect) }, G.time);
      const tools = [
        ['magnifier', '🔍 放大镜', '#9b7bff'],
        ['hourglass', '⏳ +8秒', '#ffc857'],
        ['shield', '🛡 护盾', '#6ef3d6']
      ];
      tools.forEach((tool, i) => {
        const b = this.toolRect(i);
        S.drawButton(ctx, { ...b, label: this.tools && this.tools[tool[0]] ? tool[1] : tool[1] + ' ×0', color: tool[2], hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b), alpha: this.tools && this.tools[tool[0]] ? 1 : 0.32 }, G.time);
      });

      if (this.done) {
        ctx.save(); ctx.fillStyle = 'rgba(7,8,28,0.92)'; ctx.fillRect(0, 48, w, h - 48);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffc857'; ctx.font = 'bold 32px system-ui'; ctx.fillText('Bug 猎杀结算', w / 2, h / 2 - 70);
        ctx.fillStyle = '#fff'; ctx.font = '18px system-ui'; ctx.fillText('得分 ' + this.score + ' · 修为 +' + this.gain, w / 2, h / 2 - 28);
        ctx.fillStyle = '#ffc857'; ctx.font = '24px system-ui'; ctx.fillText('★'.repeat(this.stars) + '☆'.repeat(3 - this.stars), w / 2, h / 2 + 10);
        ctx.fillStyle = '#b9c2e8'; ctx.font = '13px system-ui'; ctx.fillText(this.correctCount + ' / ' + this.totalRounds + ' 题正确 · 错题本 ' + this.wrongBook.length + ' 题', w / 2, h / 2 + 42);
        ctx.fillText('按 Enter 或点击画面返回', w / 2, h / 2 + 78);
        ctx.restore(); return;
      }
      if (!this.sample) return;

      const p = this.panel;
      const difficulty = DIFFICULTIES.find(d => d.id === this.difficulty);
      S.drawHpBar(ctx, p.x, 132, p.w, 12, this.timeLeft / difficulty.seconds, this.timeLeft < 5 ? '#ff6b6b' : '#ffc857', this.timeLeft.toFixed(1) + 's');
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 15px system-ui';
      ctx.fillText('得分 ' + this.score, w - 18, 112);
      ctx.fillStyle = '#ff6b6b'; ctx.font = '17px system-ui';
      ctx.fillText('♥ '.repeat(this.hearts) + '♡ '.repeat(3 - this.hearts), w - 18, 135);
      ctx.textAlign = 'left'; ctx.fillStyle = '#c8c9ec'; ctx.font = '11px system-ui';
      ctx.fillText((this.practiceWrong ? '错题重练' : difficulty.label) + ' · ' + this.round + '/' + this.totalRounds + (this.sample.boss ? ' · 首领题' : ''), p.x + 4, 148);

      // 展开卷轴代码区
      ctx.save();
      ctx.fillStyle = 'rgba(22,18,48,0.94)'; ctx.strokeStyle = 'rgba(255,200,87,0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(p.x, p.y, p.w, p.h, 14); else ctx.rect(p.x, p.y, p.w, p.h);
      ctx.fill(); ctx.stroke();
      const paper = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
      paper.addColorStop(0, 'rgba(255,200,87,0.07)'); paper.addColorStop(1, 'rgba(155,123,255,0.035)');
      ctx.fillStyle = paper; ctx.fillRect(p.x + 3, p.y + 3, p.w - 6, p.h - 6);
      ctx.textAlign = 'left'; ctx.fillStyle = '#ffc857'; ctx.font = '12px system-ui';
      ctx.fillText('✦ ' + this.sample.lang + ' · 展开卷轴 · 找出唯一的 Bug 行', p.x + 18, p.y + 25);
      this.sample.code.forEach((line, i) => {
        const b = this.lineBoxes[i];
        const hover = !this.found && NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b);
        const narrowedOut = this.candidateLines && !this.candidateLines.includes(i);
        if (hover) { ctx.fillStyle = 'rgba(110,243,214,0.13)'; ctx.fillRect(b.x, b.y - 2, b.w, b.h); }
        if (this.found && this.explanation && i === this.sample.bugLine) {
          ctx.fillStyle = 'rgba(255,107,107,0.16)'; ctx.fillRect(b.x, b.y - 2, b.w, b.h);
        } else if (narrowedOut) {
          ctx.fillStyle = 'rgba(5,7,20,0.42)'; ctx.fillRect(b.x, b.y - 2, b.w, b.h);
        }
        ctx.fillStyle = narrowedOut ? '#666b88' : '#e3e5ff';
        ctx.font = (w < 520 ? '11px' : '13px') + ' ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(String(i + 1).padStart(2, '0') + '  ' + line, b.x + 8, b.y + 19);
      });

      // 小虫沿着代码行随机爬动，不提前暗示正确答案。
      if (!this.found && this.lineBoxes.length) {
        const bugIndex = Math.floor((G.time * 1.7) % this.lineBoxes.length);
        const bugLine = this.lineBoxes[bugIndex];
        ctx.font = '18px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('🐛', p.x + p.w - 18, bugLine.y + 18);
      }
      if (this.splat) {
        ctx.globalAlpha = U.clamp(this.splat.t / 0.65, 0, 1);
        ctx.fillStyle = '#17132c'; ctx.beginPath(); ctx.arc(this.splat.x, this.splat.y, 14 + (0.65 - this.splat.t) * 20, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (this.laughTimer > 0) {
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffcf5c'; ctx.font = 'bold 16px system-ui';
        ctx.fillText('嘿嘿～', this.laughX, this.laughY - 18);
      }
      ctx.restore();

      // 解析卡：展示错因、修正写法与记忆口诀。
      if (this.found && this.explanation) {
        const cardW = Math.min(w - 28, 720), cardH = 142;
        const cardX = (w - cardW) / 2, cardY = Math.min(h - cardH - 50, p.y + p.h + 14);
        ctx.save();
        ctx.fillStyle = 'rgba(9,11,32,0.96)'; ctx.strokeStyle = '#9b7bff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cardX, cardY, cardW, cardH, 14); else ctx.rect(cardX, cardY, cardW, cardH);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 13px system-ui';
        ctx.fillText(this.explanation.title, cardX + 14, cardY + 22);
        ctx.fillStyle = '#e2e5ff'; ctx.font = '11px system-ui';
        ctx.fillText('错在哪：' + this.explanation.explanation, cardX + 14, cardY + 46);
        ctx.fillStyle = '#6ef3d6'; ctx.fillText('正确写法：' + this.explanation.fix, cardX + 14, cardY + 70);
        ctx.fillStyle = '#c7b8ff'; ctx.fillText('记忆口诀：' + this.explanation.mnemonic, cardX + 14, cardY + 94);
        ctx.fillStyle = '#9aa5ca'; ctx.textAlign = 'right'; ctx.fillText('点击 / Enter 继续', cardX + cardW - 14, cardY + 122);
        ctx.restore();
      }
    }
  };
  NG.scenes.register('bughunt', BugHunt);
})(window);
