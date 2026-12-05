/* ============================================================
   夜神 NOCTURNE·DEV — 等阶 · XP · 成就 · 签到 奖励系统
   ============================================================ */
window.NG = (function () {
  "use strict";

  const KEY = "yeshen-profile-v2";

  /* ---- 10 阶等阶 ----
     阈值按「3 年长跑」反推。一夜 XP 用 scripts/verify/node/xp-night.js 量，不拍脑袋：
     口径 = 归返1 + 签到1 + 每日一题1 + 运行3 + 推演2 + 图鉴2 + 一局 10 问试炼（含结算），
     成就算作一次性收益不计入 → 一夜约 43~63 XP，中位 52。
     由此 Lv.3 约 5 天、Lv.4 约 12 天、Lv.10 约 770 天（2.1 年），三年线内可达。
     2026-12-02：试炼答对由 randXP(2,4)×连击倍率×Lv.8 加成 改为固定 1 XP，
     一夜量级从 76 降到 52，Lv.10 从约 1.4 年回到约 2.1 年（反而更贴近本注释的目标）。
     旧曲线自 Lv.3 起每阶 ×10，Lv.5 需 8 年、Lv.10 需百万年，Lv.3/Lv.4 的内容解锁形同虚设。 */
  const RANKS = [
    { lv: 1,  name: "微光学徒",   en: "SPARK NOVICE",     xp: 0,      reward: "初入夜境，星图已启" },
    { lv: 2,  name: "守夜人",     en: "NIGHT WATCHER",    xp: 60,     reward: "解锁编辑器「护眼」配色" },
    { lv: 3,  name: "星轨行者",   en: "STAR WALKER",      xp: 220,    reward: "解锁算法「归并排序」" },
    { lv: 4,  name: "月印法师",   en: "MOON MAGE",        xp: 600,    reward: "解锁试炼「高阶题库」" },
    { lv: 5,  name: "夜航家",     en: "NIGHT VOYAGER",    xp: 1500,   reward: "解锁星空「流星加成」" },
    { lv: 6,  name: "深夜术士",   en: "MIDNIGHT WARLOCK", xp: 3200,   reward: "获得尊贵称号 · 金纹徽记" },
    { lv: 7,  name: "星辰锻造师", en: "STAR SMITH",       xp: 6500,   reward: "解锁全站「夜神之辉」金光" },
    { lv: 8,  name: "夜神眷者",   en: "CHOSEN ONE",       xp: 12000,  reward: "称号晋位「夜神眷者」" },
    { lv: 9,  name: "夜刃半神",   en: "NIGHTBLADE",       xp: 22000,  reward: "解锁星空「星轨密度」" },
    { lv: 10, name: "夜神",       en: "GOD OF NIGHT",     xp: 40000,  reward: "开启「夜神模式」金身" },
  ];

  /* ---- 18 枚既有成就 + 3 枚隐藏成就 + 1 组组合羁绊 ---- */
  const ACHS = [
    { id: "first-run",    icon: "🌓", name: "初次显形", desc: "首次运行在线编辑器",       xp: 30 },
    { id: "first-sort",   icon: "🌀", name: "推演者",   desc: "完整观看一次排序推演",     xp: 30 },
    { id: "lang-6",       icon: "📚", name: "博览群言", desc: "查看 6 种语言图鉴",       xp: 30 },
    { id: "lang-all",     icon: "🏛️", name: "语言大师", desc: "查看全部 28 种语言图鉴",  xp: 80 },
    { id: "first-checkin",icon: "🌙", name: "每日修行", desc: "完成首次签到",           xp: 30 },
    { id: "streak-7",     icon: "🔥", name: "坚持七夜", desc: "连续签到 7 天",          xp: 150 },
    { id: "visit-7",      icon: "🌕", name: "七夜相伴", desc: "累计访问网站 7 天",      xp: 80 },
    { id: "quiz-done",    icon: "⚔️", name: "试炼者",   desc: "完成一局夜神试炼",       xp: 30 },
    { id: "quiz-smart",   icon: "🧠", name: "智者",     desc: "单局试炼答对 ≥ 8 题",    xp: 60 },
    { id: "combo-8",      icon: "⚡", name: "星火燎原", desc: "单局试炼连击 ≥ 8",       xp: 80 },
    { id: "daily-one",    icon: "🗁", name: "今日之课", desc: "答对第一道每日一题",       xp: 30 },
    { id: "daily-7",      icon: "📅", name: "星轨不息", desc: "连续 7 日完成每日一题",   xp: 150 },
    { id: "daily-60",     icon: "💫", name: "不眠之夜", desc: "单日获得 60 XP",         xp: 50 },
    { id: "lv5",          icon: "🌟", name: "传说开始", desc: "达到 Lv.5 夜航家",       xp: 200 },
    { id: "lv10",         icon: "👑", name: "夜神亲临", desc: "达到 Lv.10 夜神",         xp: 1000 },
    /* 贡献徽章：由共建者名录里真实合并过的条目结算，本机改不出进度 */
    { id: "gh-code",      icon: "🛠️", name: "开源之神", desc: "代码 PR 被合并进本站",   xp: 200 },
    { id: "gh-lang",      icon: "📜", name: "语言使者", desc: "投稿的语言图鉴被收录",     xp: 120 },
    { id: "gh-bug",       icon: "🐛", name: "Bug 猎手", desc: "提交的 Bug 修复被合并",    xp: 120 },
    /* 隐藏成就：未达成前只显示剪影与谜语，不公开具体条件 */
    { id: "night-owl",    icon: "🌌", name: "守夜人",     desc: "在最深的夜色里留下代码", xp: 90, hidden: true, riddle: "星辰最稀薄时，仍有微光在键盘间游走。" },
    { id: "boss-hunter",  icon: "🐉", name: "星兽猎手",   desc: "击败三只星兽 Boss",      xp: 120, hidden: true, riddle: "三枚兽印归于一处，沉睡的徽记才会显形。" },
    { id: "perfect-trial",icon: "💎", name: "无瑕天问",   desc: "一轮三关试炼全数答对",   xp: 150, hidden: true, riddle: "十五道天问，不留一处错漏。" },
    { id: "trial-bond",   icon: "🔱", name: "试炼三元",   desc: "集齐试炼者、智者与星火燎原，获得称号「试炼共鸣者」", xp: 100, title: "试炼共鸣者" },
  ];

  const RARITY = {
    "first-run":"common", "first-sort":"common", "lang-6":"common", "first-checkin":"common",
    "quiz-done":"common", "daily-one":"common",
    "streak-7":"rare", "visit-7":"rare", "quiz-smart":"rare", "combo-8":"rare",
    "daily-7":"rare", "gh-lang":"rare", "gh-bug":"rare",
    "lang-all":"epic", "daily-60":"epic", "lv5":"epic", "gh-code":"epic",
    "night-owl":"epic", "trial-bond":"epic",
    "lv10":"legendary", "boss-hunter":"legendary", "perfect-trial":"legendary",
  };
  const RARITY_LABEL = { common:"普通", rare:"稀有", epic:"史诗", legendary:"传说" };
  const LOCKED_HINTS = {
    "first-run":"让作品第一次在星幕中显形。",
    "first-sort":"看懂秩序如何从混沌中浮现。",
    "lang-6":"多听几种语言的声音。",
    "lang-all":"二十八道语言之门，尽在一念之间。",
    "first-checkin":"今夜，先为自己留一盏灯。",
    "streak-7":"七夜相续，月轮自圆。",
    "visit-7":"七次归来，星轨记住你的脚步。",
    "quiz-done":"接受一次夜神降下的天问。",
    "quiz-smart":"答案不止正确，还要理解。",
    "combo-8":"让正确的回响连续八次。",
    "daily-one":"每日一问，今日先行。",
    "daily-7":"七日题签，连成星河。",
    "daily-60":"一夜积星，达到某个刻度。",
    "lv5":"越过第五重星阶。",
    "lv10":"抵达夜境尽头。",
    "gh-code":"让一段代码被正式收录。",
    "gh-lang":"让一门语言在图鉴中有名。",
    "gh-bug":"为夜神找出一处暗处的虫。",
    "trial-bond":"三枚试炼徽记共鸣，称号自现。"
  };
  ACHS.forEach(a => { a.rarity = RARITY[a.id] || "common"; });

  /* 名录里的投稿类型 → 对应徽章；idea / content 类不设徽章，避免为刷 XP 造条目 */
  const CONTRIB_BADGE = { code: "gh-code", language: "gh-lang", bug: "gh-bug" };

  /* 单次行动经验：整数区间由各来源指定，便于按 RANKS 注释的节奏核算 */
  function randXP(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }

  /* 显示格式化：整数 + 千分位 */
  function fmt(n) {
    n = Math.round(+n);
    return isFinite(n) ? n.toLocaleString() : "0";
  }

  /* 本地日期串：不能用 toISOString()，那是 UTC —— 北京时间 08:00 前会被算成昨天，
     导致同日重复签到、每日一题在早上 8 点提前换题。 */
  function dayStr(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
      "-" + String(d.getDate()).padStart(2, "0");
  }
  function today() { return dayStr(new Date()); }
  /* 用「日」字段减一而非毫秒差，避开夏令时下 23/25 小时日的偏移 */
  function yesterday() { const d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d); }

  /* ---- 状态 ---- */
  const DEFAULTS = {
    xp: 0, visitDays: 0, lastVisit: "", lastCheckIn: "", streak: 0,
    checkinDays: [],
    seenLangs: [], runs: 0, dailyRuns: 0, dailyRunDate: "",
    sorts: 0, dailySorts: 0, dailySortDate: "",
    quizzes: 0, quizCorrect: 0, quizQuestions: 0, bestQuiz: 0, bestCombo: 0,
    bossFragments: [], bossClears: 0,
    dailyQuiz: 0, dailyQuizDate: "",
    dailyDone: "", dailyStreak: 0,
    dailyXp: 0, dailyXpDate: "", ach: [],
    ghHandle: "",
  };
  let S = load();

  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) { /* 隐私模式等：按新用户处理 */ }
    const saved = raw ? JSON.parse(raw) : null;
    /* 逐字段回填：旧版本存档缺少新增字段时，直接读 S.xxx 会得到 undefined */
    const out = {};
    for (const k in DEFAULTS) {
      const v = saved ? saved[k] : undefined;
      out[k] = (v === undefined || v === null)
        ? (Array.isArray(DEFAULTS[k]) ? DEFAULTS[k].slice() : DEFAULTS[k]) : v;
    }
    return out;
  }
  /* 所有 XP / 徽章 / 签到变动的必经出口：存完本机档，顺手把进度并进游戏侧共享契约。
     桥接失败绝不能拖累主站，所以整段包在 try 里。 */
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 存满则忽略 */ }
    try { if (window.NGBridge && window.NGBridge.pushSite) window.NGBridge.pushSite(); } catch (e) { /* 无桥接则跳过 */ }
  }

  function ensureDay() {
    const t = today();
    if (S.dailyXpDate !== t) { S.dailyXpDate = t; S.dailyXp = 0; }
    if (S.dailyRunDate !== t) { S.dailyRunDate = t; S.dailyRuns = 0; }
    if (S.dailySortDate !== t) { S.dailySortDate = t; S.dailySorts = 0; }
    if (S.dailyQuizDate !== t) { S.dailyQuizDate = t; S.dailyQuiz = 0; }
    /* 断签：隔了两天以上，连续签到数归零（不清空总 XP）。每日一题的同理，见 onDailyAnswer */
    if (S.lastCheckIn && S.lastCheckIn !== t && S.lastCheckIn !== yesterday()) S.streak = 0;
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
    const titleText = a.title ? " · 称号「" + a.title + "」" : "";
    toast('<i class="ach-ico">' + a.icon + "</i><b>成就达成 · " + a.name + "</b><span>" + a.desc + titleText + " · +" + a.xp + " XP</span>", "ach");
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
    if (S.dailyXp >= 60) grantAch("daily-60");
    if (S.bestCombo >= 8) grantAch("combo-8");
    if (S.dailyDone) grantAch("daily-one");
    if (S.dailyStreak >= 7) grantAch("daily-7");
    if (["quiz-done", "quiz-smart", "combo-8"].every(hasAch)) grantAch("trial-bond");
    const lv = getLevel();
    if (lv >= 5) grantAch("lv5");
    if (lv >= 10) grantAch("lv10");
  }

  /* ---- XP 核心 ---- */
  function addXP(n) {
    const before = getLevel();
    S.xp = Math.round(S.xp) + Math.round(n);       // 旧存档的小数 XP 在此并入整数
    ensureDay();
    S.dailyXp = Math.round(S.dailyXp) + Math.round(n);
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
    awardXP(randXP(2, 4), "运行代码");
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 5) grantAch("night-owl");
  }

  function onSortComplete() {
    ensureDay();
    if (S.dailySorts >= 5) return;
    S.dailySorts++; S.sorts++;
    awardXP(randXP(2, 4), "完成推演");
  }

  function markLangSeen(id) {
    if (S.seenLangs.indexOf(id) >= 0) return;
    S.seenLangs.push(id);
    const lang = (window.LANGS || []).filter(l => l.id === id)[0];
    awardXP(randXP(2, 5), "图鉴 · " + (lang ? lang.name : id));
  }

  /* ---- 共建：GitHub 用户名只留本机，用于在名录里匹配自己 ---- */
  function ghHandle() { return S.ghHandle || ""; }
  function setGhHandle(v) {
    /* GitHub 用户名规则：字母数字与连字符、首尾不能是连字符、≤39 字符、忽略大小写 */
    S.ghHandle = String(v || "").trim().replace(/^@+/, "").replace(/[^A-Za-z0-9-]/g, "")
      .replace(/^-+|-+$/g, "").slice(0, 39);
    save();
  }
  /* 名录数据到达后结算贡献徽章：只有审核合并进快照的条目才算数 */
  function onContributions(kinds) {
    (Array.isArray(kinds) ? kinds : []).forEach(k => {
      const id = CONTRIB_BADGE[k];
      if (id) grantAch(id);
    });
  }

  /* 试炼答对：固定 1 XP。
     原来是 randXP(2,4) × 连击倍率 × Lv.8 加成，一局 10 题就有 25~40 XP，
     单靠刷题就能顶掉整条曲线的一半；现在连击只记 stats.bestCombo 与 combo-8 成就，不再乘 XP。
     量级：一局 10 题 = 10 XP，加上「完成试炼」randXP(4,8)，一夜试炼贡献约 16 XP。 */
  function onQuizCorrect(combo) {
    S.quizQuestions++; S.quizCorrect++;
    const c = Math.max(0, Math.round(+combo) || 0);
    if (c > S.bestCombo) S.bestCombo = c;
    ensureDay();
    if (S.dailyQuiz >= 30) { save(); renderAll(); return 0; }   // 每日 30 答封顶，与其它来源同一口径
    S.dailyQuiz++;
    awardXP(1, c >= 5 ? "试炼答对 · " + c + " 连击" : "试炼答对");
    if (c >= 8) grantAch("combo-8");
    return 1;
  }

  function onQuizDone(correct) {
    S.quizzes++;
    if (correct > S.bestQuiz) S.bestQuiz = correct;
    if (correct >= 8) grantAch("quiz-smart");
    if (correct >= 15) grantAch("perfect-trial");
    ensureDay();
    if (S.dailyQuiz >= 30) { save(); renderAll(); return 0; }
    const n = randXP(4, 8);
    awardXP(n, "完成试炼");
    return n;
  }

  /* 星兽 Boss 掉落：仅本机收录徽章碎片，不额外发 XP、不上传云端。 */
  function onBossClear() {
    const fragments = [
      { id: "star-core", name: "星核碎片" },
      { id: "moon-dust", name: "月华碎片" },
      { id: "void-mark", name: "虚空印记" },
    ];
    const fragment = fragments[Math.floor(Math.random() * fragments.length)];
    S.bossFragments.push(fragment.id);
    S.bossClears = (S.bossClears || 0) + 1;
    save();
    if (S.bossClears >= 3) grantAch("boss-hunter");
    return { id: fragment.id, name: fragment.name, total: S.bossFragments.length };
  }

  /* ---- 每日一题：答对给 XP，到场即算连续 ---- */
  function dailyState() {
    ensureDay();
    return { done: S.dailyDone === today(), date: today(), streak: S.dailyStreak };
  }

  function onDailyAnswer(correct) {
    const t = today();
    if (S.dailyDone === t) return 0;               // 同日重复作答不加 XP
    const continued = S.dailyDone === yesterday();
    S.dailyDone = t;
    S.dailyStreak = continued ? S.dailyStreak + 1 : 1;
    grantAch("daily-one");
    if (S.dailyStreak >= 7) grantAch("daily-7");
    if (!correct) { save(); renderAll(); return 0; }
    const n = randXP(6, 10);
    awardXP(n, "每日一题 · 连续 " + S.dailyStreak + " 日");
    return n;
  }

  /* ---- 签到 · 7 日修炼日程 ---- */
  function checkIn() {
    const t = today();
    if (S.lastCheckIn === t) { renderCheckIn(); return null; }   // 同日不重复计
    S.streak = (S.lastCheckIn === yesterday()) ? S.streak + 1 : 1;
    S.lastCheckIn = t;
    if (S.checkinDays.indexOf(t) < 0) S.checkinDays.push(t);
    if (S.checkinDays.length > 60) S.checkinDays = S.checkinDays.slice(-60);

    const day = ((S.streak - 1) % 7) + 1;          // 本轮 7 夜中的第几夜
    let n = randXP(3, 6);
    const bonus = [];
    if (day === 3) { n += 10; bonus.push("第三夜加成 +10"); }
    if (day === 7) { n += 25; bonus.push("圆满七日 +25"); }
    awardXP(n, bonus.length ? "每日签到 · " + bonus.join(" · ") : "每日签到");
    renderCheckIn();
    return { xp: n, streak: S.streak, day: day, today: t, days: S.checkinDays.slice() };
  }

  /* 日期串 → 确定性伪随机（xmur3 播种 + mulberry32）。
     同一天全站同结果，因此「每日一题」和「今日修行笺」都不需要服务端。 */
  function seedRand(str) {
    let h = 1779033703 ^ String(str).length;
    for (let i = 0; i < String(str).length; i++) {
      h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* 今日修行笺文案。刻意不署名引用他人语录 —— 记错出处的代价比少一句名言大。 */
  const SLIP_LINES = [
    "能跑起来的丑陋代码，胜过停在脑子里的完美架构。",
    "先让它跑通，再让它更快 —— 顺序颠倒就是浪费时间。",
    "你以为的边界情况，往往是别人唯一会走的路径。",
    "读代码的时间被低估了：写一行，要读十行才能改对。",
    "重构不是重写，是把同一件事说得更清楚。",
    "bug 不在你写的地方，在你以为不用写的地方。",
    "命名是给用户看的文档，也是三个月后的你唯一的线索。",
    "凌晨三点的灵感，需要白昼的测试来兑现。",
    "删掉的代码不会说谎，注释里的谎会越编越久。",
    "简单是奢侈品：复杂度都是自己一点一点买回来的债。",
    "会问出好问题的人，已经自己答了一半。",
    "工具的边界就是想象力的边界，所以先磨工具。",
  ];

  function renderSlip(slip) {
    const m = document.getElementById("checkinModal");
    if (!m) return;
    const rand = seedRand(slip.today);
    const q = document.getElementById("slipQuote");
    if (q) q.textContent = SLIP_LINES[Math.floor(rand() * SLIP_LINES.length)];
    const x = document.getElementById("slipXp");
    if (x) x.textContent = "+" + fmt(slip.xp) + " XP";
    const s = document.getElementById("slipStreak");
    if (s) s.textContent = "连续 " + slip.streak + " 夜 · 本轮第 " + slip.day + "/7 夜";
    const grid = document.getElementById("slipDays");
    if (grid) {
      grid.innerHTML = "";
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = dayStr(d);
        const on = slip.days.indexOf(key) >= 0;
        const cell = document.createElement("span");
        cell.className = "slip-day" + (on ? " on" : "");
        cell.innerHTML = "<b>" + (on ? "✦" : "&nbsp;") + "</b><em>" +
          (d.getMonth() + 1) + "/" + String(d.getDate()).padStart(2, "0") + "</em>";
        cell.title = key + " · " + (on ? "已修行" : "未修行");
        grid.appendChild(cell);
      }
    }
    openModal(m);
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
    const day = ((Math.max(1, S.streak) - 1) % 7) + 1;
    btn.title = done ? ("连续签到 " + S.streak + " 夜 · 本轮第 " + day + "/7 夜")
                      : "每日签到 · 本轮第 " + day + "/7 夜";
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
    d.className = "badge " + (earned ? "earned" : "locked") + " rarity-" + a.rarity;
    if (a.hidden && !earned) {
      d.classList.add("mystery");
      d.innerHTML = '<i class="ach-ico" aria-hidden="true">✦</i><b>???</b><span>' + a.riddle + "</span><small class=\"badge-rarity\">" + RARITY_LABEL[a.rarity] + " · 隐藏</small>";
      d.title = "隐藏成就 · " + RARITY_LABEL[a.rarity] + " · " + a.riddle;
      return d;
    }
    const detail = earned ? a.desc : (LOCKED_HINTS[a.id] || "星光尚未揭晓此徽记的线索。");
    const badgeIcon = earned ? a.icon : "✦";
    d.innerHTML = '<i class="ach-ico">' + badgeIcon + "</i><b>" + a.name + "</b><span>" + detail + "</span><small class=\"badge-rarity\">" + RARITY_LABEL[a.rarity] + (a.title && earned ? " · 称号「" + a.title + "」" : "") + "</small>";
    d.title = earned ? "已达成 · +" + a.xp + " XP" : "未解锁 · +" + a.xp + " XP · " + RARITY_LABEL[a.rarity];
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
    document.getElementById("sCombo").textContent = S.bestCombo;
    document.getElementById("sDaily").textContent = S.dailyStreak;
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
      awardXP(randXP(1, 3), "归返夜境");
    }
    applyUnlocks();
    renderAll();

    /* ---- 弹窗开关见模块顶层 openModal / closeModal ---- */
    const chip = document.getElementById("levelChip");
    if (chip) chip.addEventListener("click", () => openModal(document.getElementById("profileModal")));
    const ci = document.getElementById("checkinBtn");
    if (ci) ci.addEventListener("click", () => {
      const slip = checkIn();
      if (slip) renderSlip(slip);
      else msg("今夜已修行过，明日再来 🌙");
    });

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
    rankOf: rankOf,
    fmt: fmt,
    today: today,
    dayStr: dayStr,
    seedRand: seedRand,
    awardXP: awardXP,
    msg: msg,
    checkIn: checkIn,
    renderCheckIn: renderCheckIn,
    dailyState: dailyState,
    onDailyAnswer: onDailyAnswer,
    onRun: onRun,
    onSortComplete: onSortComplete,
    markLangSeen: markLangSeen,
    ghHandle: ghHandle,
    setGhHandle: setGhHandle,
    onContributions: onContributions,
    onQuizCorrect: onQuizCorrect,
    onQuizDone: onQuizDone,
    onBossClear: onBossClear,
  };
})();
