() => {
  var box = document.getElementById("dailyBox");
  var st = window.NG ? NG.dailyState() : null;
  return {
    date: document.getElementById("dailyDate").textContent,
    streak: document.getElementById("dailyStreak").textContent,
    q: document.getElementById("dailyQ").textContent.slice(0, 46),
    opts: [].map.call(document.querySelectorAll("#dailyOpts .opt"), function (o) {
      return o.className + "|" + o.textContent.slice(0, 20);
    }),
    state: st,
    boxCls: box.className,
    why: document.getElementById("dailyWhy").textContent.slice(0, 60)
  };
}
