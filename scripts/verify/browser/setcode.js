() => {
  var ta = document.getElementById("ed-js");
  ta.value = window.__code || "";
  ta.dispatchEvent(new Event("input", { bubbles: true }));
  return ta.value;
}
