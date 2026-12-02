() => {
  var p = JSON.parse(localStorage.getItem("yeshen-profile-v2") || "{}");
  p.lastCheckIn = "";
  p.checkinDays = [];
  p.streak = 0;
  localStorage.setItem("yeshen-profile-v2", JSON.stringify(p));
  return { cleared: true, xp: p.xp, level: p.level };
}
