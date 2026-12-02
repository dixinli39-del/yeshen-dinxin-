/* 实验：先摘掉卡死的 frame，稍后再新建一个，看输出能否恢复 */
(function () {
  var old = document.getElementById('preview');
  if (!old) return 'no preview element';
  var parent = old.parentElement;
  var idx = Array.prototype.indexOf.call(parent.children, old);
  var cls = old.className, ttl = old.getAttribute('title') || '';
  old.remove();
  window.__swap = function () {
    var f = document.createElement('iframe');
    f.id = 'preview';
    f.className = cls;
    f.setAttribute('sandbox', 'allow-scripts allow-modals');
    f.setAttribute('title', ttl);
    parent.insertBefore(f, parent.children[idx] || null);
    var s = '<scr' + 'ipt>console.log("from new frame", 1 + 2);</scr' + 'ipt>';
    f.srcdoc = '<!DOCTYPE html><html><head></head><body><h1>fresh frame OK</h1>' + s + '</body></html>';
    return 'created at index ' + idx;
  };
  return 'removed old frame';
})();
