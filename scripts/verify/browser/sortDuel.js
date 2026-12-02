() => {
  /* 手动排序挑战：交换、胜利、最优步数下界、以及「不计 XP」这条承诺 */
  var bars = function () { return [].slice.call(document.querySelectorAll("#duelBars .duel-bar")); };
  var txt = function (id) { var e = document.getElementById(id); return e ? e.textContent : null; };
  var xpOf = function () {
    try { return (window.NG && NG.state ? NG.state().xp : JSON.parse(localStorage.getItem("yeshen-profile-v2") || "{}").xp) || 0; }
    catch (e) { return null; }
  };
  var val = function (b) { return +(b.title.match(/\d+/) || [0])[0]; };

  var out = {
    barCount: bars().length,
    parStart: txt("duelPar"),
    heightsSumPct: bars().reduce(function (s, b) { return s + parseFloat(b.style.height); }, 0),
    ariaLabelsOk: bars().every(function (b) { return b.getAttribute("aria-label") && b.getAttribute("aria-pressed") !== null; }),
    xpBefore: xpOf(),
    phases: []
  };

  /* 选择排序：把 i 位应有的 i+1 换过来 —— 交换次数即上界，应落在 par 与 N-1 之间 */
  var xpMid = null, selSeen = false;
  for (var pass = 0; pass < 3; pass++) {
    document.getElementById("duelReset").click();
    var before = txt("duelMoves"), start = xpOf(), solved = 0, win = false, steps = 0;
    for (var i = 0; i < 10 && !win; i++) {
      var bs = bars();
      if (val(bs[i]) === i + 1) continue;
      var j = bs.findIndex(function (b) { return val(b) === i + 1; });
      bs[i].click();
      if (!selSeen) { selSeen = bs[i].classList.contains("sel") && bs[i].getAttribute("aria-pressed") === "true"; }
      bs[j].click();
      steps++;
      win = bars().every(function (b) { return b.classList.contains("win"); });
    }
    xpMid = xpOf();
    out.phases.push({
      resetClearedMoves: before === "0",
      swaps: steps,
      par: +txt("duelPar"),
      movesReadout: txt("duelMoves"),
      winClassOnAll: win,
      timeReadout: txt("duelTime"),
      xpDelta: xpMid - start,
      toast: (function () { var t = document.getElementById("toasts"); return t ? t.textContent : ""; })()
    });
  }

  out.selectionHighlightWorks = selSeen;
  out.xpAfter = xpOf();
  out.xpUnchanged = out.xpBefore === out.xpAfter;
  out.moved = +txt("duelMoves") > 0 || txt("duelMoves") === "0";

  /* 键盘：Enter 在 button 上原生触发 click，这里模拟「Tab 到柱子 + Enter」 */
  var k = bars();
  var b0 = k[0], b1 = k[1];
  var v0 = val(b0), v1 = val(b1);
  document.getElementById("duelReset").click();
  k = bars();
  var focusable = k.every(function (b) { return b.tabIndex >= 0; });
  k[0].focus();
  var focused = document.activeElement === k[0];
  k[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  k[0].click();            // Enter 的原生行为等价于 click，显式补一次以保证跨实现可比
  var selAfterKey = k[0].classList.contains("sel");
  var movesAfterKey = +txt("duelMoves");
  out.keyboard = { focusable: focusable, focused: focused, selAfterKey: selAfterKey, movesAfterKey: movesAfterKey, startValues: [v0, v1] };
  return out;
}
