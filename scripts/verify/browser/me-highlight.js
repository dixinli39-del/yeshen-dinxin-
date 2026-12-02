() => {
  const input = document.getElementById("ghHandle");
  input.value = "zhang-san";
  document.getElementById("ghHandleSave").click();
  const rows = Array.prototype.slice.call(document.querySelectorAll("#contribList .contrib-row"));
  return {
    meRows: rows.filter(r => r.classList.contains("me")).map(r => r.getAttribute("title") + " | " + r.textContent.replace(/\s+/g, " ").slice(0, 34)),
    rowOrder: rows.map(r => r.classList.contains("me") ? "*" + r.textContent.slice(1, 11) : r.textContent.slice(1, 11)),
    openDialogs: Array.prototype.slice.call(document.querySelectorAll("dialog")).filter(d => d.open).map(d => d.id),
    chipLinks: rows.map(r => Array.prototype.slice.call(r.querySelectorAll("a.contrib-chip")).map(a => a.getAttribute("href").slice(0, 52) + " rel=" + a.rel).join(" / ")),
    saved: window.NG.ghHandle()
  };
}
