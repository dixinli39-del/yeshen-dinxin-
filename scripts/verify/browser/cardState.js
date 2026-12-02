() => {
  var card = document.querySelector(".lang-card");
  var seen = [].map.call(document.querySelectorAll(".lang-card"), function (c) {
    return c.classList.contains("seen") ? 1 : 0;
  });
  var counter = document.querySelector(".hud-item, #hudLang, .hud-langs");
  return {
    cls: card.className,
    collectedCount: seen.filter(function (x) { return x === 1; }).length,
    counter: counter ? counter.textContent.trim() : null,
    toast: (document.querySelector(".toast") || {}).textContent
  };
}
