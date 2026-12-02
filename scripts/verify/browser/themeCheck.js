() => {
  var b = document.getElementById("themeBtn");
  var res = { start: document.documentElement.getAttribute("data-theme"), label: b ? b.textContent.trim() : null };
  b.click();
  res.after1 = document.documentElement.getAttribute("data-theme");
  res.stored = localStorage.getItem("yeshen-theme");
  b.click();
  res.after2 = document.documentElement.getAttribute("data-theme");
  res.stopBtn = !!document.getElementById("stopBtn");
  res.cardsFocusable = document.querySelectorAll('.lang-card[tabindex="0"]').length;
  res.cardsTotal = document.querySelectorAll(".lang-card").length;
  res.assets = [].map.call(document.querySelectorAll("link[href*='style'], script[src]"), function (e) {
    return (e.href || e.src).split("/").pop();
  });
  return res;
}
