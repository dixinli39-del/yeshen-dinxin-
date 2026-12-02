() => {
  document.getElementById("quizStartBtn").click();
  var seen = [];
  for (var q = 0; q < 5; q++) {
    var opts = [].slice.call(document.querySelectorAll("#quizOpts .opt"));
    if (!opts.length) break;
    var ok = false;
    for (var i = 0; i < opts.length && !ok; i++) {
      opts.forEach(function (b) { b.disabled = false; b.classList.remove("wrong", "right"); });
      opts[i].click();
      ok = opts[i].classList.contains("right");
    }
    var chip = document.getElementById("quizCombo");
    seen.push({ no: document.getElementById("quizNo").textContent, hit: ok, combo: chip.classList.contains("hidden") ? null : chip.textContent });
    var next = document.getElementById("quizNext");
    if (next.classList.contains("hidden")) break;
    next.click();
  }
  var p = JSON.parse(localStorage.getItem("yeshen-profile-v2") || "{}");
  /* 连击倍率已移除（答对固定 1 XP），这里只看连击是否仍被统计 */
  return { seen: seen, bestCombo: p.bestCombo, xp: p.xp, quizCorrect: p.quizCorrect };
}
