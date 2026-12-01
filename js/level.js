/* ============================================================
   夜神 NOCTURNE·DEV — 等阶 · XP · 成就 · 签到 奖励系统
   ============================================================ */
window.NG = (function () {
  "use strict";

  const KEY = "yeshen-profile-v2";

  /* ---- 10 阶等阶 ----
     规则：Lv.1→Lv.2 维持 60 XP；自 Lv.3 起，每一等所需累计经验为前一等的 10 倍。
     阈值显式写入，避免除法/平均造成数量级偏差。 */
  const RANKS = [
    { lv: 1,  name: "微光学徒",   en: "SPARK NOVICE",     xp: 0,           reward: "初入夜境，星图已启" },
    { lv: 2,  name: "守夜人",     en: "NIGHT WATCHER",    xp: 60,          reward: "解锁编辑器「月白」主题" },
    { lv: 3,  name: "星轨行者",   en: "STAR WALKER",      xp: 600,         reward: "解锁算法「归并排序」" },
    { lv: 4,  name: "月印法师",   en: "MOON MAGE",        xp: 6000,        reward: "解锁试炼「高阶题库」" },
    { lv: 5,  name: "夜航家",     en: "NIGHT VOYAGER",    xp: 60000,       reward: "解锁星空「流星加成」" },
    { lv: 6,  name: "深夜术士",   en: "MIDNIGHT WARLOCK", xp: 600000,      reward: "获得尊贵称号 · 金纹徽记" },
    { lv: 7,  name: "星辰锻造师", en: "STAR SMITH",       xp: 6000000,     reward: "解锁全站「夜神之辉」金光" },
    { lv: 8,  name: "夜神眷者",   en: "CHOSEN ONE",       xp: 60000000,    reward: "试炼答题加成 +50%" },
    { lv: 9,  name: "夜刃半神",   en: "NIGHTBLADE",       xp: 600000000,   reward: "解锁星空「星轨密度」" },
    { lv: 10, name: "夜神",       en: "GOD OF NIGHT",     xp: 6000000000,  reward: "开启「夜神模式」金身" },
  ];

  /* ---- 12 枚成就 ---- */
  const ACHS = [
    { id: "first-run",    icon: "🌓", name: "初次显形", desc: "首次运行在线编辑器",       xp: 30 },
    { id: "first-sort",   icon: "🌀", name: "推演者",   desc: "完整观看一次排序推演",     xp: 30 },
    { id: "lang-6",       icon: "📚", name: "博览群言", desc: "查看 6 种语言图鉴",       xp: 30 },
    { id: "lang-all",     icon: "🏛️", name: "语言大师", desc: "查看全部 28 种语言图鉴",  xp: 80 },
    { id: "first-checkin",icon: "🌙", name: "每日修行", desc: "完成首次签到",           xp: 30 },
    { id: "streak-7",     icon: "🔥", name: "坚持七夜", desc: "连续签到 7 天",          xp: 100 },
    { id: "visit-7",      icon: "🌕", name: "七夜相伴", desc: "累计访问网站 7 天",      xp: 80 },
    { id: "quiz-done",    icon: "⚔️", name: "试炼者",   desc: "完成一局夜神试炼",       xp: 30 },
    { id: "quiz-smart",   icon: "🧠", name: "智者",     desc: "单局试炼答对 ≥ 8 题",    xp: 60 },
    { id: "daily-100",    icon: "💫", name: "不眠之夜", desc: "单日获得 5 XP",         xp: 50 },
    { id: "lv5",          icon: "🌟", name: "传说开始", desc: "达到 Lv.5 夜航家",       xp: 100 },
    { id: "lv10",         icon: "👑", name: "夜神亲临", desc: "达到 Lv.10 夜神",         xp: 300 },
  ];

  /* 单次行动获取的经验：随机落在 [0.1, 0.9]，保留两位小数，避免浮点长尾 */
  function randXP() { return +(0.1 + Math.random() * 0.8).toFixed(2); }

  /* 显示格式化：大数去小数并加千分位，小数保留两位 */
  function fmt(n) {
    n = +n;
    if (!isFinite(n)) return "0";
    return n >= 1000 ? Math.round(n).toLocaleString() : n.toFixed(2);
  }

  /* ---- 状态 ---- */
  let S = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return {
      xp: 0, visitDays: 0, lastVisit: "", lastCheckIn: "", streak: 0,
      seenLangs: [], runs: 0, dailyRuns: 0, dailyRunDate: "",
      sorts: 0, dailySorts: 0, dailySortDate: "",
      quizzes: 0, quizCorrect: 0, quizQuestions: 0, bestQuiz: 0,
      dailyXp: 0, dailyXpDate: "", ach: [],
    };
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function yesterday() { return new Date(Date.now() - 86400000).toISOString().slice(0, 10); }

  function ensureDay() {
    const t = today();
    if (S.dailyXpDate !== t)   { S.dailyXpDate = t; S.dailyXp = 0; }
    if (S.dailyRunDate !== t)   { S.dailyRunDate = t; S.dailyRuns = 0; }
    if (S.dailySortDate !== t)  { S.dailySortDate = t; S.dailySorts = 0; }
  }

  function rankOf(xp) {
    let cur = RANKS[0];
    for (const r of RANKS) if (xp >= r.xp) cur = r;
    return { cur: cur, next: RANKS[cur.lv] || null };
  }
  function getLevel() { return rankOf(S.xp).cur.lv; }

  /* ---- Toast ---- */
  function toast(html, kind) {
    const wrap = document.getElementById("toasts");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = "toast " + (kind || "xp");
    el.innerHTML = html;
    wrap.appendChild(el);
    setTimeout(() => el.classList.add("show"), 20);
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 450); }, 3800);
  }
  function msg(text) { toast("<b>" + text + "</b>", "level"); }

  /* ---- 成就 ---- */
  function hasAch(id) { return S.ach.indexOf(id) >= 0; }

  function grantAch(id) {
    if (hasAch(id)) return;
    const a = ACHS.filter(x => x.id === id)[0];
    if (!a) return;
    S.ach.push(id);
    addXP(a.xp);
    toast('<i class="ach-ico">' + a.icon + "</i><b>成就达成 · " + a.name + "</b><span>" + a.desc + " · +" + a.xp + " XP</span>", "ach");
    checkAllAch();
    save(); renderAll();
  }

  function checkAllAch() {
    if (S.runs >= 1) grantAch("first-run");
    if (S.sorts >= 1) grantAch("first-sort");
    if (S.seenLangs.length >= 6) grantAch("lang-6");
    if (window.LANGS && S.seenLangs.length >= window.LANGS.length) grantAch("lang-all");
    if (S.streak >= 1) grantAch("first-checkin");
    if (S.streak >= 7) grantAch("streak-7");
    if (S.visitDays >= 7) grantAch("visit-7");
    if (S.quizzes >= 1) grantAch("quiz-done");
    if (S.dailyXp >= 5) grantAch("daily-100");
    const lv = getLevel();
    if (lv >= 5) grantAch("lv5");
    if (lv >= 10) grantAch("lv10");
  }

  /* ---- XP 核心 ---- */
  function addXP(n) {
    const before = getLevel();
    S.xp = +(S.xp + n).toFixed(2);
    ensureDay();
    S.dailyXp = +(S.dailyXp + n).toFixed(2);
    const cur = getLevel();
    if (cur > before) levelUp(cur);
    applyUnlocks();
    return cur > before;
  }

  function awardXP(n, reason) {
    addXP(n);
    toast("<b>+" + fmt(n) + " XP</b><span>" + reason + "</span>", "xp");
    checkAllAch();
    save(); renderAll();
  }

  /* ---- 弹窗（原生 <dialog>：自带 Esc 关闭、焦点圈定、aria 语义） ---- */
  function openModal(el) {
    if (!el) return;
    if (typeof el.showModal === "function") {
      if (!el.open) el.showModal();
    } else {
      el.classList.add("open");   // 极旧浏览器兜底
    }
  }
  function closeModal(el) {
    if (!el) return;
    if (typeof el.close === "function" && el.open) el.close();
    el.classList.remove("open");
  }

  /* ---- 升阶 ---- */
  function levelUp(lv) {
    const r = RANKS[lv - 1];
    toast("<b>升阶！Lv." + lv + " · " + r.name + "</b><span>" + r.reward + "</span>", "level");
    const m = document.getElementById("levelupModal");
    if (!m) return;
    document.getElementById("luLv").textContent = "Lv." + lv;
    document.getElementById("luName").textContent = r.name;
    document.getElementById("luEn").textContent = r.en;
    document.getElementById("luReward").textContent = "解锁 · " + r.reward;
    openModal(m);
  }

  /* ---- 等级解锁应用 ---- */
  function applyUnlocks() {
    const lv = getLevel();
    document.body.classList.toggle("editor-light", lv >= 2);
    document.body.classList.toggle("gold-glow", lv >= 7);
    document.body.classList.toggle("god-mode", lv >= 10);

    const mergeOpt = document.querySelector('#algoSelect option[value="merge"]');
    if (mergeOpt) {
      const locked = lv < 3;
      mergeOpt.disabled = locked;
      mergeOpt.textContent = locked ? "🔒 归并排序 · Lv.3 解锁" : "归并排序 · Merge";
    }
    const advTab = document.getElementById("quizTabAdv");
    if (advTab) advTab.classList.toggle("locked", lv < 4);
  }

  /* ---- 事件入口（供 main.js / quiz.js 调用） ---- */
  function onRun() {
    ensureDay();
    if (S.dailyRuns >= 5) return;           // 每日 5 次封顶
    S.dailyRuns++; S.runs++;
    awardXP(randXP(), "运行代码");
  }

  function onSortComplete() {
    ensureDay();
    if (S.dailySorts >= 5) return;
    S.dailySorts++; S.sorts++;
    awardXP(randXP(), "完成推演");
  }

  function markLangSeen(id) {
    if (S.seenLangs.indexOf(id) >= 0) return;
    S.seenLangs.push(id);
    const lang = (window.LANGS || []).filter(l => l.id === id)[0];
    awardXP(randXP(), "图鉴 · " + (lang ? lang.name : id));
  }

  function onQuizCorrect() {
    S.quizQuestions++; S.quizCorrect++;
    const base = randXP();
    // Lv.8 夜神眷者：答题 +50% 加成，封顶 0.9 以遵守单次经验区间
    const n = getLevel() >= 8 ? Math.min(0.9, +(base * 1.5).toFixed(2)) : base;
    awardXP(n, "试炼答对");
    return n;
  }

  function onQuizDone(correct) {
    S.quizzes++;
    if (correct > S.bestQuiz) S.bestQuiz = correct;
    if (correct >= 8) grantAch("quiz-smart");
    const n = randXP();
    awardXP(n, "完成试炼");
    return n;
  }

  /* ---- 签到 ---- */
  function checkIn() {
    const t = today();
    if (S.lastCheckIn === t) return;
    S.streak = (S.lastCheckIn === yesterday()) ? S.streak + 1 : 1;
    S.lastCheckIn = t;
    const base = randXP();
    const bonus = Math.min(S.streak - 1, 5) * 0.5;   // 连签每夜 +0.5，封顶 +2.5
    const total = +(base + bonus).toFixed(2);
    awardXP(total, bonus ? "每日签到 · 连签 ×" + S.streak : "每日签到");
    toast("<b>连续签到 " + S.streak + " 夜 🔥</b>", "level");
    renderCheckIn();
  }

  /* ---- 渲染 ---- */
  function renderChip() {
    const { cur, next } = rankOf(S.xp);
    const chipLv = document.getElementById("chipLv");
    if (!chipLv) return;
    chipLv.textContent = "Lv." + cur.lv;
    document.getElementById("chipName").textContent = cur.name;
    const fill = document.getElementById("chipFill");
    const txt = document.getElementById("chipXp");
    if (next) {
      const pct = Math.max(0, Math.min(100, Math.round((S.xp - cur.xp) / (next.xp - cur.xp) * 100)));
      fill.style.width = pct + "%";
      txt.textContent = fmt(S.xp) + " / " + fmt(next.xp);
    } else {
      fill.style.width = "100%";
      txt.textContent = fmt(S.xp) + " · MAX";
    }
  }

  function renderCheckIn() {
    const btn = document.getElementById("checkinBtn");
    if (!btn) return;
    const done = S.lastCheckIn === today();
    btn.textContent = done ? "✓ 已签到" : "🌙 签到";
    btn.classList.toggle("done", done);
    btn.title = done ? ("连续签到 " + S.streak + " 夜") : "每日签到 · 随机 XP";
  }

  function renderRankRoad() {
    const road = document.getElementById("rankRoad");
    if (!road) return;
    const curLv = getLevel();
    road.innerHTML = "";
    RANKS.forEach(r => {
      const step = document.createElement("div");
      const state = r.lv < curLv ? "done" : (r.lv === curLv ? "now" : "future");
      step.className = "rank-step " + state;
      step.innerHTML =
        '<div class="rank-no">' + (r.lv === 10 ? "★" : "Lv." + r.lv) + "</div>" +
        '<div class="rank-info"><h4>' + r.name + ' <em>' + r.en + "</em></h4>" +
        '<p>' + r.xp.toLocaleString() + " XP</p></div>" +
        '<div class="rank-reward">' + (r.lv <= curLv ? "" : "🔒 ") + r.reward + "</div>";
      road.appendChild(step);
    });
  }

  function badgeNode(a, earned) {
    const d = document.createElement("div");
    d.className = "badge " + (earned ? "earned" : "locked");
    d.innerHTML = '<i class="ach-ico">' + a.icon + "</i><b>" + a.name + "</b><span>" + a.desc + "</span>";
    d.title = earned ? "已达成 · +" + a.xp + " XP" : "未解锁 · +" + a.xp + " XP";
    return d;
  }

  function renderBadgeWall() {
    const wall = document.getElementById("badgeWall");
    if (!wall) return;
    wall.innerHTML = "";
    ACHS.forEach(a => wall.appendChild(badgeNode(a, hasAch(a.id))));
  }

  function renderProfile() {
    const p = document.getElementById("profileModal");
    if (!p) return;
    const { cur, next } = rankOf(S.xp);
    document.getElementById("pLv").textContent = "Lv." + cur.lv;
    document.getElementById("pName").textContent = cur.name;
    document.getElementById("pEn").textContent = cur.en;
    const bar = document.getElementById("pBar");
    const txt = document.getElementById("pXp");
    if (next) {
      bar.style.width = Math.max(0, Math.min(100, Math.round((S.xp - cur.xp) / (next.xp - cur.xp) * 100))) + "%";
      txt.textContent = fmt(S.xp) + " / " + fmt(next.xp) + " XP · 距 Lv." + next.lv + " 还差 " + fmt(next.xp - S.xp);
    } else {
      bar.style.width = "100%";
      txt.textContent = fmt(S.xp) + " XP · 已至夜神之巅";
    }
    const acc = S.quizQuestions ? Math.round(S.quizCorrect / S.quizQuestions * 100) : 0;
    document.getElementById("sRuns").textContent = S.runs;
    document.getElementById("sSorts").textContent = S.sorts;
    document.getElementById("sQuizzes").textContent = S.quizzes;
    document.getElementById("sCorrect").textContent = acc + "%";
    document.getElementById("sStreak").textContent = S.streak;
    document.getElementById("sVisits").textContent = S.visitDays;
    document.getElementById("sLangs").textContent = S.seenLangs.length + "/" + (window.LANGS ? window.LANGS.length : 28);
    document.getElementById("sXp").textContent = fmt(S.xp);
    document.getElementById("badgeCount").textContent = S.ach.length + " / " + ACHS.length;

    const grid = document.getElementById("pBadges");
    grid.innerHTML = "";
    ACHS.forEach(a => grid.appendChild(badgeNode(a, hasAch(a.id))));
  }

  function renderAll() {
    renderChip();
    renderCheckIn();
    renderRankRoad();
    renderBadgeWall();
    renderProfile();
  }

  /* ---- 重置 ---- */
  function resetAll() {
    if (!window.confirm("确定重置全部修行进度？等级、XP 与成就将清空且不可恢复！")) return;
    if (!window.confirm("再次确认：真的要放弃当前修行吗？")) return;
    localStorage.removeItem(KEY);
    location.reload();
  }

  /* ---- 初始化 ---- */
  function init() {
    ensureDay();
    if (S.lastVisit !== today()) {
      S.visitDays++;
      S.lastVisit = today();
      save();
      awardXP(randXP(), "归返夜境");
    }
    applyUnlocks();
    renderAll();

    /* ---- 弹窗开关见模块顶层 openModal / closeModal ---- */
    const chip = document.getElementById("levelChip");
    if (chip) chip.addEventListener("click", () => openModal(document.getElementById("profileModal")));
    const ci = document.getElementById("checkinBtn");
    if (ci) ci.addEventListener("click", checkIn);

    document.querySelectorAll("[data-close]").forEach(b =>
      b.addEventListener("click", () => closeModal(b.closest("dialog, .modal-overlay")))
    );
    // 点击遮罩空白处关闭（dialog 本体铺满视口，需判定点在卡片之外）
    document.querySelectorAll("dialog.modal-overlay").forEach(m =>
      m.addEventListener("click", e => { if (e.target === m) closeModal(m); })
    );
    const rb = document.getElementById("resetBtn");
    if (rb) rb.addEventListener("click", resetAll);
  }

  init();

  return {
    state: () => S,
    getLevel: getLevel,
    awardXP: awardXP,
    msg: msg,
    checkIn: checkIn,
    onRun: onRun,
    onSortComplete: onSortComplete,
    markLangSeen: markLangSeen,
    onQuizCorrect: onQuizCorrect,
    onQuizDone: onQuizDone,
  };
})();
