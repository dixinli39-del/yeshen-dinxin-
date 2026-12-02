() => {
  var k = "yeshen-profile-v2";
  var p = JSON.parse(localStorage.getItem(k) || "{}");
  p.lastCheckIn = "";
  localStorage.setItem(k, JSON.stringify(p));
  var btn = document.getElementById("checkinBtn") || document.querySelector("[data-checkin]");
  return {
    keys: Object.keys(p),
    lastCheckIn: p.lastCheckIn,
    streak: p.streak,
    btn: btn ? (btn.id || btn.className) : "NONE",
    slip: [].map.call(document.querySelectorAll(".slip-day"), function (d) { return d.className; })
  };
}
