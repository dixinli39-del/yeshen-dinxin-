() => {
  document.getElementById("checkinBtn").click();
  var m = document.getElementById("checkinModal");
  var before = JSON.parse(localStorage.getItem("yeshen-profile-v2") || "{}");
  return {
    modalOpen: m ? m.open : null,
    xp: before.xp,
    streak: before.streak,
    lastCheckIn: before.lastCheckIn,
    days: (before.checkinDays || []).length
  };
}
