/* =============================================================
 * 主玩法 realms/weave.js —— 符文织阵
 * 原创机制「代码即肉身」：
 *   1. 敌方是"代码实体"，其源码公开显示（可读）
 *   2. 玩家阅读源码 → 预判其下一步行动
 *   3. 用符文编排一套反制"程序"（序列），点击执行
 *   4. 执行时逐条运行，遇敌方意图触发打断/克制加成
 *   5. "心流共鸣"：编排与敌方节奏契合时触发额外伤害
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;

  const Weave = {
    /* 状态 */
    realmIndex: 0, waveEnemies: [], enemyIndex: 0,
    player: null, enemy: null,
    sequence: [],      // 玩家编排的符文序列（最多6个）
    enemyTurn: 0,      // 敌方程序指针
    phase: 'plan',     // plan | execute | win | lose | reward
    message: '', messageTimer: 0,
    combo: 0, resonance: 0,
    rng: null, fx: [], chapterIntro: null, chapterIntroTimer: 0,

    enter(data) {
      this.realmIndex = data.realmIndex || 0;
      const realm = D.REALMS_WEAVE[this.realmIndex];
      this.waveEnemies = realm.enemies.slice();
      this.enemyIndex = 0;
      this.player = { hp: 100, maxHp: 100, mp: 10, maxMp: 10, shield: 0, hurt: 0 };
      this.sequence = [];
      this.enemyTurn = 0;
      this.enemyDead = false;
      this.lastRunePower = 8;
      this.turnEnded = false;
      this.phase = 'plan';
      this.combo = 0; this.resonance = 0;
      this.rng = U.seeded(U.todaySeed() + this.realmIndex);
      this.fx = [];
      this.spawnEnemy();
      const chapter = realm.chapter || 1;
      const chapterDialogues = {
        1: ['小夜：先读懂敌方源码，别急着出手。', '空指针·蠹：一个空引用，也能让整座秘境崩塌。', '记住：先定位，再反制。'],
        2: ['小夜：敌人开始组合防御、循环与状态变化。', '并发死锁·锁魇：所有线程都在等待，谁也无法前进。', '记住：观察执行顺序，找到打破僵局的符文。'],
        3: ['小夜：最后一章要把边界、递归与内存串起来。', '祖传代码·古龙：旧逻辑缠身，入口藏在层层调用之后。', '记住：拆分问题，逐行预判。']
      };
      this.chapterIntro = chapterDialogues[chapter] || chapterDialogues[1];
      this.chapterIntroTimer = 3.8;
      this.setMessage('阅读敌方源码，编排你的符文反制序列', 2.4);
      // 首次引导
      if (NG.tutorial) {
        if (NG.tutorial.shouldShow('weave')) {
          this.tutorialMsgs = NG.tutorial.tips.weave.slice();
          this.tutorialIdx = 0; this.tutorialTimer = 5;
          NG.tutorial.mark('weave');
        } else { this.tutorialMsgs = null; }
      }
    },

    spawnEnemy() {
      const id = this.waveEnemies[this.enemyIndex];
      const base = D.ENEMIES[id];
      this.enemy = {
        id, name: base.name, hp: base.hp, maxHp: base.hp, color: base.color, skin: base.skin,
        source: base.source.slice(), intent: base.intent, hurt: 0, frozen: false
      };
      this.enemyTurn = 0;
      this.enemyDead = false;
      this.lastRunePower = 8;
    },

    setMessage(m, dur) { this.message = m; this.messageTimer = dur || 2; },

    /* ---------- 玩家点击符文 ---------- */
    addRune(runeId) {
      if (this.phase !== 'plan') return;
      const rune = D.RUNES[runeId];
      if (this.sequence.length >= 6) { this.setMessage('序列已满（最多 6 个）', 1.2); A.wrong(); return; }
      const used = this.sequence.reduce((s, r) => s + D.RUNES[r].cost, 0);
      if (used + rune.cost > this.player.maxMp) { this.setMessage('灵力不足', 1.2); A.wrong(); return; }
      this.sequence.push(runeId);
      A.click();
    },
    popRune() { if (this.phase === 'plan' && this.sequence.length) { this.sequence.pop(); A.click(); } },
    clearSeq() { if (this.phase === 'plan') { this.sequence = []; A.click(); } },

    /* ---------- 执行序列（核心） ---------- */
    execute() {
      if (this.phase !== 'plan' || this.sequence.length === 0) return;
      const cost = this.sequence.reduce((s, r) => s + D.RUNES[r].cost, 0);
      if (cost > this.player.mp) { this.setMessage('灵力不足，无法施放', 1.4); A.wrong(); return; }
      this.player.mp -= cost;
      this.phase = 'execute';
      this.execIndex = 0;
      this.execTimer = 0;
      this.enemyReactionDone = false;
      this.setMessage('施法：' + this.sequence.map(r => D.RUNES[r].name).join('→'), 1.6);
    },

    /* 执行一条符文 */
    runRune(runeId) {
      const rune = D.RUNES[runeId];
      const nextIntent = this.enemy.source[this.enemyTurn % this.enemy.source.length];
      let power = rune.power;
      let msg = rune.name;

      // 心流共鸣：攻击类符文若敌方下一步是"蓄力/防御"前的窗口，触发克制
      if ((runeId === 'slash' || runeId === 'burst' || runeId === 'pierce') && nextIntent === 'charge') {
        power = Math.floor(power * 1.6); this.resonance++; msg += '·破蓄!';
      }
      // 御 vs 攻击：完美格挡
      if (runeId === 'guard' && (nextIntent === 'atk' || nextIntent === 'drain')) {
        this.player.shield = 0.6; msg += '·预判!'; this.resonance++;
      }

      if (runeId === 'heal') {
        const h = 20; this.player.hp = Math.min(this.player.maxHp, this.player.hp + h);
        P.floatText(260, 300, '+' + h, '#9cff6c'); A.correct();
      } else if (runeId === 'guard') {
        this.player.shield = Math.max(this.player.shield, 0.6);
        P.floatText(260, 300, '御', '#6cffb0'); A.blip(300, .1, 'triangle', .06);
      } else if (runeId === 'echo') {
        const last = this.lastRunePower || 8;
        this.dealDamage(last * 2, rune.color, '回响');
      } else if (runeId === 'freeze') {
        this.enemy.frozen = true;
        this.dealDamage(power, rune.color, '封');
        P.floatText(680, 260, '冻结!', '#6cf0ff');
      } else if (runeId === 'drain') {
        this.dealDamage(power, rune.color, '噬');
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + power);
        P.floatText(260, 300, '+' + power, '#ff6cc0');
      } else {
        this.dealDamage(power, rune.color, msg);
      }
      this.lastRunePower = rune.power;
      if (msg !== rune.name) this.setMessage(msg, 1);
    },

    dealDamage(power, color, tag) {
      let dmg = Math.max(1, power - (this.enemy.skin === 'shield' && !this.enemy.frozen ? 3 : 0));
      /* 敌方 guard 意图必须真正生效：下一次受到攻击时减半伤害，并消耗防御姿态。 */
      if (this.enemy.guard) {
        dmg = Math.max(1, Math.floor(dmg * 0.5));
        this.enemy.guard = false;
        this.setMessage('敌方防御吸收了部分伤害', 1);
      }
      this.enemy.hp -= dmg;
      this.enemy.hurt = 0.25;
      P.burst(680, 280, 14, { color, shape: 'spark' });
      P.floatText(680 + U.rand(-20, 20), 250, '-' + dmg, '#fff');
      G.addShake(4);
      A.hit();
      if (this.enemy.hp <= 0) this.enemyDefeated();
    },

    enemyDefeated() {
      P.burst(680, 280, 40, { color: this.enemy.color, shape: 'circle' });
      P.floatText(680, 240, '击杀!', '#ffcf5c');
      A.crit(); G.addShake(10);
      this.phase = 'execute';
      this.enemyDead = true;
    },

    /* ---------- 敌方行动 ---------- */
    enemyAct() {
      if (this.enemyDead) return;
      const intent = this.enemy.source[this.enemyTurn % this.enemy.source.length];
      if (this.enemy.frozen) {
        this.enemy.frozen = false;
        this.enemyTurn++;          // 冻结跳过当前程序指令，不能卡在同一条攻击上
        this.enemy.charging = false;
        this.setMessage('敌方被冻结，当前指令已跳过', 1.2);
        return;
      }
      this.enemyTurn++;
      const baseDmg = { atk: 12, charge: 0, guard: 0, drain: 10 }[intent] || 10;
      if (intent === 'charge') { this.enemy.charging = true; this.setMessage('敌方蓄力中…下一次攻击将更痛', 1.4); return; }
      if (intent === 'guard') { this.enemy.guard = true; this.setMessage('敌方进入防御姿态', 1.2); return; }
      let dmg = baseDmg;
      if (this.enemy.charging) { dmg = Math.floor(baseDmg * 1.8); this.enemy.charging = false; }
      if (this.player.shield > 0) dmg = Math.floor(dmg * (1 - this.player.shield));
      this.player.hp -= dmg;
      this.player.shield = 0;
      this.player.hurt = 0.25;
      P.burst(260, 300, 10, { color: '#ff7c6c', shape: 'spark' });
      P.floatText(260 + U.rand(-20, 20), 260, '-' + dmg, '#ff7c6c');
      G.addShake(6); A.hit();
      if (intent === 'drain') { this.enemy.hp = Math.min(this.enemy.maxHp, this.enemy.hp + Math.floor(dmg / 2)); }
      if (this.player.hp <= 0) { this.player.hp = 0; this.phase = 'lose'; this.setMessage('道心破碎…你倒下了', 3); }
    },

    endTurn() {
      if (this.enemyDead) {
        this.enemyIndex++;
        if (this.enemyIndex >= this.waveEnemies.length) { this.win(); return; }
        this.spawnEnemy(); this.enemyDead = false;
        this.player.mp = Math.min(this.player.maxMp, this.player.mp + 4);
        this.sequence = [];
        this.phase = 'plan';
        this.setMessage('下一个妖兽出现！', 1.6);
      } else {
        this.player.mp = Math.min(this.player.maxMp, this.player.mp + 2);
        this.sequence = [];
        this.phase = 'plan';
        this.setMessage('编排下一轮反制', 1.2);
      }
    },

    win() {
      const realm = D.REALMS_WEAVE[this.realmIndex];
      const gain = realm.reward + this.resonance * 10;
      NG.save.addCultivation(gain);
      NG.save.data.best['weave'] = Math.max(NG.save.data.best['weave'] || 0, this.realmIndex + 1);
      const hpRatio = this.player.maxHp ? this.player.hp / this.player.maxHp : 0;
      const stars = hpRatio >= 0.75 ? 3 : hpRatio >= 0.4 ? 2 : 1;
      NG.save.data.best['weaveStars'] = Math.max(NG.save.data.best['weaveStars'] || 0, stars);
      const levelStarKey = 'weaveLevel' + this.realmIndex + 'Stars';
      NG.save.data.best[levelStarKey] = Math.max(NG.save.data.best[levelStarKey] || 0, stars);
      NG.save.save();
      // 解锁下一秘境
      if (this.realmIndex + 1 < D.REALMS_WEAVE.length) NG.save.unlock('weave_' + (this.realmIndex + 1));
      this.phase = 'win'; this.rewardGain = gain;
      A.levelup(); P.burst(480, 300, 60, { color: '#ffcf5c', shape: 'circle' });
    },

    checkUnlocks() {
      // 根据等级解锁主菜单秘境
      D.REALMS.forEach(r => { if (NG.save.data.level >= r.unlockLv) NG.save.unlock(r.id); });
    },

    /* ---------- 更新 ---------- */
    update(dt) {
      if (this.chapterIntroTimer > 0) {
        this.chapterIntroTimer -= dt;
        if (NG.input.mouse.clicked || NG.input.pressed['Enter'] || NG.input.pressed[' ']) this.chapterIntroTimer = 0;
        return;
      }
      if (this.messageTimer > 0) this.messageTimer -= dt;
      if (this.player.hurt > 0) this.player.hurt -= dt;
      if (this.enemy && this.enemy.hurt > 0) this.enemy.hurt -= dt;

      // 首次引导计时
      if (this.tutorialMsgs && this.tutorialMsgs.length) {
        this.tutorialTimer -= dt;
        if (this.tutorialTimer <= 0) {
          this.tutorialIdx++;
          if (this.tutorialIdx >= this.tutorialMsgs.length) this.tutorialMsgs = null;
          else this.tutorialTimer = 5;
        }
      }

      if (this.phase === 'execute') {
        this.execTimer -= dt;
        if (this.execTimer <= 0) {
          if (this.execIndex < this.sequence.length && !this.enemyDead) {
            this.runRune(this.sequence[this.execIndex]);
            this.execIndex++;
            this.execTimer = 0.55;
          } else if (!this.enemyReactionDone) {
            this.enemyReactionDone = true;
            this.execTimer = 0.3;
            this.enemyAct();
          } else if (!this.turnEnded) {
            this.turnEnded = true;
            this.execTimer = 0.7;
          } else {
            this.turnEnded = false;
            if (this.phase === 'execute') this.endTurn();
          }
        }
      }

      // 点击检测
      if (this.phase === 'plan') {
        const m = NG.input.mouse;
        if (NG.input.pressed['1']) this.addRune('slash');
        if (NG.input.pressed['2']) this.addRune('guard');
        if (NG.input.pressed['3']) this.addRune('burst');
        if (NG.input.pressed['4']) this.addRune('heal');
        if (NG.input.pressed['5']) this.addRune('pierce');
        if (NG.input.pressed['6']) this.addRune('echo');
        if (NG.input.pressed['7']) this.addRune('freeze');
        if (NG.input.pressed['8']) this.addRune('drain');
        if (NG.input.pressed['Enter']) this.execute();
        if (NG.input.pressed['Backspace']) this.popRune();
        if (NG.input.pressed[' ']) this.clearSeq();
      }
      if (this.phase === 'win' || this.phase === 'lose') {
        if (NG.input.pressed['Enter'] || NG.input.pressed[' ']) {
          if (this.phase === 'win') NG.scenes.go('menu');
          else { this.enter({ realmIndex: this.realmIndex }); }
        }
      }
      if (NG.input.pressed['Escape']) { A.click(); NG.scenes.go('menu'); }
    },

    /* ---------- 渲染 ---------- */
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);

      // 战场：窄屏采用上下分层，避免源码、角色和符文栏互相遮挡。
      const compact = w < 720;
      const groundY = compact ? h * 0.40 : h * 0.50;
      ctx.save();
      if (compact) {
        const sourceH = 34 + this.enemy.source.length * 16;
        this.drawSourcePanel(ctx, 14, 56, w - 28, sourceH);
        this.drawIntent(ctx, w / 2, 56 + sourceH + 8);
      } else {
        this.drawSourcePanel(ctx, w - 320, 70, 300, 150);
        this.drawIntent(ctx, w - 170, 240);
      }

      // 角色
      const px = w * (compact ? 0.25 : 0.28), py = groundY;
      const actorScale = compact ? 0.82 : 1.3;
      const playerBarW = compact ? Math.min(122, w * 0.34) : 140;
      S.drawPlayer(ctx, px, py, actorScale, '#7c9cff', G.time, this.player.hurt > 0);
      S.drawHpBar(ctx, px - playerBarW / 2, py + (compact ? 42 : 48), playerBarW, 12, this.player.hp / this.player.maxHp, '#7c9cff', `${Math.ceil(this.player.hp)}/${this.player.maxHp}`);
      S.drawHpBar(ctx, px - playerBarW / 2, py + (compact ? 57 : 65), playerBarW, 7, this.player.mp / this.player.maxMp, '#ffcf5c', '');

      if (this.enemy) {
        const ex = w * (compact ? 0.75 : 0.72);
        const enemyBarW = compact ? Math.min(150, w * 0.4) : 180;
        S.drawEnemy(ctx, ex, py - (compact ? 12 : 20), actorScale, this.enemy, G.time, this.enemy.hurt > 0);
        S.drawHpBar(ctx, ex - enemyBarW / 2, py + (compact ? 48 : 60), enemyBarW, 14, this.enemy.hp / this.enemy.maxHp, this.enemy.color, `${Math.ceil(this.enemy.hp)}/${this.enemy.maxHp}`);
        ctx.fillStyle = '#c7c7ff'; ctx.font = compact ? '11px system-ui' : '600 15px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(this.enemy.name, ex, py + (compact ? 73 : 80));
      }
      ctx.restore();

      // 符文栏 + 序列
      this.drawRunePalette(ctx, w, h);
      this.drawSequence(ctx, w, h);

      // 提示消息
      if (this.messageTimer > 0) {
        ctx.save(); ctx.globalAlpha = U.clamp(this.messageTimer, 0, 1);
        ctx.fillStyle = '#c7c7ff'; ctx.font = '600 17px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(this.message, w / 2, h - 150);
        ctx.restore();
      }

      // 连击/共鸣
      if (this.resonance > 0) {
        ctx.fillStyle = '#ffcf5c'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(`心流共鸣 ×${this.resonance}`, 18, 68);
      }

      // 首次引导气泡
      if (this.chapterIntroTimer > 0 && this.chapterIntro) {
        ctx.save(); ctx.fillStyle = 'rgba(5,6,24,0.86)'; ctx.fillRect(0, 48, w, h - 48);
        const boxW = Math.min(w - 36, 560), boxX = (w - boxW) / 2, boxY = h * 0.32;
        ctx.fillStyle = 'rgba(20,18,52,0.96)'; ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(boxX, boxY, boxW, 220, 16); else ctx.rect(boxX, boxY, boxW, 220);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 23px system-ui';
        ctx.fillText('第 ' + (D.REALMS_WEAVE[this.realmIndex].chapter || 1) + ' 章 · ' + D.REALMS_WEAVE[this.realmIndex].name, w / 2, boxY + 42);
        ctx.fillStyle = '#e3e6ff'; ctx.font = '14px system-ui';
        (this.chapterIntro || []).forEach((line, i) => ctx.fillText(line, w / 2, boxY + 88 + i * 32));
        ctx.fillStyle = '#9da8d0'; ctx.font = '12px system-ui'; ctx.fillText('点击或按 Enter 开始挑战', w / 2, boxY + 194);
        ctx.restore();
      }

      if (this.tutorialMsgs && this.tutorialMsgs[this.tutorialIdx]) {
        ctx.save();
        ctx.globalAlpha = 0.95;
        const tip = '👉 ' + this.tutorialMsgs[this.tutorialIdx];
        ctx.font = '600 15px system-ui';
        const tw = ctx.measureText(tip).width + 36;
        ctx.fillStyle = 'rgba(124,108,255,0.9)';
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(w / 2 - tw / 2, 66, tw, 38, 20); else ctx.rect(w / 2 - tw / 2, 66, tw, 38);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tip, w / 2, 85);
        ctx.restore();
      }

      // 胜负面板
      if (this.phase === 'win') this.drawPanel(ctx, w, h, '秘境通关', `获得修为 +${this.rewardGain}`, '#ffcf5c');
      if (this.phase === 'lose') this.drawPanel(ctx, w, h, '道心破碎', '按 Enter 重新挑战', '#ff7c6c');
    },

    drawSourcePanel(ctx, x, y, w, h) {
      if (!this.enemy) return;
      ctx.save();
      ctx.fillStyle = 'rgba(10,10,31,0.85)';
      ctx.strokeStyle = U.rgba(this.enemy.color, 0.6); ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, 8); else ctx.rect(x, y, w, h);
      ctx.fill(); ctx.stroke();
      const compact = w < 720, rowH = compact ? 16 : 22;
      ctx.fillStyle = '#8b8bb0'; ctx.font = compact ? '9px ui-monospace, monospace' : '11px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('// 敌方源码 · 当前执行行高亮', x + 12, y + 18);
      ctx.fillStyle = '#c7c7ff'; ctx.font = compact ? '10px ui-monospace, monospace' : '12px ui-monospace, monospace';
      this.enemy.source.forEach((s, i) => {
        const ptr = i === (this.enemyTurn % this.enemy.source.length);
        ctx.fillStyle = ptr ? '#ffcf5c' : '#8b8bb0';
        ctx.fillText(`${ptr ? '▶' : ' '} ${s === 'atk' ? 'attack();' : s === 'charge' ? 'charge();' : s === 'guard' ? 'guard();' : 'drain();'}`, x + 14, y + 38 + i * rowH);
      });
      ctx.restore();
    },

    drawIntent(ctx, x, y) {
      if (!this.enemy) return;
      const intent = this.enemy.source[this.enemyTurn % this.enemy.source.length];
      const lab = D.ACTION_LABEL[intent] || { icon: '?', color: '#fff', label: '' };
      ctx.save();
      ctx.fillStyle = 'rgba(10,10,31,0.8)';
      ctx.strokeStyle = lab.color; ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - 60, y, 120, 40, 8); else ctx.rect(x - 60, y, 120, 40);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = lab.color; ctx.font = '600 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${lab.icon} 下一步：${lab.label}`, x, y + 20);
      ctx.restore();
    },

    drawRunePalette(ctx, w, h) {
      const keys = Object.keys(D.RUNES);
      const compact = w < 720;
      const r = compact ? Math.min(19, Math.max(15, (w / 4 - 18) / 2)) : 26;
      const gap = compact ? 4 : 12;
      const cols = compact ? 4 : keys.length;
      const startX = compact ? w / 8 : (w - (keys.length * (r * 2 + gap) - gap)) / 2 + r;
      keys.forEach((id, i) => {
        const rune = D.RUNES[id];
        const col = compact ? i % cols : i;
        const row = compact ? Math.floor(i / cols) : 0;
        const x = compact ? startX + col * (w / 4) : startX + i * (r * 2 + gap);
        const y = compact ? h - 126 + row * 56 : h - 60;
        const hover = U.dist(NG.input.mouse.x, NG.input.mouse.y, x, y) < r + 5;
        S.drawRune(ctx, x, y, r, rune, G.time, hover);
        ctx.fillStyle = '#9da9c8'; ctx.font = compact ? '9px system-ui' : '11px system-ui'; ctx.textAlign = 'center';
        ctx.fillText((i + 1) + ' ' + rune.name, x, y + r + (compact ? 11 : 14));
        if (hover && NG.input.mouse.clicked && this.phase === 'plan') this.addRune(id);
      });
    },

    drawSequence(ctx, w, h) {
      const compact = w < 720;
      const y = compact ? h - 210 : h - 130;
      ctx.fillStyle = '#9da9c8'; ctx.font = compact ? '10px system-ui' : '12px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(compact ? '反制序列 · Enter 执行 / Backspace 撤销 / 空格清空' : '你的反制序列（Enter 执行 / Backspace 撤销 / 空格 清空）', 12, y - 8);
      const startX = compact ? 12 : 30, step = compact ? 34 : 56, r = compact ? 14 : 20;
      for (let i = 0; i < 6; i++) {
        const x = startX + i * step;
        ctx.strokeStyle = 'rgba(124,108,255,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x + r, y + 17, r, 0, Math.PI * 2); ctx.stroke();
        if (this.sequence[i]) {
          const rune = D.RUNES[this.sequence[i]];
          S.drawRune(ctx, x + r, y + 17, r * 0.82, rune, G.time, false);
        }
      }
      const btn = compact
        ? { x: w - 98, y: y + 2, w: 88, h: 30, label: '执行 ▶', color: '#7c9cff' }
        : { x: w - 150, y: y + 4, w: 130, h: 34, label: '执行 ▶', color: '#7c9cff' };
      const hover = NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, btn);
      S.drawButton(ctx, Object.assign({}, btn, { hover, disabled: this.phase !== 'plan' }), G.time);
      if (hover && NG.input.mouse.clicked && this.phase === 'plan') this.execute();
    },

    drawPanel(ctx, w, h, title, sub, color) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,10,31,0.92)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = color; ctx.font = 'bold 40px system-ui';
      ctx.fillText(title, w / 2, h / 2 - 20);
      ctx.fillStyle = '#c7c7ff'; ctx.font = '18px system-ui';
      ctx.fillText(sub, w / 2, h / 2 + 30);
      ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui';
      ctx.fillText('按 Enter 继续', w / 2, h / 2 + 80);
      ctx.restore();
    }
  };

  NG.scenes.register('weave', Weave);
  NG.Weave = Weave;
})(window);
