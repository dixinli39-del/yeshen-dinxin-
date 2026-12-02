/* =============================================================
 * 补丁护栏 JS —— 必须在 yeshen-patch.js 之后加载
 * yeshen-patch.js 保持原文不动，这里只补它自己做不到的三件事；删掉本文件即回到补丁原样。
 *   ① 排序挑战去重：站点原生 .sort-duel 已在算法神域（键盘可玩、算最优步数、不发 XP），
 *      补丁又往 .algo-lab 注入一份 #ypg-sortgame，两根柱子条并排会让人以为坏了。
 *   ② 鼠标收录还原：补丁在 #langGrid 的捕获阶段 stopPropagation()，把
 *      js/main.js:282 卡片自己的 click -> collect 截断了（实测点未收录卡 XP 不变、
 *      .seen 不加）。这里在更早的 document 捕获阶段记下卡片，等本次事件结束再补发
 *      一次 Enter —— 卡片自己的 keydown 走的就是 collect()，且有 .seen 幂等判断，
 *      补丁将来若修好不删本文件也不会重复给 XP。
 *   ③ 弹窗语义：补丁的 #yeshen-playground 是普通 div，补 role="dialog" / aria-modal
 *      与打开关闭时的焦点进出，对齐站点「弹窗用原生 <dialog>」的无障碍基线。
 *      （遮罩期间背景仍可 Tab，需要彻底隔离得给页面加 inert，属另一件事。）
 * ============================================================= */
(function () {
  'use strict';

  var returnFocus = null;   /* 弹窗关闭后把焦点还给哪张卡：点卡时就记下来，别等 observer 回调（那时 activeElement 还是 body） */

  /* ① 去重 */
  function dropDuplicateGame() {
    var dup = document.getElementById('ypg-sortgame');
    if (dup && document.querySelector('.sort-duel')) dup.remove();
    /* 补丁内部的 setInterval 没有句柄：节点摘掉后它只往游离节点写文本，页面不受影响 */
  }

  /* ② 鼠标收录 */
  function bindCollectBridge() {
    var grid = document.getElementById('langGrid');
    if (!grid) return;
    document.addEventListener('click', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.lang-card') : null;
      if (!card || !grid.contains(card)) return;
      returnFocus = card;
      if (card.classList.contains('seen')) return;
      setTimeout(function () {
        card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: false, cancelable: true }));
      }, 0);
    }, true);
  }

  /* ③ 演练场弹窗的可访问名与焦点 */
  function watchModal() {
    function sync(modal) {
      if (modal.classList.contains('open')) {
        var close = modal.querySelector('.ypg-close');
        if (close) close.focus();
      } else if (returnFocus && returnFocus.focus && document.contains(returnFocus)) {
        returnFocus.focus();
      }
    }
    function decorate(modal) {
      var panel = modal.querySelector('.ypg-panel');
      if (!panel) return false;
      if (!panel.getAttribute('role')) {
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', '代码演练场');
      }
      new MutationObserver(function () { sync(modal); })
        .observe(modal, { attributes: true, attributeFilter: ['class'] });
      sync(modal);   /* 弹窗是「先 append 再 add('open')」，回调赶不上这一次，得当场补一次 */
      return true;
    }
    var modal = document.getElementById('yeshen-playground');
    if (modal && decorate(modal)) return;
    /* 弹窗是点语言卡时才创建的，先挂个 observer 等它出现 */
    var mo = new MutationObserver(function () {
      var m = document.getElementById('yeshen-playground');
      if (m && decorate(m)) mo.disconnect();
    });
    mo.observe(document.body, { childList: true });
  }

  function boot() {
    dropDuplicateGame();
    bindCollectBridge();
    watchModal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
