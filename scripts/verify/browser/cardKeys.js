() => {
  var cards = [].slice.call(document.querySelectorAll(".lang-card"));
  var free = cards.filter(function (c) { return !c.classList.contains("seen"); });
  var card = free[0] || cards[0];
  var res = { total: cards.length, seenBefore: document.querySelectorAll(".lang-card.seen").length };
  card.focus();
  res.focused = document.activeElement === card;
  res.tabindex = card.getAttribute("tabindex");
  res.before = card.className;
  card.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  res.afterEnter = card.className;
  var next = [].slice.call(document.querySelectorAll(".lang-card")).filter(function (c) { return !c.classList.contains("seen"); })[0];
  if (next) {
    next.focus();
    next.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    res.afterSpace = next.className;
  }
  res.seenAfter = document.querySelectorAll(".lang-card.seen").length;
  res.hud = [].map.call(document.querySelectorAll(".hud-stat, .hud-item, .stat"), function (s) { return s.textContent.trim().replace(/\s+/g, " ").slice(0, 28); }).slice(0, 6);
  return res;
}
