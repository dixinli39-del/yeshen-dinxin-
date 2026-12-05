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
      const cols = mobile ? 2 : (w < 900 ? 3 : 4);
      const gapX = mobile ? 8 : 14, gapY = mobile ? 7 : 14;
      const margin = mobile ? 22 : 28;
      const cw = Math.min(190, (w - margin * 2 - gapX * (cols - 1)) / cols);
      const ch = mobile ? 62 : 72;
      const rows = Math.ceil(D.REALMS_WEAVE.length / cols);
      const totalH = rows * ch + (rows - 1) * gapY;
      const startX = (w - (cols * cw + (cols - 1) * gapX)) / 2;
      const startY = Math.max(116, (G.h - totalH) / 2 + 24);
      const col = i % cols, row = Math.floor(i / cols);
      return { x: startX + col * (cw + gapX), y: startY + row * (ch + gapY), w: cw, h: ch };
    },

    cardRect(i) {
      const compact = G.w < 380;
      const cols = compact ? 1 : (G.w < 720 ? 2 : 3);
      const gapX = compact ? 8 : 18, gapY = compact ? 6 : 18;
      const margin = compact ? 18 : 32;
      const cw = compact ? G.w - margin * 2 : Math.min(260, (G.w - margin * 2 - gapX * (cols - 1)) / cols);
      const rows = Math.ceil(cards.length / cols);
      const ch = compact ? 50 : (cols === 2 ? 112 : 148);
      const totalH = rows * ch + (rows - 1) * gapY;
      const startX = (G.w - (cols * cw + (cols - 1) * gapX)) / 2;
      const usableTop = 138, usableBottom = 54;
      const startY = Math.max(usableTop, usableTop + (G.h - usableTop - usableBottom - totalH) / 2);
      const col = i % cols, row = Math.floor(i / cols);
      return { x: startX + col * (cw + gapX), y: startY + row * (ch + gapY), w: cw, h: ch };
    },

    drawIslandPaths(ctx) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < cards.length - 1; i++) {
        const a = this.cardRect(i), b = this.cardRect(i + 1);
        const ax = a.x + a.w / 2, ay = a.y + a.h / 2 + 18;
        const bx = b.x + b.w / 2, by = b.y + b.h / 2 + 18;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.bezierCurveTo(ax + (bx - ax) * 0.34, ay - 24, bx - (bx - ax) * 0.34, by + 24, bx, by);
        ctx.strokeStyle = 'rgba(110,243,214,0.22)';
        ctx.lineWidth = 8;
        ctx.shadowColor = '#6ef3d6'; ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,200,87,0.58)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    },

    drawIsland(ctx, c, i) {
      const b = this.cardRect(i);
      const unlocked = NG.save.data.unlocked.includes(c.id);
      const compact = b.h < 90;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const rx = b.w * 0.47, ry = b.h * 0.37;
      const best = Math.max(0, Number(NG.save.data.best[c.id]) || 0);
      const stars = Math.max(0, Math.min(3, Number(NG.save.data.best[c.id + 'Stars']) || 0));
      const metaLabel = c.id === 'weave' ? ('秘境进度 ' + best) :
        c.id === 'alchemy' ? ('已发现 ' + best + '/30') :
        c.id === 'hexagram' ? (best ? '今日已参悟' : '今日未参悟') : ('最高分 ' + best);
      const hover = !!c._hover;

      ctx.save();
      ctx.globalAlpha = unlocked ? 1 : 0.58;
      // 浮岛岩层：不规则的锥形底座与柔和投影。
      ctx.shadowColor = U.rgba(c.color, hover ? 0.65 : 0.32);
      ctx.shadowBlur = hover ? 28 : 16;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.88, cy + 8);
      ctx.bezierCurveTo(cx - rx * 0.62, cy + ry * 0.42, cx - rx * 0.36, cy + ry * 0.95, cx - rx * 0.12, cy + ry * 1.12);
      ctx.lineTo(cx + rx * 0.12, cy + ry * 1.12);
      ctx.bezierCurveTo(cx + rx * 0.36, cy + ry * 0.95, cx + rx * 0.62, cy + ry * 0.42, cx + rx * 0.88, cy + 8);
      ctx.closePath();
      const rock = ctx.createLinearGradient(0, cy, 0, cy + ry * 1.15);
      rock.addColorStop(0, U.rgba(c.color, 0.48));
      rock.addColorStop(1, 'rgba(9,12,34,0.96)');
      ctx.fillStyle = rock; ctx.fill();
      ctx.shadowBlur = 0;

      // 岛屿顶部平台。
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      const top = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      top.addColorStop(0, U.rgba(c.color, hover ? 0.36 : 0.24));
      top.addColorStop(0.55, 'rgba(24,28,62,0.96)');
      top.addColorStop(1, 'rgba(10,13,34,0.98)');
      ctx.fillStyle = top; ctx.fill();
      ctx.strokeStyle = U.rgba(c.color, hover ? 0.98 : 0.68);
      ctx.lineWidth = hover ? 2.5 : 1.5;
      ctx.stroke();

      // 玉石边缘高光与岛屿封面。
      ctx.beginPath(); ctx.ellipse(cx, cy - 3, rx * 0.88, ry * 0.78, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.strokeStyle = 'rgba(255,255,255,0.26)'; ctx.lineWidth = 1.2; ctx.stroke();
      const inset = compact ? 5 : 9;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(b.x + inset, b.y + inset, b.w - inset * 2, b.h - inset * 2, 12);
      else ctx.rect(b.x + inset, b.y + inset, b.w - inset * 2, b.h - inset * 2);
      ctx.fillStyle = 'rgba(7,10,28,0.42)'; ctx.fill();
      ctx.strokeStyle = U.rgba(c.color, hover ? 0.7 : 0.3); ctx.lineWidth = 1; ctx.stroke();

      const iconX = b.x + (compact ? 20 : 29);
      const titleX = b.x + (compact ? 38 : 54);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = c.color; ctx.font = compact ? '21px system-ui' : '29px system-ui';
      ctx.fillText(c.icon, iconX, cy - (compact ? 7 : 20));
      ctx.fillStyle = '#fff'; ctx.font = compact ? '600 12px system-ui' : '700 16px system-ui';
      ctx.fillText(c.name, titleX, cy - (compact ? 7 : 20));
      ctx.fillStyle = '#c4c9e8'; ctx.font = compact ? '9px system-ui' : '11px system-ui';
      ctx.fillText(metaLabel, b.x + 14, cy + (compact ? 13 : 12));
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffc857'; ctx.font = compact ? '10px system-ui' : '13px system-ui';
      ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars) + '  ' + stars + '/3', b.x + b.w - 14, cy + (compact ? 13 : 12));
      ctx.textAlign = 'left'; ctx.fillStyle = unlocked ? '#6ef3d6' : '#ffc857';
      ctx.font = compact ? '9px system-ui' : '10px system-ui';
      ctx.fillText(unlocked ? (best ? '可继续挑战' : '秘境已开启') : ('🔒 Lv.' + c.unlockLv + ' 解锁'), b.x + 14, b.y + b.h - (compact ? 7 : 16));
      ctx.restore();
    },

    render(ctx) {
      const w = G.w, h = G.h;
      S.drawStarfield(ctx, w, h, G.time);

      // 地图标题
      ctx.save();
      ctx.textAlign = 'center';
      const tg = ctx.createLinearGradient(w / 2 - 200, 0, w / 2 + 200, 0);
      tg.addColorStop(0, '#ffc857'); tg.addColorStop(0.5, '#e8ddff'); tg.addColorStop(1, '#6ef3d6');
      ctx.fillStyle = tg;
      ctx.font = w < 560 ? 'bold 30px system-ui' : 'bold 42px system-ui';
      ctx.fillText('夜神 · 秘境地图', w / 2, 92);
      ctx.fillStyle = '#a9b5dc'; ctx.font = '12px system-ui';
      ctx.fillText('六座浮岛 · 沿星河路径探索六种修行试炼', w / 2, 120);
      ctx.restore();

      NG.ui.drawTopBar(ctx, w);

      // 小夜常驻地图标题区，气泡不进入岛屿与操作区。
      const mood = NG.game.paused ? 'sleeping' : (toastT > 0 ? 'proud' : 'happy');
      S.drawMascot(ctx, Math.min(74, w * 0.18), 176, w < 420 ? 54 : 66, mood);
      ctx.save();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const bubbleX = Math.min(112, w * 0.28), bubbleW = Math.max(130, Math.min(260, w - bubbleX - 18));
      ctx.fillStyle = 'rgba(14,16,43,0.84)'; ctx.strokeStyle = 'rgba(155,123,255,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bubbleX, 146, bubbleW, 40, 12); else ctx.rect(bubbleX, 146, bubbleW, 40);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e6e4ff'; ctx.font = w < 420 ? '10px system-ui' : '12px system-ui';
      ctx.fillText('准备好了吗？选一座浮岛开始修行。', bubbleX + 10, 166);
      ctx.restore();

      // 发光路径先画，浮岛后画，形成地图纵深。
      this.drawIslandPaths(ctx);
      cards.forEach((c, i) => this.drawIsland(ctx, c, i));

      // 顶部按钮：设置 / 成就
      const btnSet = { x: w - 200, y: 56, w: 88, h: 30, label: '⚙ 设置', color: '#7c9cff' };
      const btnAch = { x: w - 104, y: 56, w: 88, h: 30, label: '🏆 成就', color: '#ffc857' };
      S.drawButton(ctx, Object.assign({}, btnSet, { hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, btnSet) }), G.time);
      S.drawButton(ctx, Object.assign({}, btnAch, { hover: NG.hitRect(NG.input.mouse.x, NG.input.mouse.y, btnAch) }), G.time);

      // 底部提示
      ctx.fillStyle = '#8290b7'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`点击浮岛进入 · 修为与等级只增不减 · 已解锁成就 ${NG.achievements.unlockedCount()}/${NG.achievements.list.length}`, w / 2, h - 20);

      // 数据打通状态
      if (NG.bridge) {
        const gLv = NG.bridge.globalLevel();
        const gBadge = NG.bridge.globalBadgeCount();
        const linked = NG.bridge.masterSource || NG.bridge.readShared() && NG.bridge.readShared().fromGame;
        ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = NG.bridge.masterSource ? '#6ef3d6' : '#8b8bb0';
        const label = NG.bridge.masterSource
          ? `🔗 已与主站打通（${NG.bridge.masterSource}）· 全局 Lv.${gLv} · 徽章 ${gBadge}`
          : `🔗 与主站共享进度已启用 · 全局 Lv.${gLv} · 徽章 ${gBadge}`;
        ctx.fillText(label, w / 2, h - 40);
      }

      if (this.realmSelect) this.drawRealmSelect(ctx, w, h);
      if (toastT > 0) NG.ui.drawToast(ctx, w, h, toastMsg, toastColor, U.clamp(toastT, 0, 1));
    },

    drawRealmSelect(ctx, w, h) {
      ctx.save();
      ctx.fillStyle = 'rgba(5,5,15,0.88)'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c7c7ff'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('⚔ 符文织阵 · 三章十二关', w / 2, h * 0.22);
      ctx.fillStyle = '#8b8bb0'; ctx.font = '14px system-ui';
      ctx.fillText('每章四关，章末首领 · 点击已解锁关卡进入 · ESC 取消', w / 2, h * 0.22 + 30);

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
        const chapterColor = r.chapter === 1 ? '#6ef3d6' : r.chapter === 2 ? '#9b7bff' : '#ffc857';
        ctx.fillStyle = chapterColor; ctx.font = '10px system-ui'; ctx.textAlign = 'left';
        ctx.fillText('第' + r.chapter + '章', b.x + 9, b.y + 15);
        ctx.fillStyle = locked ? '#8b8bb0' : '#fff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
        ctx.fillText((locked ? '🔒 ' : '') + r.name + (r.boss ? ' · BOSS' : ''), b.x + b.w / 2, b.y + 34);
        ctx.fillStyle = '#8b8bb0'; ctx.font = '11px system-ui';
        const stars = Math.max(0, Math.min(3, Number(NG.save.data.best['weaveLevel' + i + 'Stars']) || 0));
        ctx.fillText(`敌 ${r.enemies.length} · 奖励 ${r.reward} · ${'★'.repeat(stars)}${'☆'.repeat(3-stars)}`, b.x + b.w / 2, b.y + 54);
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
