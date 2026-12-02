() => {
  window.__ev = [];
  window.__mark = function (tag) { window.__ev.push([tag, Math.round(performance.now())]); };
  window.addEventListener("message", function (e) {
    var d = e.data || {};
    if (d.ngAlive === 1) window.__mark("ALIVE");
    else if (d.ngDone === 1) window.__mark("DONE");
    else if (d.ngConsole === 1) window.__mark("LOG");
  });
  window.addEventListener("load", function () { window.__mark("FRAMELOAD"); }, true);
  return "hooked2";
}
