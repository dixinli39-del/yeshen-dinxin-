() => {
  const input = document.getElementById("ghHandle");
  input.value = "__HANDLE__";
  document.getElementById("ghHandleSave").click();
  const rows = Array.prototype.slice.call(document.querySelectorAll("#contribList .contrib-row"));
  return {
    saved: window.NG.ghHandle(),
    contribAch: window.NG.state().ach.filter(k => k.indexOf("gh-") === 0),
    badgeCount: document.getElementById("badgeCount").textContent,
    rowClass: rows.map(r => r.getAttribute("class")),
    toastLast: (document.querySelector("#toasts .toast:last-child") || {}).textContent
  };
}
