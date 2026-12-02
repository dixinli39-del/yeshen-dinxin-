/* WCAG 对比度扫描：在页面里执行，返回不达标的文本节点。
   渐变底按「每个色标依次叠加 + 取最差」建模，避免把半透明高光当成正文底。
   坑：站里大量元素带 transition: all .25s，切主题后立刻取 getComputedStyle 会读到
   过渡中间的插值色（实测会虚报出十几条不达标）。这里先用 adoptedStyleSheets 关掉
   过渡与动画，绕开内联样式受 CSP 限制的问题；不支持时请等待 400ms 再扫。 */
(function () {
  try {
    var kill = new CSSStyleSheet();
    kill.replaceSync("*,*::before,*::after{transition:none!important;animation:none!important}");
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat([kill]);
  } catch (e) { /* 拿不到构造式样式表就退回「等过渡结束」的人工约定 */ }
  var L = function (c) { c = c / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  var Y = function (a) { return 0.2126 * L(a[0]) + 0.7152 * L(a[1]) + 0.0722 * L(a[2]); };
  var cr = function (a, b) { var x = Y(a), y = Y(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  var num = function (s) { var m = (s || "").match(/[0-9.]+/g); return m ? m.map(Number) : null; };
  var over = function (f, al, bg) { return f.map(function (v, i) { return Math.round(v * al + bg[i] * (1 - al)); }); };
  var hexTo = function (h) { h = h.slice(1); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  var FALLBACK = document.documentElement.dataset.theme === "moon" ? [244, 245, 255] : [7, 8, 24];

  var stops = function (s) {
    if (!s || s === "none") return null;
    var out = [], re = /(rgba|rgb)[(]([^)]*)[)]|(#[0-9a-fA-F]{3,8})/g, m;
    while ((m = re.exec(s))) {
      if (m[1]) { var p = num(m[2]); out.push({ c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }); }
      else { var h = m[3]; out.push({ c: hexTo(h), a: h.length === 9 ? parseInt(h.slice(7, 9), 16) / 255 : 1 }); }
    }
    return out.length ? out : null;
  };

  /* 返回该元素可能落在的一组底色（渐变会有多个候选） */
  var bgs = function (el) {
    var n = el;
    while (n && n.nodeType === 1) {
      var st = getComputedStyle(n), g = stops(st.backgroundImage);
      var own = num(st.backgroundColor);
      var ownA = own ? (own.length > 3 ? own[3] : 1) : 0;
      if (g) {
        var parents;
        if (ownA >= 0.98) parents = [own.slice(0, 3)];
        else if (ownA > 0.02) parents = [over(own.slice(0, 3), ownA, bgs(n.parentElement)[0])];
        else parents = bgs(n.parentElement);
        var cands = [];
        for (var p = 0; p < parents.length; p++) {
          var run = parents[p].slice();
          var painted = false;
          for (var i = 0; i < g.length; i++) {
            if (g[i].a <= 0.02) continue;
            run = over(g[i].c, g[i].a, run);
            painted = true;
            cands.push(run.slice());
          }
          /* 只有完全不透明度足够的色标都没画时，父底才是文字真实的落点 */
          if (!painted) cands.push(run.slice());
        }
        return cands;
      }
      if (own) {
        if (ownA >= 0.98) return [own.slice(0, 3)];
        if (ownA > 0.02) return [over(own.slice(0, 3), ownA, bgs(n.parentElement)[0])];
      }
      n = n.parentElement;
    }
    return [FALLBACK];
  };

  var seen = {}, total = 0, els = document.body.querySelectorAll("*");
  for (var j = 0; j < els.length; j++) {
    var el = els[j];
    if (el.children.length) continue;
    var tx = (el.textContent || "").trim();
    if (!tx) continue;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    var st2 = getComputedStyle(el);
    if (st2.visibility === "hidden" || st2.opacity === "0") continue;
    if (el.offsetParent === null && st2.position !== "fixed") continue;
    var fg = num(st2.color);
    if (!fg || (fg.length > 3 && fg[3] === 0)) continue;
    var sz = parseFloat(st2.fontSize), wt = parseInt(st2.fontWeight) || 400;
    var need = (sz >= 24 || (sz >= 18.66 && wt >= 700)) ? 3 : 4.5;
    var cand = bgs(el), worst = 99, wb = cand[0];
    for (var k = 0; k < cand.length; k++) { var ra = cr(fg.slice(0, 3), cand[k]); if (ra < worst) { worst = ra; wb = cand[k]; } }
    if (worst < need) {
      total++;
      var key = el.tagName + (el.id ? "#" + el.id : "") + "." + (typeof el.className === "string" ? el.className.trim().replace(/ +/g, ".") : "") + "|" + st2.color + "|" + wb.join(",") + "|" + worst.toFixed(1);
      if (!seen[key]) seen[key] = { sel: key.slice(0, 78), ratio: +worst.toFixed(2), need: need, px: sz, txt: tx.slice(0, 22) };
    }
  }
  var list = Object.keys(seen).map(function (k) { return seen[k]; }).sort(function (a, b) { return a.ratio - b.ratio; });
  return { theme: document.documentElement.dataset.theme, editorLight: document.body.classList.contains("editor-light"), total: total, unique: list.length, list: list };
})();
