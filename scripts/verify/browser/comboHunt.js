() => {
  var chip = document.getElementById("quizCombo");
  var out = { answers: 0, chipText: null, rounds: 0 };
  var opts = document.getElementById("quizOpts");
  document.getElementById("quizStartBtn").click();
  for (var step = 0; step < 200; step++) {
    var list = [].slice.call(opts.querySelectorAll(".opt"));
    if (!list.length) {
      var again = document.getElementById("quizAgain");
      if (again && !again.classList.contains("hidden")) { again.click(); out.rounds++; continue; }
      document.getElementById("quizStartBtn").click();
      out.rounds++;
      continue;
    }
    out.answers++;
    list[0].click();
    if (!chip.classList.contains("hidden")) { out.chipText = chip.textContent; break; }
    var next = document.getElementById("quizNext");
    if (!next.classList.contains("hidden")) next.click();
  }
  var p = JSON.parse(localStorage.getItem("yeshen-profile-v2") || "{}");
  return { out: out, bestCombo: p.bestCombo, xp: p.xp };
}
