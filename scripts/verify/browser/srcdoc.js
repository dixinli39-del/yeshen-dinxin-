() => {
  var s = document.getElementById("preview").srcdoc || "";
  var i = s.indexOf("ng-user-code");
  return { len: s.length, i: i, seg: s.slice(i, i + 120) };
}
