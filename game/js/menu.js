/* =============================================================
 * 场景 menu.js —— 主菜单 · 秘境选择
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game, D = NG.data, A = NG.audio;

  let cards = [], toastT = 0, toastMsg = '', toastColor = '#7c9cff';
  let levelupListenerBound = false;
  const onLevelUp = lv => { toastMsg = `突破！升至 Lv.${lv}`; toastColor = '#ffcf5c'; toastT = 2.5; A.levelup(); };

  const Menu = {
    enter() {
      NG.save.load();
      this.buildCards();
      /* 菜单每次返回都会 enter；等级监听只注册一次，避免反复进出菜单后重复播提示/音效。 */
      if (!levelupListenerBound) {
        NG.bus.on('levelup', onLevelUp);
        levelupListenerBound = true;
      }
      this.bgInit = true;
    },
    buildCards() {
      cards = D.REALMS.map((r, i) => ({ ...r, idx: i }));
    },
    showToast(m, c) { toastMsg = m; toastColor = c; toastT = 2; },

    update(dt) {
      if (toastT > 0) toastT -= dt;
      const m = NG.input.mouse;
      const w = G.w;

      // 虫母隐藏入口：点击标题区 7 次唤出（手机端无 Ctrl+Shift+B 时的暗号）
      if (m.clicked && NG.brood) {
        const titleHit = m.y > 60 && m.y < 135 && m.x > w / 2 - 220 && m.x < w / 2 + 220;
        if (titleHit) NG.brood.onTitleTap();
      }

      // 秘境选择面板打开时，只处理它
      if (this.realmSelect) {
        if (NG.input.pressed['Escape']) { this.realmSelect = false; A.click(); return; }
        const maxUnlocked = Math.min(NG.save.data.best['weave'] || 0, D.REALMS_WEAVE.length - 1);
        D.REALMS_WEAVE.forEach((r, i) => {
          const b = this.realmRect(i);
          if (NG.hitRect(m.x, m.y, b) && m.clicked) {
            if (i > maxUnlocked) { this.showToast('尚未解锁该秘境', '#ff7c6c'); A.wrong(); return; }
            A.click(); this.realmSelect = false;
            NG.scenes.go('weave', { realmIndex: i });
          }
        });
        return;
      }

      // 顶部按钮：设置 / 成就
      const btnSet = { x: w - 200, y: 56, w: 88, h: 30 };
      const btnAch = { x: w - 104, y: 56, w: 88, h: 30 };
      if (m.clicked && NG.hitRect(m.x, m.y, btnSet)) { NG.panels.open('settings'); A.click(); return; }
      if (m.clicked && NG.hitRect(m.x, m.y, btnAch)) { NG.panels.open('achievements'); A.click(); return; }

      cards.forEach((c, i) => {
        const b = this.cardRect(i);
        const hover = NG.hitRect(m.x, m.y, b);
        c._hover = hover;
        if (hover && m.clicked) {
          const unlocked = NG.save.data.unlocked.includes(c.id);
          if (!unlocked) { this.showToast(`需 Lv.${c.unlockLv} 解锁此秘境`, '#ff7c6c'); A.wrong(); return; }
          A.click();
          if (c.id === 'weave') {
            // 打开秘境选择，可重玩任意已解锁秘境
            this.realmSelect = true;
          }
          else NG.scenes.go(c.id, {});
        }
      });
    },

    realmRect(i) {
      const w = G.w, mobile = w < 560;
      const cols = mobile ? 1 : (w < 900 ? 2 : 4);
      const gapX = mobile ? 8 : 14, gapY = mobile ? 7 : 14;
      const margin = mobile ? 22 : 28;
      const cw = Math.min(190, (w - margin * 2 - gapX * (cols - 1)) / cols);
      const ch = mobile ? 54 : 72;
      const rows = Math.ceil(D.REALMS_WEAVE.length / cols);
      const totalH = rows * ch + (rows - 1) * gapY;
      const startX = (w - (cols * cw + (cols - 1) * gapX)) / 2;
      const startY = Math.max(116, (G.h - totalH) / 2 + 24);
      const col = i % cols, row = Math.floor(i / cols);
      return { x: startX + col * (cw + gapX), y: startY + row * (ch + gapY), w: cw, h: ch };
    },

    cardRect(i) {
      const mobile = G.w < 560;
      const cols = mobile ? 1 : (G.w < 920 ? 2 : 3);
      const gapX = mobile ? 10 : 20, gapY = mobile ? 8 : 18;
      const margin = mobile ? 18 : 28;
      const cw = Math.min(280, (G.w - margin * 2 - gapX * (cols - 1)) / cols);
      const rows = Math.ceil(cards.length / cols);
      const availableH = Math.max(rows * 72, G.h - 205 - gapY * (rows - 1));
      const ch = Math.min(mobile ? 88 : 150, availableH / rows);
      const totalH = rows * ch + (rows - 1) * gapY;
      const startX = (G.w - (cols * cw + (cols - 1) * gapX)) / 2;
      const startY = Math.max(136, (G.h + 40 - totalH) / 2);
      const col = i % cols, row = Math.floor(i / cols);
      return { x: startX + col * (cw + gapX), y: startY + row * (ch + gapY), w: cw, h: ch };
    },

    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);

      // 标题
      ctx.save();
      ctx.textAlign = 'center';
      const tg = ctx.createLinearGradient(w / 2 - 200, 0, w / 2 + 200, 0);
      tg.addColorStop(0, '#7c9cff'); tg.addColorStop(1, '#c58cff');
      ctx.fillStyle = tg;
      ctx.font = 'bold 46px system-ui';
      ctx.fillText('夜神 · 符阵', w / 2, 92);
      ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui';
      ctx.fillText('NOCTURNE RUNE · 代码即肉身 · 读敌源码，编排反制', w / 2, 120);
      ctx.restore();

      NG.ui.drawTopBar(ctx, w);

      cards.forEach((c, i) => {
        const b = this.cardRect(i);
        const unlocked = NG.save.data.unlocked.includes(c.id);
        ctx.save();
        ctx.globalAlpha = unlocked ? 1 : 0.45;
        const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        g.addColorStop(0, U.rgba(c.color, c._hover ? 0.28 : 0.14));
        g.addColorStop(1, U.rgba(c.color, 0.03));
        ctx.fillStyle = g;
        ctx.strokeStyle = U.rgba(c.color, c._hover ? 0.9 : 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, 14); else ctx.rect(b.x, b.y, b.w, b.h);
        ctx.fill(); ctx.stroke();

        // 图标
        const compact = b.h < 110;
        ctx.fillStyle = c.color; ctx.font = compact ? '25px system-ui' : '34px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(c.icon, b.x + 16, b.y + (compact ? 33 : 48));
        // 名称
        ctx.fillStyle = '#fff'; ctx.font = compact ? 'bold 16px system-ui' : 'bold 20px system-ui';
        ctx.fillText(c.name, b.x + (compact ? 52 : 64), b.y + (compact ? 31 : 44));
        // 副标题
        ctx.fillStyle = '#a9a9c9'; ctx.font = compact ? '10px system-ui' : '12px system-ui';
        this.wrapText(ctx, c.sub, b.x + 18, b.y + (compact ? 51 : 78), b.w - 36, compact ? 13 : 18);
        // 解锁提示
        if (!unlocked) {
          ctx.fillStyle = '#ffcf5c'; ctx.font = '13px system-ui';
          ctx.fillText(`🔒 Lv.${c.unlockLv} 解锁`, b.x + 18, b.y + b.h - 10);
        } else {
          ctx.fillStyle = U.rgba(c.color, 0.9); ctx.font = '12px system-ui';
          ctx.fillText('可挑战 ▶', b.x + 18, b.y + b.h - 10);
        }
        ctx.restore();
      });

      // 顶部按钮：设置 / 成就
      const btnSet = { x: w - 200, y: 56, w: 88, h: 30, label: '⚙ 设置', color: '#7c9cff' };
      const btnAch = { x: w - 104, y: 56, w: 88, h: 30, label: `🏆 成就`, color: '#ffcf5c' };
      S.drawButton(ctx, Object.assign({}, btnSet, { hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, btnSet) }), G.time);
      S.drawButton(ctx, Object.assign({}, btnAch, { hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, btnAch) }), G.time);

      // 底部提示
      ctx.fillStyle = '#6a6a8a'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`点击秘境卡片进入 · 修为与等级永久保存于本机 · 已解锁成就 ${NG.achievements.unlockedCount()}/${NG.achievements.list.length}`, w / 2, h - 20);

      // 数据打通状态
      if (NG.bridge) {
        const gLv = NG.bridge.globalLevel();
        const gBadge = NG.bridge.globalBadgeCount();
        const linked = NG.bridge.masterSource || NG.bridge.readShared() && NG.bridge.readShared().fromGame;
        ctx.font = '12px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = NG.bridge.masterSource ? '#6cffb0' : '#8b8bb0';
        const label = NG.bridge.masterSource
          ? `🔗 已与主站打通（${NG.bridge.masterSource}）· 全局 Lv.${gLv} · 徽章 ${gBadge}`
          : `🔗 与主站共享进度已启用 · 全局 Lv.${gLv} · 徽章 ${gBadge}`;
        ctx.fillText(label, w / 2, h - 40);
      }

      // 秘境选择面板
      if (this.realmSelect) this.drawRealmSelect(ctx, w, h);

      if (toastT > 0) NG.ui.drawToast(ctx, w, h, toastMsg, toastColor, U.clamp(toastT, 0, 1));
    },

    drawRealmSelect(ctx, w, h) {
      ctx.save();
      ctx.fillStyle = 'rgba(5,5,15,0.88)'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c7c7ff'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('⚔ 选择秘境', w / 2, h * 0.22);
      ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui';
      ctx.fillText('点击已解锁秘境进入 · 可重玩任意关卡 · ESC 取消', w / 2, h * 0.22 + 30);

      const maxUnlocked = Math.min(NG.save.data.best['weave'] || 0, D.REALMS_WEAVE.length - 1);
      D.REALMS_WEAVE.forEach((r, i) => {
        const b = this.realmRect(i);
        const locked = i > maxUnlocked;
        const hover = !locked && NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, b);
        ctx.globalAlpha = locked ? 0.4 : 1;
        ctx.fillStyle = hover ? 'rgba(124,156,255,0.3)' : 'rgba(124,156,255,0.1)';
        ctx.strokeStyle = hover ? '#7c9cff' : 'rgba(124,108,255,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, 10); else ctx.rect(b.x, b.y, b.w, b.h);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = locked ? '#8b8bb0' : '#fff'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
        ctx.fillText((locked ? '🔒 ' : '') + r.name, b.x + b.w / 2, b.y + 32);
        ctx.fillStyle = '#8b8bb0'; ctx.font = '12px system-ui';
        ctx.fillText(`敌 ${r.enemies.length} · 奖励 ${r.reward}`, b.x + b.w / 2, b.y + 54);
        ctx.globalAlpha = 1;
      });
      ctx.restore();
    },

    wrapText(ctx, text, x, y, maxW, lh) {
      let line = '', yy = y;
      for (const ch of text) {
        if (ctx.measureText(line + ch).width > maxW) { ctx.fillText(line, x, yy); line = ch; yy += lh; }
        else line += ch;
      }
      if (line) ctx.fillText(line, x, yy);
    }
  };

  NG.scenes.register('menu', Menu);
  NG.Menu = Menu;
})(window);
