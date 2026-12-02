async () => {
  const input = document.getElementById("ghHandle");
  const btn = document.getElementById("ghHandleSave");
  const set = h => { input.value = h; btn.click(); return { h: h, saved: window.NG.ghHandle(), ach: window.NG.state().ach.filter(k => k.indexOf("gh-") === 0).sort(), count: document.getElementById("badgeCount").textContent }; };
  const out = [];
  out.push(set(""));
  out.push(set("li-si"));
  out.push(set("@Zhang-San-"));
  out.push(set("  dixinli39-del  "));
  out.push(set("a_b/../c"));
  out.push(set("nobody-here"));
  return out;
}
