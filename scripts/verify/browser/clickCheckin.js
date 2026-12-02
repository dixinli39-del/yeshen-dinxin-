() => {
  document.getElementById("checkinBtn").click();
  var m = document.getElementById("checkinModal");
  var txt = function (id) { var e = document.getElementById(id); return e ? e.textContent : null; };
  return {
    modalOpen: m ? m.open : "NO-MODAL",
    quote: txt("slipQuote"),
    xp: txt("slipXp"),
    streak: txt("slipStreak"),
    days: [].map.call(document.querySelectorAll("#slipDays .slip-day"), function (d) {
      return d.className.replace("slip-day", "").trim() + "|" + d.textContent.trim().replace(/\s+/g, " ");
    }),
    btn: txt("checkinBtn"),
    hudStreak: txt("streakLabel")
  };
}
