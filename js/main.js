/* ============================================================
   夜神 NOCTURNE·DEV — main.js
   星空 · 打字机 · 语言图鉴 · 算法推演 · 在线编辑器
   ============================================================ */
(function () {
  "use strict";
  const NG = window.NG;
  const LANGS = window.LANGS || [];

  /* ---------------- 动效偏好：系统「减少动态效果」时静态渲染，页面隐藏时暂停 ---------------- */
  const reduceMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduceMotionMQ.matches;
  if (typeof reduceMotionMQ.addEventListener === "function") {
    reduceMotionMQ.addEventListener("change", e => { reduceMotion = e.matches; });
  }

  /* ---------------- 导航 ---------------- */
  const nav = document.getElementById("nav");
  const burger = document.getElementById("navBurger");
  const navLinks = document.getElementById("navLinks");

  window.addEventListener("scroll", () => {
    nav.classList.toggle("scrolled", window.scrollY > 30);
  }, { passive: true });

  function setNavOpen(open) {
    navLinks.classList.toggle("open", !!open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
  }
  burger.addEventListener("click", () => setNavOpen(!navLinks.classList.contains("open")));
  navLinks.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setNavOpen(false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setNavOpen(false); });
  document.addEventListener("click", e => {
    if (navLinks.classList.contains("open") && !nav.contains(e.target)) setNavOpen(false);
  });

  /* ---------------- 星空（随等级增强） ---------------- */
  const canvas = document.getElementById("starfield");
  const ctx = canvas.getContext("2d");
  let stars = [], shooting = null, W = 0, H = 0;
  let starRAF = 0, starsRunning = false;

  function lv() { return NG ? NG.getLevel() : 1; }

  /* ---------------- 主题：夜神（暗）/ 月白（浅） ---------------- */
  const THEME_KEY = "yeshen-theme";
  let lightTheme = document.documentElement.dataset.theme === "moon";

  function setTheme(name) {
    lightTheme = name === "moon";
    document.documentElement.dataset.theme = name;
    try { localStorage.setItem(THEME_KEY, name); } catch (e) { /* 隐私模式 */ }
    const btn = document.getElementById("themeBtn");
    if (btn) {
      btn.textContent = lightTheme ? "☀️ 月白" : "🌙 夜神";
      btn.setAttribute("aria-pressed", lightTheme ? "true" : "false");
      btn.title = lightTheme ? "当前：月白（浅色）· 点击切回夜神" : "当前：夜神（暗色）· 点击切到月白";
    }
    resize();                       // 星点配色按主题重建，否则浅底上白星不可见
    if (!starsRunning) drawStarsStatic();
  }

  function resize() {
    const hero = document.querySelector(".hero");
    W = canvas.width = hero.offsetWidth;
    H = canvas.height = hero.offsetHeight;
    const density = lv() >= 9 ? 1.5 : 1;                 // Lv.9 星轨密度
    stars = Array.from({ length: Math.min(300, Math.floor(W / 6 * density)) }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.6 + 0.3,
      a: Math.random(),
      da: (Math.random() * 0.02 + 0.004) * (Math.random() > 0.5 ? 1 : -1),
      hue: Math.random() > 0.75 ? (Math.random() > 0.5 ? "190,225,255" : "160,150,255") : "255,255,255",
      hueLight: Math.random() > 0.75 ? (Math.random() > 0.5 ? "30,110,150" : "105,90,205") : "70,78,145",
    }));
  }

  /* 仅绘制一帧静态星图（reduced-motion 或暂停时使用） */
  function drawStarsStatic() {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + (lightTheme ? s.hueLight : s.hue) + "," + s.a.toFixed(3) + ")";
      ctx.fill();
    }
  }

  function stopStars() {
    if (!starsRunning) return;
    starsRunning = false;
    cancelAnimationFrame(starRAF);
    drawStarsStatic();
  }

  function startStars() {
    if (starsRunning || reduceMotion || document.hidden) return;
    starsRunning = true;
    drawStars();
  }

  function drawStars() {
    if (!starsRunning) return;
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      s.a += s.da;
      if (s.a > 1 || s.a < 0.15) s.da *= -1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + (lightTheme ? s.hueLight : s.hue) + "," + s.a.toFixed(3) + ")";
      ctx.fill();
    }
    /* 流星 —— Lv.5 夜航家解锁加成 */
    const prob = lv() >= 5 ? 0.018 : 0.006;
    if (!shooting && Math.random() < prob) {
      shooting = {
        x: Math.random() * W * 0.7 + W * 0.2,
        y: Math.random() * H * 0.35,
        len: 0, speed: Math.random() * 5 + 7, life: 0,
      };
    }
    if (shooting) {
      shooting.len += shooting.speed;
      shooting.life += 1;
      const x = shooting.x - shooting.len * 0.7;
      const y = shooting.y + shooting.len * 0.35;
      const grad = ctx.createLinearGradient(x, y, shooting.x, shooting.y);
      grad.addColorStop(0, "rgba(124,108,255,0)");
      grad.addColorStop(1, "rgba(190,200,255,0.9)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(shooting.x, shooting.y);
      ctx.stroke();
      if (shooting.life > 60) shooting = null;
    }
    starRAF = requestAnimationFrame(drawStars);
  }
  resize();
  window.addEventListener("resize", () => { resize(); if (!starsRunning) drawStarsStatic(); });
  document.addEventListener("visibilitychange", () => { document.hidden ? stopStars() : startStars(); });
  startStars();

  /* 主题按钮：<head> 的内联脚本已按存档设好 data-theme，这里只同步按钮文案与事件 */
  const themeBtn = document.getElementById("themeBtn");
  if (themeBtn) themeBtn.addEventListener("click", () => setTheme(lightTheme ? "night" : "moon"));
  setTheme(lightTheme ? "moon" : "night");

  /* ---------------- 打字机 + 高亮 ---------------- */
  const CODE_LINES = [
    "// 夜神 · 唤醒仪式",
    "import { Nocturne } from 'night-god';",
    "",
    "const night = await Nocturne.compile({",
    "  soul: '代码',",
    "  passion: Infinity,",
    "  mode: 'deep-night'",
    "});",
    "",
    "night.levelUp('守夜人'); // Lv.2 ✓",
    "night.forEachStar(star => {",
    "  console.log(star.wish);",
    "});",
    "// → 凌晨三点，灵感如约而至 ✨",
  ];

  const KEYWORDS = /\b(const|let|var|function|return|import|from|await|async|new|class|if|else|for|forEach|console)\b/g;

  function highlight(line) {
    let esc = line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    if (/^\s*\/\/|^\s*\/\*|^\s*\*/.test(line)) {
      return '<span class="tk-cm">' + esc + "</span>";
    }
    return esc
      .replace(KEYWORDS, '<span class="tk-kw">$1</span>')
      .replace(/('([^']*)')/g, '<span class="tk-str">\'$2\'</span>')
      .replace(/\b(\d+)\b/g, '<span class="tk-num">$1</span>')
      .replace(/\b([A-Z][A-Za-z0-9]+)\b/g, '<span class="tk-cls">$1</span>')
      .replace(/\b([a-zA-Z_]\w*)(?=\()/g, '<span class="tk-fn">$1</span>');
  }

  const typeTarget = document.getElementById("typeTarget");
  let li = 0, ci = 0, typed = [];

  function typeStep() {
    if (li >= CODE_LINES.length) {
      setTimeout(() => { typed = []; li = 0; ci = 0; render(); typeStep(); }, 6000);
      return;
    }
    const line = CODE_LINES[li];
    if (ci <= line.length) {
      typed[li] = line.slice(0, ci);
      ci++;
      render();
      setTimeout(typeStep, 24 + Math.random() * 30);
    } else {
      li++; ci = 0;
      setTimeout(typeStep, 150);
    }
  }
  function render() {
    typeTarget.innerHTML = typed.map(highlight).join("\n");
  }
  /* reduced-motion：直接展示完整代码，不做逐字动画 */
  if (reduceMotion) {
    typed = CODE_LINES.slice();
    render();
  } else {
    typeStep();
  }

  /* ---------------- 数字滚动 ---------------- */
  document.querySelectorAll("[data-count]").forEach(el => {
    const target = +el.dataset.count;
    if (reduceMotion) { el.textContent = target; return; }
    let cur = 0;
    const step = Math.max(1, Math.ceil(target / 60));
    const timer = setInterval(() => {
      cur += step;
      if (cur >= target) { cur = target; clearInterval(timer); }
      el.textContent = cur;
    }, 40);
  });

  /* ---------------- 语言圣殿（图鉴渲染 + 筛选 + 收录） ---------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) en.target.classList.add("on"); });
  }, { threshold: 0.12 });

  function esc(x) { return x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* 单遍词法扫描：注释 → 字符串 → 关键词 → 数字，避免多轮 replace 破坏已插入的 HTML */
  const KW = "fn|let|for|in|func|go|chan|make|class|def|return|print|main|interface|const|where|map|import|include|pub|var|local|my|val|struct|data|object|while|doseq|defmodule|section|global|mov|syscall|echo|use|SELECT|FROM|WHERE|ORDER|BY|DESC|extends|public";
  const TOKEN_RE = new RegExp(
    "(\\/\\/[^\\n]*|#![\\w\\/\\-.]*)" +  // 注释
    "|(\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*')" +                  // 字符串
    "|\\b(" + KW + ")\\b" +                                               // 关键词
    "|\\b(0x[0-9A-Fa-f]+|\\d+)\\b",                                       // 数字
    "g"
  );

  function highlightSnippet(code) {
    let out = "", last = 0, m;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(code))) {
      out += esc(code.slice(last, m.index));
      if (m[1]) out += '<span class="tk-cm">' + esc(m[1]) + "</span>";
      else if (m[2]) out += '<span class="tk-str">' + esc(m[2]) + "</span>";
      else if (m[3]) out += '<span class="tk-kw">' + m[3] + "</span>";
      else if (m[4]) out += '<span class="tk-num">' + m[4] + "</span>";
      last = m.index + m[0].length;
    }
    out += esc(code.slice(last));
    return out;
  }

  const seenLangs = (NG && NG.state().seenLangs) || [];
  const langGrid = document.getElementById("langGrid");
  const filterBar = document.getElementById("langFilter");
  const PRIMARY_EDITORS = ["python", "javascript", "cpp"];

  if (filterBar) {
    filterBar.hidden = true;
    filterBar.replaceChildren();
  }

  function openPrimaryEditor(language) {
    const tab = document.querySelector('.tab[data-pane="' + language + '"]');
    if (tab) tab.click();
    const section = document.getElementById("playground");
    if (section) section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    const area = document.getElementById("ed-" + language);
    if (area) area.focus({ preventScroll: true });
  }

  function renderLangs() {
    langGrid.innerHTML = "";
    LANGS.filter(l => PRIMARY_EDITORS.includes(l.id)).forEach(l => {
      const card = document.createElement("article");
      const seen = seenLangs.indexOf(l.id) >= 0;
      card.className = "lang-card reveal primary-editor-card" + (seen ? " seen" : "");
      card.dataset.lang = l.id;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-pressed", seen ? "true" : "false");
      card.setAttribute("aria-label", "打开 " + l.name + " 主力工作站" + (seen ? " · 已收录" : " · 可收录并获得 XP"));
      card.innerHTML =
        "<header><span class='lang-glyph'>" + l.glyph + "</span><h3>" + l.name +
        "</h3><span class='tag'>" + (l.id === "javascript" ? "隔离运行" : "主力工作站") + "</span></header>" +
        "<p class='lang-quote'>\"" + l.quote + "\"</p>" +
        "<pre class='code-mini'>" + highlightSnippet(l.code) + "</pre>" +
        "<span class='primary-editor-open'>打开独立工作区 →</span>";
      io.observe(card);

      const activate = () => {
        if (!card.classList.contains("seen")) {
          card.classList.add("seen");
          card.setAttribute("aria-pressed", "true");
          card.setAttribute("aria-label", "打开 " + l.name + " 主力工作站 · 已收录");
          if (NG) NG.markLangSeen(l.id);
        }
        openPrimaryEditor(l.id);
      };
      card.addEventListener("click", activate);
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          activate();
        }
      });
      langGrid.appendChild(card);
    });
  }

  renderLangs();

  /* ---------------- 算法神域（含 Lv.3 归并排序） ---------------- */
  const sortCanvas = document.getElementById("sortCanvas");
  const sctx = sortCanvas.getContext("2d");
  const algoSelect = document.getElementById("algoSelect");
  const sizeRange = document.getElementById("sizeRange");
  const speedRange = document.getElementById("speedRange");
  const sizeVal = document.getElementById("sizeVal");
  const speedVal = document.getElementById("speedVal");
  const statCompare = document.getElementById("statCompare");
  const statSwap = document.getElementById("statSwap");
  const algoName = document.getElementById("algoName");
  const algoComplex = document.getElementById("algoComplex");

  const ALGO_INFO = {
    bubble: ["冒泡排序", "O(n²)"],
    insertion: ["插入排序", "O(n²)"],
    selection: ["选择排序", "O(n²)"],
    quick: ["快速排序", "O(n log n)"],
    merge: ["归并排序", "O(n log n)"],
  };

  let data = [], hi = [-1, -1], pivotIdx = -1, running = false, abort = false, finished = false;
  let compares = 0, swaps = 0;

  function resizeSort() {
    sortCanvas.width = sortCanvas.offsetWidth * (window.devicePixelRatio || 1);
    sortCanvas.height = 360 * (window.devicePixelRatio || 1);
    sctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
  }

  function shuffleData() {
    const n = +sizeRange.value;
    data = Array.from({ length: n }, () => 0.08 + Math.random() * 0.92);
    compares = 0; swaps = 0; pivotIdx = -1; hi = [-1, -1];
    updateStats();
    drawSort();
  }

  function updateStats() {
    statCompare.textContent = compares;
    statSwap.textContent = swaps;
    const info = ALGO_INFO[algoSelect.value];
    algoName.textContent = info[0];
    algoComplex.textContent = info[1];
  }

  function drawSort() {
    const w = sortCanvas.offsetWidth, h = 360;
    sctx.clearRect(0, 0, w, h);
    const bw = w / data.length;
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      let color;
      if (i === hi[0] || i === hi[1]) color = "255,209,102";       // 比较 · 金
      else if (i === pivotIdx) color = "255,92,138";               // 写入 · 粉
      else if (v < 0.3) color = "56,225,255";                      // 青
      else if (v < 0.6) color = "124,108,255";                     // 紫
      else color = "150,140,255";                                   // 亮紫
      const bh = v * (h - 34);
      const x = i * bw + 1;
      const y = h - bh;
      const g = sctx.createLinearGradient(0, y, 0, h);
      g.addColorStop(0, "rgba(" + color + ",0.95)");
      g.addColorStop(1, "rgba(" + color + ",0.25)");
      sctx.fillStyle = g;
      sctx.fillRect(x, y, Math.max(1, bw - 2), bh);
    }
  }

  function sleep() {
    return new Promise(r => setTimeout(r, 420 / (+speedRange.value)));
  }

  async function swap(i, j) {
    [data[i], data[j]] = [data[j], data[i]];
    swaps++;
    drawSort();
    await sleep();
  }
  async function cmp(i, j) {
    compares++;
    hi = [i, j];
    drawSort();
    await sleep();
    hi = [-1, -1];
  }

  async function runAlgo() {
    const n = data.length;
    const sel = algoSelect.value;
    finished = false;

    if (sel === "bubble") {
      for (let i = 0; i < n - 1; i++)
        for (let j = 0; j < n - 1 - i; j++) {
          if (abort) return;
          await cmp(j, j + 1);
          if (data[j] > data[j + 1]) await swap(j, j + 1);
        }
    } else if (sel === "insertion") {
      for (let i = 1; i < n; i++) {
        let j = i;
        while (j > 0) {
          if (abort) return;
          await cmp(j - 1, j);
          if (data[j - 1] <= data[j]) break;
          await swap(j - 1, j);
          j--;
        }
      }
    } else if (sel === "selection") {
      for (let i = 0; i < n - 1; i++) {
        let m = i;
        for (let j = i + 1; j < n; j++) {
          if (abort) return;
          await cmp(j, m);
          if (data[j] < data[m]) m = j;
        }
        if (m !== i) await swap(i, m);
      }
    } else if (sel === "merge") {
      async function mergeRange(lo, hi_) {
        if (hi_ - lo < 1 || abort) return;
        const mid = (lo + hi_) >> 1;
        await mergeRange(lo, mid);
        await mergeRange(mid + 1, hi_);
        const tmp = [];
        let i = lo, j = mid + 1;
        while (i <= mid && j <= hi_) {
          if (abort) return;
          await cmp(i, j);
          if (data[i] <= data[j]) tmp.push(data[i++]);
          else tmp.push(data[j++]);
        }
        while (i <= mid) tmp.push(data[i++]);
        while (j <= hi_) tmp.push(data[j++]);
        for (let k = 0; k < tmp.length; k++) {
          if (abort) return;
          data[lo + k] = tmp[k];
          swaps++;
          pivotIdx = lo + k;
          drawSort();
          await sleep();
        }
        pivotIdx = -1;
      }
      await mergeRange(0, n - 1);
    } else { // quick
      async function quick(lo, hi_) {
        if (lo >= hi_ || abort) return;
        pivotIdx = hi_;
        const p = data[hi_];
        let i = lo;
        for (let j = lo; j < hi_; j++) {
          if (abort) return;
          await cmp(j, hi_);
          if (data[j] < p) { if (i !== j) await swap(i, j); i++; }
        }
        await swap(i, hi_);
        pivotIdx = -1;
        await quick(lo, i - 1);
        await quick(i + 1, hi_);
      }
      await quick(0, n - 1);
    }

    hi = [-1, -1];
    drawSort();
    if (!abort) finished = true;
  }

  document.getElementById("algoRun").addEventListener("click", async () => {
    if (running) { abort = true; return; }
    running = true; abort = false;
    document.getElementById("algoRun").textContent = "暂停 ■";
    await runAlgo();
    running = false; abort = false;
    document.getElementById("algoRun").textContent = "推演 ▶";
    updateStats();
    drawSort();
    if (finished && NG) NG.onSortComplete();   // 完整推演 → XP
  });

  document.getElementById("algoShuffle").addEventListener("click", () => {
    abort = true;
    setTimeout(shuffleData, 60);
  });

  sizeRange.addEventListener("input", () => {
    sizeVal.textContent = sizeRange.value;
    abort = true;
    setTimeout(shuffleData, 60);
  });
  speedRange.addEventListener("input", () => {
    speedVal.textContent = "×" + speedRange.value;
  });
  algoSelect.addEventListener("change", updateStats);

  window.addEventListener("resize", () => { resizeSort(); drawSort(); });
  resizeSort();
  shuffleData();
  updateStats();

  /* ---------------- 手动排序挑战 ----------------
     站点原来只有「看算法自动推演」，这里补一个动手版本：点两根柱子交换，排好即胜。
     刻意不发 XP —— 加一个新 XP 来源会牵动整条等阶曲线（见 level.js RANKS 注释），
     而这个小游戏的定位是「再玩一次」的乐子，不是打卡任务。 */
  (function sortDuel() {
    const barsEl = document.getElementById("duelBars");
    if (!barsEl) return;
    const movesEl = document.getElementById("duelMoves");
    const parEl = document.getElementById("duelPar");
    const timeEl = document.getElementById("duelTime");
    const N = 10;
    let arr = [], btns = [], sel = -1, moves = 0, parVal = 0, startT = 0, timer = null, won = false, hiddenAt = 0;

    const sorted = () => arr.every((v, i) => v === i + 1);

    /* 最优步数 = n − 置换环数：长度 k 的环只要 k−1 次交换就能归位 */
    function optimal(a) {
      const seen = new Array(a.length).fill(false);
      let cycles = 0;
      for (let i = 0; i < a.length; i++) {
        if (seen[i]) continue;
        cycles++;
        for (let j = i; !seen[j]; j = a[j] - 1) seen[j] = true;   // 值 v 的目标下标是 v−1
      }
      return a.length - cycles;
    }

    function paint() {
      arr.forEach((v, i) => {
        const b = btns[i];
        b.style.height = (v / N * 100) + "%";
        b.classList.toggle("sel", i === sel);
        b.classList.toggle("win", won);
        b.setAttribute("aria-pressed", i === sel ? "true" : "false");
        b.setAttribute("aria-label", "第 " + (i + 1) + " 根柱子，高度 " + v + (won ? " · 已排好" : ""));
        b.title = "数值 " + v;
      });
    }

    function build() {
      barsEl.innerHTML = "";
      btns = arr.map((v, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "duel-bar";
        b.addEventListener("click", () => onBar(i));
        barsEl.appendChild(b);
        return b;
      });
      paint();   // 按钮不随点击重建，键盘焦点才不会跑掉
    }

    function onBar(i) {
      if (won) return;
      if (!startT) startT = performance.now();   // 计时从第一次动手开始，读文案的时间不算成绩
      if (sel === -1) { sel = i; paint(); return; }
      if (sel === i) { sel = -1; paint(); return; }
      const t = arr[sel]; arr[sel] = arr[i]; arr[i] = t;
      moves++; movesEl.textContent = moves;
      sel = -1; paint();
      if (sorted()) {
        won = true;
        clearInterval(timer);
        paint();
        const sec = ((performance.now() - startT) / 1000).toFixed(1);
        if (NG) NG.msg("🎉 星轨归位！" + moves + " 步（最优 " + parVal + " 步）· " + sec + " 秒");
      }
    }

    function shuffle() {
      arr = Array.from({ length: N }, (_, i) => i + 1);
      do {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
      } while (sorted());
      sel = -1; moves = 0; won = false; parVal = optimal(arr);
      movesEl.textContent = "0";
      parEl.textContent = parVal;
      timeEl.textContent = "0.0s";
      startT = 0;          // 0 = 还没开始计时，等第一次点击（见 onBar）
      hiddenAt = 0;
      clearInterval(timer);
      timer = setInterval(() => {
        if (!won && startT && !document.hidden) timeEl.textContent = ((performance.now() - startT) / 1000).toFixed(1) + "s";
      }, 100);
      build();
    }

    /* 切后台不让时间白涨 —— 与符阵秘境的自动暂停同一原则 */
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hiddenAt = performance.now();
      else if (hiddenAt && startT) { startT += performance.now() - hiddenAt; hiddenAt = 0; }
    });

    document.getElementById("duelReset").addEventListener("click", shuffle);
    shuffle();
  })();

  /* ---------------- 在线编辑器 ---------------- */
  const DEFAULT_HTML = '<div class="moon">夜神</div>\n<p class="motto">代码不眠 · 神游太虚</p>';
  const DEFAULT_CSS = `body {
  margin: 0;
  height: 100vh;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 30% 20%, #1b1f4d, #070818);
  font-family: system-ui, "PingFang SC", sans-serif;
}
.moon {
  font-size: 52px;
  font-weight: 900;
  letter-spacing: 8px;
  background: linear-gradient(120deg, #38e1ff, #7c6cff, #ff5c8a);
  -webkit-background-clip: text;
  color: transparent;
  text-shadow: 0 0 40px rgba(124,108,255,.5);
}
.motto {
  color: #9aa3d0;
  letter-spacing: 4px;
  animation: breathe 2.5s ease-in-out infinite;
}
@keyframes breathe { 50% { opacity: .4; } }`;
  const DEFAULT_JS = `// 试试：在右侧「输出 Console」查看结果
console.log("夜神编辑器已就绪 · 1 + 1 =", 1 + 1);

const motto = document.querySelector('.motto');
const phases = ['代码不眠', '神游太虚', '与星同在', 'Lv.2 守夜人'];
let i = 0;
setInterval(() => {
  i = (i + 1) % phases.length;
  motto.textContent = phases[i];
}, 1500);`;

  const DEFAULT_PYTHON = `class NightGod:
    def __init__(self, soul):
        self.soul = soul

    def compile(self):
        return f"{self.soul} 不眠"

print(NightGod("代码").compile())
`;
  const DEFAULT_CPP = `#include <iostream>
#include <string>

int main() {
    const std::string soul = "代码";
    std::cout << soul << " 不眠\\n";
    return 0;
}
`;

  const EDITOR_CONFIG = {
    python: { key: "yeshen-python", extension: "py", label: "Python", runnable: false },
    javascript: { key: "yeshen-js", extension: "js", label: "JavaScript", runnable: true },
    cpp: { key: "yeshen-cpp", extension: "cpp", label: "C++", runnable: false },
  };
  const editors = {
    python: document.getElementById("ed-python"),
    javascript: document.getElementById("ed-javascript"),
    cpp: document.getElementById("ed-cpp"),
  };
  let activeLanguage = localStorage.getItem("yeshen-active-editor") || "javascript";
  if (!EDITOR_CONFIG[activeLanguage]) activeLanguage = "javascript";
  let preview = document.getElementById("preview");
  const consoleOut = document.getElementById("consoleOut");
  const consolePanel = document.querySelector(".console-panel");
  const runtimeGate = document.getElementById("runtimeGate");
  const runtimeGateTitle = document.getElementById("runtimeGateTitle");
  const runtimeGateText = document.getElementById("runtimeGateText");
  const runtimeStatus = document.getElementById("runtimeStatus");
  const runtimeActions = document.querySelector(".preview-actions");
  const autoRunLabel = document.querySelector(".autorun-toggle");
  const runBtn = document.getElementById("runBtn");
  const stopBtn = document.getElementById("stopBtn");
  const workspaceStatus = document.getElementById("workspaceStatus");

  function setWorkspaceStatus(message, kind) {
    if (!workspaceStatus) return;
    workspaceStatus.textContent = message;
    workspaceStatus.dataset.state = kind || "info";
  }

  function persistWorkspace(showMessage) {
    try {
      Object.keys(EDITOR_CONFIG).forEach(language => {
        localStorage.setItem(EDITOR_CONFIG[language].key, editors[language].value);
      });
      localStorage.setItem("yeshen-active-editor", activeLanguage);
      if (showMessage) setWorkspaceStatus(EDITOR_CONFIG[activeLanguage].label + " 工作区已保存到本机", "success");
      return true;
    } catch (error) {
      if (showMessage) setWorkspaceStatus("本机存储不可用，请导出代码备份", "error");
      return false;
    }
  }

  function loadDefaults() {
    const pythonSample = (LANGS.find(l => l.id === "python") || {}).code || DEFAULT_PYTHON;
    const cppSample = (LANGS.find(l => l.id === "cpp") || {}).code || DEFAULT_CPP;
    editors.python.value = localStorage.getItem("yeshen-python") || pythonSample;
    editors.javascript.value = localStorage.getItem("yeshen-js") || DEFAULT_JS;
    editors.cpp.value = localStorage.getItem("yeshen-cpp") || cppSample;
  }
  loadDefaults();

  /* ---- Console 桥接：iframe 内 console / 报错 / 表达式结果 → 父窗口输出面板 ---- */
  function consoleClear() { if (consoleOut) consoleOut.innerHTML = ""; }

  function consoleAppend(kind, args) {
    if (!consoleOut) return;
    const hint = consoleOut.querySelector(".console-hint");
    if (hint) hint.remove();
    const line = document.createElement("div");
    const isResult = args.length && args[0] === "→";
    line.className = "console-line " + (isResult ? "result" : kind);
    line.textContent = args.join(" ");
    consoleOut.appendChild(line);
    consoleOut.scrollTop = consoleOut.scrollHeight;
  }

  /* ---- 运行看门狗 ----
     eval 是同步的，一次 while(true){} 就再也拿不回 iframe 的主线程，所以事后无法中断，
     只能靠「还在不在回应」来判定。沙箱 iframe 未给 allow-same-origin，属 unique origin，
     Chrome/Safari 会把它分到独立进程，父窗口的事件循环不受阻塞，ping/pong 才测得出对端卡死。
     死循环还可能卡在解析阶段，连一条 postMessage 都来不及送出，所以另加 load 事件兜底 ——
     load 由浏览器进程派发，不看 iframe 主线程的脸色。 */
  let watchdog = 0, awaiting = false, misses = 0, frameDone = true, alive = false, loaded = false, startedAt = 0, retried = false, recovering = false, lastDoc = "";
  const ALIVE_GRACE = 12000;   // 已 load 却没听到 ngAlive：沙箱上下文回收期间不给判死
  const LOAD_GRACE = 6000;     // 连 load 都没提交：文档卡在解析里，按无响应处理
  const MISS_LIMIT = 4;        // 存活之后连丢 4 次心跳才切断，合法的重计算还有余地

  function stopWatchdog() { if (watchdog) { clearInterval(watchdog); watchdog = 0; } }

  // 换新 frame 元素：仍在忙的执行上下文会拖延导航，改 srcdoc 不如换容器
  function swapFrame() {
    const fresh = preview.cloneNode(false);
    fresh.removeAttribute("srcdoc");
    fresh.removeAttribute("src");
    preview.replaceWith(fresh);
    preview = fresh;
  }

  function armDoc(doc) {
    alive = false; loaded = false; awaiting = false; misses = 0;
    startedAt = Date.now();
    preview.onload = () => { loaded = true; };
    preview.srcdoc = doc;
  }

  function startWatchdog() {
    stopWatchdog();
    frameDone = false; retried = false;
    startedAt = Date.now();
    watchdog = setInterval(watchTick, 1000);
  }

  function watchTick() {
    if (frameDone) { stopWatchdog(); return; }
    const waited = Date.now() - startedAt;
    if (alive) {
      if (awaiting && ++misses >= MISS_LIMIT) return killFrame("代码无响应（可能有死循环），已自动切断运行。");
    } else if (!loaded) {
      if (waited < LOAD_GRACE) return;
      /* 连文档都没提交：切断过一次的沙箱进程可能还攥着上一个死循环，导航排在它后面永远不动。
         这种局面换个壳重投一次就能自愈；真正的死循环（没切断过）不重试，免得白跑一轮。 */
      if (recovering && !retried) { retried = true; swapFrame(); armDoc(lastDoc); return; }
      return killFrame("运行卡住了（可能有死循环，或上一次运行仍在回收），已切断。再点一次「运行 ⚡」。");
    } else if (waited >= ALIVE_GRACE) {
      return killFrame("预览没能启动（上一次运行可能仍在回收），已切断。再点一次「运行 ⚡」。");
    }
    awaiting = true;
    try {
      if (preview.contentWindow) preview.contentWindow.postMessage({ ngPing: 1 }, "*");
    } catch (e) { stopWatchdog(); }
  }

  function killFrame(reason) {
    stopWatchdog();
    frameDone = true;
    /* cloneNode 连 srcdoc 一起复制 —— 替身会立刻再去跑那段死循环，
       于是之后每次改 srcdoc 都被它拖住，看起来像「卡死之后再也运行不了」。
       摘掉 srcdoc/src，让替身先停在空白文档，下一次运行才接得进去。 */
    swapFrame();
    alive = false; loaded = false; recovering = true;
    if (reason) consoleAppend("error", ["⚠ " + reason]);
  }

  // 仅接收来自预览 iframe 的消息，避免被其它窗口伪造
  window.addEventListener("message", (e) => {
    if (e.source !== (preview && preview.contentWindow)) return;
    const d = e.data;
    if (!d) return;
    if (d.ngAlive === 1) { alive = true; awaiting = false; misses = 0; recovering = false; return; }
    if (d.ngPong === 1) { awaiting = false; misses = 0; return; }
    if (d.ngDone === 1) { frameDone = true; stopWatchdog(); return; }
    if (d.ngConsole === true) consoleAppend(d.kind || "log", Array.isArray(d.args) ? d.args : []);
  });

  const clearBtn = document.getElementById("consoleClear");
  if (clearBtn) clearBtn.addEventListener("click", consoleClear);

  /* 注入 iframe <head>：劫持 console + 捕获全局错误，postMessage 回传父窗口 */
  const CONSOLE_BRIDGE =
    "<script>(function(){" +
    /* 一进场就自报存活：父窗口由此区分「还没加载完」与「加载完但卡在循环里」 */
    "try{parent.postMessage({ngAlive:1},'*');}catch(x){}" +
    "function fmt(v){if(v===null)return'null';if(v===undefined)return'undefined';" +
    "var t=typeof v;if(t==='string')return v;if(t==='number'||t==='boolean')return String(v);" +
    "if(t==='bigint')return v.toString()+'n';if(t==='function')return v.toString();" +
    "if(v instanceof Error){return v.stack||(v.name+': '+(v.message||''));}" +
    "try{return JSON.stringify(v);}catch(e){return String(v);}}" +
    "function send(kind){var a=Array.prototype.slice.call(arguments,1);" +
    "try{parent.postMessage({ngConsole:true,kind:kind,args:a.map(fmt)},'*');}catch(e){}}" +
    "['log','info','warn','error'].forEach(function(k){" +
    "var o=console[k]?console[k].bind(console):function(){};" +
    "console[k]=function(){send.apply(null,[k].concat(Array.prototype.slice.call(arguments)));" +
    "try{o.apply(null,arguments);}catch(e){}};});" +
    "window.addEventListener('error',function(e){send('error',(e.error&&e.error.stack)?e.error.stack:((e.message||'Error')+(e.filename?' @'+e.filename+':'+e.lineno+':'+e.colno:'')));});" +
    "window.addEventListener('unhandledrejection',function(e){send('error','Unhandled rejection: '+(e.reason&&e.reason.stack?e.reason.stack:String(e.reason)));});" +
    /* 看门狗心跳：主线程被占住时这条回调排不上队，父窗口据此判定卡死 */
    "window.addEventListener('message',function(e){if(e.data&&e.data.ngPing===1){try{parent.postMessage({ngPong:1},'*');}catch(x){}}});" +
    "})();<\/script>";

  /* iframe 运行器：取 text/plain 脚本的 textContent，eval 以捕获完成值（裸表达式 1+1 → 2） */
  const USER_RUNNER =
    "<script>(function(){" +
    "var el=document.getElementById('ng-user-code');" +
    "if(!el)return;" +
    "try{var __res=eval(el.textContent);" +
    "if(typeof __res!=='undefined'){console.log('→',__res);}}" +
    "catch(e){console.error(e);}" +
    "try{parent.postMessage({ngDone:1},'*');}catch(e){}" +
    "})();<\/script>";

  /* 将任意文本安全放进 <script type="text/plain">：原始文本元素不解码实体，不能转义 &lt;/&gt;
     （否则 =>、< 比较符等会变成非法代码），只需防止 </script> 提前闭合与 <!-- 开注释歧义 */
  function safeRawScript(s) {
    return s.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
  }

  function run(award) {
    if (activeLanguage !== "javascript") {
      setWorkspaceStatus(EDITOR_CONFIG[activeLanguage].label + " 在线执行需先接入安全运行服务；当前可编辑、保存和导出。", "warning");
      return;
    }
    persistWorkspace(false);
    consoleClear();
    const doc = "<!DOCTYPE html><html><head><meta charset='utf-8'>" +
      "<meta name='viewport' content='width=device-width,initial-scale=1'>" +
      CONSOLE_BRIDGE +
      "<style>" + DEFAULT_CSS.replace(/<\/(style)/gi, "<\\/$1") + "</style></head><body>" +
      DEFAULT_HTML.replace(/<\/(script)/gi, "<\\/$1") +
      "<script type=\"text/plain\" id=\"ng-user-code\">" + safeRawScript(editors.javascript.value) + "<\\/script>" +
      USER_RUNNER +
      "</body></html>";
    lastDoc = doc;
    armDoc(doc);
    startWatchdog();
    if (award && NG) NG.onRun();
    setWorkspaceStatus("JavaScript 已提交到隔离预览环境", "success");
  }

  runBtn.addEventListener("click", () => run(true));
  if (stopBtn) stopBtn.addEventListener("click", () => {
    killFrame("已手动停止运行 · 点「运行 JavaScript」重新执行。");
    if (NG) NG.msg("运行已停止 ■");
  });

  const saveWorkspaceBtn = document.getElementById("saveWorkspaceBtn");
  if (saveWorkspaceBtn) saveWorkspaceBtn.addEventListener("click", () => persistWorkspace(true));

  const exportWorkspaceBtn = document.getElementById("exportWorkspaceBtn");
  if (exportWorkspaceBtn) exportWorkspaceBtn.addEventListener("click", () => {
    persistWorkspace(false);
    const config = EDITOR_CONFIG[activeLanguage];
    const blob = new Blob([editors[activeLanguage].value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nocturne-" + activeLanguage + "." + config.extension;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setWorkspaceStatus(config.label + " 代码已导出", "success");
  });

  /* ---- 自动运行只适用于 JavaScript；Python/C++ 的输入只触发本机自动保存 ---- */
  const autoRunEl = document.getElementById("autoRun");
  const AUTO_RUN_KEY = "yeshen-autorun";
  let autoRunTimer = null;

  function scheduleAutoRun() {
    persistWorkspace(false);
    if (activeLanguage !== "javascript" || !autoRunEl || !autoRunEl.checked) return;
    clearTimeout(autoRunTimer);
    autoRunTimer = setTimeout(() => run(false), 600);
  }

  function tabInsert(e) {
    if (e.key === "Tab") {
      e.preventDefault();
      const t = e.target;
      const start = t.selectionStart, end = t.selectionEnd;
      t.value = t.value.slice(0, start) + "  " + t.value.slice(end);
      t.selectionStart = t.selectionEnd = start + 2;
      persistWorkspace(false);
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (activeLanguage === "javascript") run(true);
      else setWorkspaceStatus(EDITOR_CONFIG[activeLanguage].label + " 尚未接入安全在线执行；代码已保存在本机。", "warning");
    }
  }

  function setActiveWorkspace(language, runPreview) {
    if (!EDITOR_CONFIG[language]) return;
    const previous = activeLanguage;
    if (previous === "javascript" && language !== "javascript") {
      clearTimeout(autoRunTimer);
      /* 即使代码已发送 ngDone，页面脚本仍可能保留 setInterval / 事件监听；
         切离 JS 工作区时换掉整个 iframe，确保后台任务也一并终止。 */
      stopWatchdog();
      frameDone = true;
      swapFrame();
      alive = false;
      loaded = false;
      recovering = false;
    }
    activeLanguage = language;
    try { localStorage.setItem("yeshen-active-editor", language); } catch (e) {}

    document.querySelectorAll(".tab[data-pane]").forEach(tab => {
      const active = tab.dataset.pane === language;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    Object.keys(editors).forEach(key => {
      editors[key].classList.toggle("hidden", key !== language);
    });

    const isRunnable = EDITOR_CONFIG[language].runnable;
    if (runtimeGate) runtimeGate.hidden = isRunnable;
    if (preview) preview.hidden = !isRunnable;
    if (consolePanel) consolePanel.hidden = !isRunnable;
    if (autoRunLabel) autoRunLabel.hidden = !isRunnable;
    if (runBtn) runBtn.hidden = !isRunnable;
    if (stopBtn) stopBtn.hidden = !isRunnable;

    if (runtimeStatus) runtimeStatus.textContent = isRunnable ? "JS 沙箱就绪" : "运行服务待接入";
    if (!isRunnable) {
      if (runtimeGateTitle) runtimeGateTitle.textContent = EDITOR_CONFIG[language].label + " · 安全运行环境待接入";
      if (runtimeGateText) runtimeGateText.textContent =
        language === "python"
          ? "Python 工作区已开放编辑、本机自动保存、手动保存和 .py 导出。接入受限 Python 执行服务并完成超时、内存、CPU、网络隔离测试后，才会开放在线运行。"
          : "C++ 工作区已开放编辑、本机自动保存、手动保存和 .cpp 导出。接入受限编译执行服务并完成 CPU、内存、超时、输出与进程清理测试后，才会开放在线运行。";
      setWorkspaceStatus(EDITOR_CONFIG[language].label + " 工作区：编辑 / 保存 / 导出可用，在线运行待安全服务接入", "warning");
    } else {
      setWorkspaceStatus("JavaScript 工作区：隔离 iframe 运行可用；代码独立保存", "success");
      if (runPreview) run(false);
    }
  }

  Object.keys(editors).forEach(language => {
    editors[language].addEventListener("input", scheduleAutoRun);
    editors[language].addEventListener("keydown", tabInsert);
  });

  if (autoRunEl) {
    autoRunEl.checked = localStorage.getItem(AUTO_RUN_KEY) === "1";
    autoRunEl.addEventListener("change", () => {
      localStorage.setItem(AUTO_RUN_KEY, autoRunEl.checked ? "1" : "0");
      clearTimeout(autoRunTimer);
      if (autoRunEl.checked && activeLanguage === "javascript") run(false);
    });
  }

  document.querySelectorAll(".tab[data-pane]").forEach(tab => {
    tab.addEventListener("click", () => setActiveWorkspace(tab.dataset.pane, true));
  });

  window.addEventListener("beforeunload", () => persistWorkspace(false));
  setActiveWorkspace(activeLanguage, activeLanguage === "javascript");
   // 初次渲染不计 XP

  /* ---------------- 滚动浮现 ---------------- */
  document.querySelectorAll(".section-head, .lang-card, .road, .algo-lab, .editor-wrap, .about-card, .quiz-lab, .rank-road, .badge-wall, .xp-sources, .gh-entry, .comm-panel, .rune-card")
    .forEach(el => el.classList.add("reveal"));
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

})();
