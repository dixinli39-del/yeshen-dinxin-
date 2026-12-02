() => {
  var f = document.getElementById("preview");
  var lines = [].map.call(document.querySelectorAll(".console-line"), function (l) {
    return l.textContent.slice(0, 60);
  });
  return {
    t: Math.round(performance.now()),
    srcdoc: f ? (f.srcdoc || "").length : -1,
    docHasSrcdoc: f ? f.hasAttribute("srcdoc") : null,
    lines: lines,
    ev: window.__ev
  };
}
