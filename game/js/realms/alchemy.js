/* 代码炼金 —— 选择两个道纹合成更高阶道纹（合成表驱动） */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;
  const P = NG.particles;
  const ALCHEMY_KEY = 'nocturne_alchemy_v1';

  const Alchemy = {
    inventory: {}, selected: [], steps: 0, discovered: [], done: false, log: [], lastCraft: null,
    enter() {
      this.inventory = {}; this.selected = []; this.steps = 0; this.done = false; this.log = []; this.lastCraft = null;
      try {
        const saved = JSON.parse(global.localStorage.getItem(ALCHEMY_KEY) || '{"v":1,"discovered":[]}');
        this.discovered = Array.isArray(saved.discovered) ? Array.from(new Set(saved.discovered)) : [];
      } catch (_) { this.discovered = []; }
      D.ALCHEMY.base.forEach(b => this.inventory[b] = (this.inventory[b] || 0) + 2);
      // 只带入最近发现的八枚道纹，避免小屏工作台出现过长物品列表；完整图鉴保存在本地。
      this.discovered.slice(-(G.w < 520 ? 4 : 8)).forEach(name => { this.inventory[name] = Math.max(1, this.inventory[name] || 0); });
    },
    saveProgress() {
      try { global.localStorage.setItem(ALCHEMY_KEY, JSON.stringify({ v: 1, discovered: this.discovered })); } catch (_) {}
    },
    items() { return Object.keys(this.inventory).filter(k => this.inventory[k] > 0); },
    itemRect(i, n) {
      const gap = G.w < 520 ? 8 : 14;
      const cols = Math.max(1, Math.min(5, Math.floor((G.w - 36 + gap) / (120 + gap))));
      const bw = Math.min(120, (G.w - 36 - (cols - 1) * gap) / cols);
      const bh = G.h < 560 ? 56 : 64;
      const totalW = cols * bw + (cols - 1) * gap;
      const startX = (G.w - totalW) / 2;
      const startY = G.h < 560 ? 138 : 160;
      const col = i % cols, row = Math.floor(i / cols);
      return { x: startX + col * (bw + gap), y: startY + row * (bh + gap), w: bw, h: bh };
    },
    update(dt) {
      if (this.done) { if (NG.input.pressed['Enter']) NG.scenes.go('menu'); return; }
      if (NG.input.mouse.clicked) {
        const m = NG.input.mouse; const items = this.items();
        for (let i = 0; i < items.length; i++) {
          if (NG.hitRect(m.x, m.y, this.itemRect(i, items.length))) {
            const name = items[i];
            const selectedCount = this.selected.filter(x => x === name).length;
            if (selectedCount >= (this.inventory[name] || 0)) {
              const selectedAt = this.selected.indexOf(name);
              if (selectedAt >= 0) this.selected.splice(selectedAt, 1);
            } else {
              this.selected.push(name);
              if (this.selected.length > 2) this.selected.shift();
            }
            A.click();
            break;
          }
        }
      }
      if (NG.input.pressed['Enter'] && this.selected.length === 2) this.craft();
      if (NG.input.pressed['Escape']) NG.scenes.go('menu');
    },
    craft() {
      const a = this.selected[0], b = this.selected[1];
      const recipe = D.ALCHEMY.recipes.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
      if (!recipe) { this.log.push({ t: `「${a}」+「${b}」无反应`, ok: false }); A.wrong(); return; }
      if (this.inventory[a] <= 0 || this.inventory[b] <= 0) return;
      if (a === b) { if (this.inventory[a] < 2) { A.wrong(); return; } this.inventory[a] -= 2; }
      else { this.inventory[a]--; this.inventory[b]--; }
      this.inventory[recipe.out] = (this.inventory[recipe.out] || 0) + 1;
      this.steps++;
      this.lastCraft = recipe;
      if (!this.discovered.includes(recipe.out)) { this.discovered.push(recipe.out); this.log.push({ t: `✦ 首次合成「${recipe.out}」！`, ok: true }); }
      else this.log.push({ t: `合成「${recipe.out}」`, ok: true });
      this.saveProgress();
      this.selected = [];
      A.correct(); P.burst(G.w / 2, G.h * 0.5, 12, { color: '#9cff6c', shape: 'circle' });
      if (this.discovered.length >= D.ALCHEMY.recipes.length || this.steps >= D.ALCHEMY.maxSteps) this.finish();
    },
    finish() {
      if (this.done) return;
      this.done = true;
      const gain = 30 + this.discovered.length * 15;
      NG.save.addCultivation(gain);
      NG.save.data.best['alchemy'] = Math.max(NG.save.data.best['alchemy'] || 0, this.discovered.length);
      const stars = this.discovered.length >= 30 ? 3 : this.discovered.length >= 20 ? 2 : this.discovered.length >= 10 ? 1 : 0;
      NG.save.data.best['alchemyStars'] = Math.max(NG.save.data.best['alchemyStars'] || 0, stars);
      this.saveProgress();
      NG.save.save();
      this.gain = gain; A.levelup();
    },
    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);
      NG.ui.drawTopBar(ctx, w);
      ctx.save(); ctx.textAlign = 'center';
      ctx.fillStyle = '#9cff6c'; ctx.font = 'bold 28px system-ui';
      ctx.fillText('⚗ 代码炼金', w / 2, 100);
      ctx.fillStyle = '#8b8bb0'; ctx.font = '13px system-ui';
      ctx.fillText(`选两个道纹 · Enter 合成 · 步数 ${this.steps}/${D.ALCHEMY.maxSteps} · 图鉴 ${this.discovered.length}/${D.ALCHEMY.recipes.length}`, w / 2, 125);

      if (this.done) {
        ctx.fillStyle = '#fff'; ctx.font = '20px system-ui';
        ctx.fillText(`炼成！获得修为 +${this.gain}`, w / 2, h / 2);
        ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui'; ctx.fillText('按 Enter 返回', w / 2, h / 2 + 40);
        ctx.restore(); return;
      }

      const items = this.items();
      items.forEach((name, i) => {
        const b = this.itemRect(i, items.length);
        const selectedCount = this.selected.filter(x => x === name).length;
        const sel = selectedCount > 0;
        ctx.fillStyle = sel ? U.rgba('#9cff6c', 0.3) : 'rgba(10,10,31,0.85)';
        ctx.strokeStyle = sel ? '#9cff6c' : 'rgba(124,108,255,0.5)';
        ctx.lineWidth = sel ? 2.5 : 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, 8); else ctx.rect(b.x, b.y, b.w, b.h);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '600 16px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(name, b.x + b.w / 2, b.y + b.h / 2 - 4);
        ctx.fillStyle = '#ffcf5c'; ctx.font = '12px system-ui';
        ctx.fillText('×' + this.inventory[name] + (selectedCount ? ' · 已选' + selectedCount : ''), b.x + b.w / 2, b.y + b.h / 2 + 16);
      });

      if (this.selected.length === 2) {
        const a = this.selected[0], b2 = this.selected[1];
        const r = D.ALCHEMY.recipes.find(x => (x.a === a && x.b === b2) || (x.a === b2 && x.b === a));
        ctx.fillStyle = r ? '#6cffb0' : '#ff7c6c'; ctx.font = '14px system-ui';
        ctx.fillText(r ? `「${a}」+「${b2}」→ 「${r.out}」（Enter 合成）` : `「${a}」+「${b2}」暂无配方 · 试试其他道纹`, w / 2, h - 112);
      }

      // 显形台：显示最近产物的稀有度、用途和三行示例。
      if (this.lastCraft && h >= 620) {
        const info = this.lastCraft, panelW = Math.min(w - 36, 560), panelX = (w - panelW) / 2, panelY = h - 220;
        ctx.fillStyle = 'rgba(10,12,34,0.94)'; ctx.strokeStyle = 'rgba(155,123,255,0.48)'; ctx.lineWidth = 1;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(panelX, panelY, panelW, 94, 12); else ctx.rect(panelX, panelY, panelW, 94);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillStyle = '#ffc857'; ctx.font = 'bold 12px system-ui';
        ctx.fillText(info.icon + ' ' + info.out + ' · ' + info.rarity, panelX + 12, panelY + 18);
        ctx.fillStyle = '#cbd3ef'; ctx.font = '10px system-ui'; ctx.fillText(info.desc, panelX + 12, panelY + 36);
        ctx.fillStyle = '#6ef3d6'; ctx.font = '10px ui-monospace,monospace';
        info.code.forEach((line, i) => ctx.fillText(line, panelX + 12, panelY + 54 + i * 12));
      }

      const hiddenCount = D.ALCHEMY.recipes.length - this.discovered.length;
      ctx.textAlign = 'center'; ctx.fillStyle = '#8f9abd'; ctx.font = '10px system-ui';
      ctx.fillText('未发现道纹 ' + hiddenCount + ' · 线索：从变量、循环、条件与函数开始组合', w / 2, h - 88);

      this.log.slice(-3).forEach((l, i) => {
        ctx.fillStyle = l.ok ? '#9cff6c' : '#ff7c6c'; ctx.font = '13px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(l.t, 20, h - 60 + i * 18);
      });
      ctx.restore();
    }
  };
  NG.scenes.register('alchemy', Alchemy);
})(window);
