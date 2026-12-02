(function () {
  var lines = Array.prototype.map.call(document.querySelectorAll('.console-line'), function (l) {
    return l.className + ' :: ' + l.textContent.slice(0, 46);
  });
  var f = document.getElementById('preview');
  return {
    consoleLines: lines.length ? lines : ['EMPTY'],
    framePresent: !!f,
    frameSandbox: f ? f.getAttribute('sandbox') : null,
    frameSrcdocHead: f && f.srcdoc ? f.srcdoc.slice(0, 60) : null
  };
})();
