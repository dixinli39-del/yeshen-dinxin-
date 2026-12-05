/* =============================================================
 * UI 层 ui.js —— HUD / 菜单 / 通用面板
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const U = NG.util, S = NG.sprites, G = NG.game;

  NG.ui = {};

  /* 原版十阶名称（对齐网站"等阶之路"） */
  NG.ui.RANK_NAMES = ['微光学徒', '守夜人', '符文匠', '星轨师', '夜行君',
    '秘典学者', '算法宗师', '星穹贤者', '代码之神', '夜神'];

  /* 顶部按钮命中区（供全局点击处理） */
  NG.ui.topButtons = function (w) {
    return {
      mute: { x: w - 132, y: 12, w: 34, h: 24 },
      pause: { x: w - 92, y: 12, w: 34, h: 24 },
      back: { x: w - 50, y: 12, w: 38, h: 24 }
    };
  };

  /* 顶部进度条（修为/等级） */
  NG.ui.drawTopBar = function (ctx, w) {
    const d = NG.save.data;
    const need = Math.floor(60 * Math.pow(1.35, d.level - 1));
    const rankName = NG.ui.RANK_NAMES[Math.min(d.level - 1, 9)] || '夜神';
    const compact = w < 620;
    const ultra = w < 390;
    ctx.save();
    ctx.fillStyle = 'rgba(10,10,31,0.94)';
    ctx.fillRect(0, 0, w, 48);
    ctx.strokeStyle = 'rgba(124,108,255,0.36)';
    ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(w, 48); ctx.stroke();

    ctx.fillStyle = '#f1efff';
    ctx.font = compact ? '700 11px system-ui' : '700 14px system-ui';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(ultra ? ('Lv.' + d.level) : ('Lv.' + d.level + ' ' + rankName), 12, 24);

    const btns = NG.ui.topButtons(w);
    const rightLimit = btns.mute.x - 9;
    const xpX = compact ? (ultra ? 72 : Math.min(116, Math.max(92, w * 0.29))) : Math.max(230, Math.min(310, w * 0.32));
    const xpW = Math.max(34, rightLimit - xpX - 6);
    const label = '✦ 修为 ' + Math.floor(d.cultivation) + ' / ' + need;
    ctx.fillStyle = '#e5e2ff';
    ctx.font = compact ? (ultra ? '9px system-ui' : '10px system-ui') : '12px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText(label, xpX, 14, Math.max(32, xpW));
    const barY = 30, barH = 7;
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(xpX, barY, xpW, barH, 4); ctx.fill(); }
    else ctx.fillRect(xpX, barY, xpW, barH);
    const ratio = U.clamp(d.cultivation / Math.max(1, need), 0, 1);
    const g = ctx.createLinearGradient(xpX, 0, xpX + xpW, 0);
    g.addColorStop(0, '#6ef3d6'); g.addColorStop(1, '#9b7bff');
    ctx.fillStyle = g;
    const fillW = Math.max(0, xpW * ratio);
    if (ctx.roundRect && fillW > 0) { ctx.beginPath(); ctx.roundRect(xpX, barY, fillW, barH, 4); ctx.fill(); }
    else if (fillW > 0) ctx.fillRect(xpX, barY, fillW, barH);

    ctx.textAlign = 'center'; ctx.font = '15px system-ui';
    const muted = NG.settings && !NG.settings.data.sound;
    ctx.fillStyle = muted ? '#ff7c6c' : '#8b8bb0';
    ctx.fillText(muted ? '🔇' : '🔊', btns.mute.x + 17, 25);
    ctx.fillStyle = NG.game.paused ? '#ffcf5c' : '#8b8bb0';
    ctx.fillText(NG.game.paused ? '▶' : '⏸', btns.pause.x + 17, 25);
    ctx.fillStyle = '#8b8bb0'; ctx.font = '12px system-ui';
    ctx.fillText('⌂', btns.back.x + 19, 25);
    ctx.restore();
  };

  /* 虫母简易提示（不打断游戏，控制台 + 页面角落微提示） */
  let _broodMsg = '', _broodT = 0;
  NG.ui._broodToast = function (msg) {
    _broodMsg = msg; _broodT = 2;
    if (global.console) console.log('[虫母]', msg);
  };
  NG.ui.drawBroodToast = function (ctx, w, h) {
    if (_broodT <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(_broodT, 1);
    ctx.fillStyle = 'rgba(20,10,40,0.9)'; ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.5;
    ctx.font = '13px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(_broodMsg).width + 24;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(w - tw - 12, h - 40, tw, 28, 14); else ctx.rect(w - tw - 12, h - 40, tw, 28);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c58cff'; ctx.fillText(_broodMsg, w - tw, h - 26);
    ctx.restore();
  };
  // 提示计时衰减（由 systemsUpdate 调用）
  NG.ui._broodToastTick = function (dt) { if (_broodT > 0) _broodT -= dt; };

  /* 全局顶部按钮点击处理（返回被消费则 true） */
  NG.ui.handleTopButtons = function () {
    const m = NG.input.mouse;
    if (!m.clicked) return false;
    const b = NG.ui.topButtons(NG.game.w);
    if (NG.hitRect(m.x, m.y, b.mute)) {
      if (NG.settings) { NG.settings.toggle('sound'); }
      return true;
    }
    if (NG.hitRect(m.x, m.y, b.pause)) {
      NG.game.togglePause ? NG.game.togglePause() : (NG.game.paused = !NG.game.paused);
      return true;
    }
    if (NG.hitRect(m.x, m.y, b.back)) {
      if (NG.scenes.currentName !== 'menu') { NG.scenes.go('menu'); }
      return true;
    }
    return false;
  };

  NG.ui.drawToast = function (ctx, w, h, text, color, t) {
    ctx.save();
    ctx.globalAlpha = U.clamp(t, 0, 1);
    ctx.font = '600 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(text).width + 40;
    ctx.fillStyle = 'rgba(10,10,31,0.9)';
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(w / 2 - tw / 2, 60, tw, 40, 20); else ctx.rect(w / 2 - tw / 2, 60, tw, 40);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, 80);
    ctx.restore();
  };

  /* 通用"返回"命中区 */
  NG.ui.backBtn = { x: 0, y: 0, w: 0, h: 0 };
  NG.ui.handleBack = function () {
    if (NG.input.pressed['Escape']) { NG.audio.click(); NG.scenes.go('menu'); return true; }
    return false;
  };

  /* 简易圆角矩形 polyfill 检查（存在 CanvasRenderingContext2D 才打补丁） */
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

})(window);
