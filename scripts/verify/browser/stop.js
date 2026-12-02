() => {
  var b = document.getElementById("stopBtn");
  if (!b) return "NO-STOP-BTN";
  b.click();
  return "stop@" + Math.round(performance.now());
}
