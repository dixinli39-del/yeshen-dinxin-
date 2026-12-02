/* 抓取 data-theme 被改写的时机与调用栈 */
(function () {
  window.__flips = window.__flips || [];
  if (!window.__obs) {
    window.__obs = new MutationObserver(function () {
      window.__flips.push({
        t: Math.round(performance.now()),
        theme: document.documentElement.dataset.theme,
        stack: (new Error()).stack.split(String.fromCharCode(10)).slice(1, 6).join(' << ')
      });
    });
    window.__obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  return { flips: window.__flips, now: document.documentElement.dataset.theme, stored: localStorage.getItem('yeshen-theme'), vis: document.visibilityState };
})();
