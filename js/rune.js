/* ============================================================
   rune.js —— 符阵秘境入口的进度同步显示
   只读：主站 NG + 桥接契约 nocturne_shared；不写任何状态。
   ============================================================ */
(function () {
  "use strict";

  const NG = window.NG;
  const el = document.getElementById("runeSync");
  if (!el) return;

  const MODE_COUNT = 6;   // 与首页入口卡列出的玩法数一致

  function fmt(n) {
    n = Math.round(+n || 0);
    return isFinite(n) ? n.toLocaleString() : "0";
  }

  function render() {
    if (!NG || typeof NG.state !== "function") return;
    const S = NG.state() || {};
    const lv = typeof NG.getLevel === "function" ? NG.getLevel() : 1;
    const siteBadges = Array.isArray(S.ach) ? S.ach.length : 0;

    const g = window.NGBridge ? window.NGBridge.gameContribution() : null;
    const played = g && (g.cultivation > 0 || g.achievementCount > 0 || Object.keys(g.plays || {}).length > 0);

    const parts = ["主站 Lv." + lv + " · 修为 " + fmt(S.xp)];
    if (played) {
      parts.push("秘境贡献 " + fmt(g.cultivation) + " 修为 · " + g.achievementCount + " 成就");
    } else {
      parts.push("秘境还没留下战绩");
    }
    parts.push("共享徽章 " + (window.NGBridge ? Object.keys((window.NGBridge.read() || {}).badges || {}).length : siteBadges) + " 枚");

    el.textContent = parts.join(" · ");
    el.classList.toggle("has-game", !!played);
  }

  render();

  /* 另一页（游戏）写过契约就刷新；桥接不在就只展示主站自身 */
  if (window.NGBridge && window.NGBridge.onChange) {
    try { window.NGBridge.onChange(render); } catch (e) { /* 隐私模式兜底 */ }
  }

  /* 从游戏页返回、或标签页重新可见时也刷一次 */
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) render();
  });

  window.NGrune = { render: render, MODE_COUNT: MODE_COUNT };
})();
