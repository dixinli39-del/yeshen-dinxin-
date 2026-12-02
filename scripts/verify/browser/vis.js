() => {
  var f = document.getElementById("preview");
  return {
    t: Math.round(performance.now()),
    vis: document.visibilityState,
    hasFocus: document.hasFocus(),
    srcdoc: f ? (f.srcdoc || "").length : -1,
    lines: [].map.call(document.querySelectorAll(".console-line"), function (l) {
      return l.textContent.slice(0, 55);
    }),
    ev: window.__ev
  };
}
