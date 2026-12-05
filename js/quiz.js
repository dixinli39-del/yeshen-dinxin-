/* ============================================================
   夜神 NOCTURNE·DEV — 试炼场（编程问答）
   ============================================================ */
(function () {
  "use strict";

  /* ---- 星光 · 基础题库 ---- */
  const BASIC = [
    { q: "Rust 的所有权（Ownership）系统主要解决了什么问题？",
      o: ["编译速度慢", "内存安全与数据竞争", "语法冗长", "包管理混乱"], a: 1,
      why: "所有权在编译期保证内存与线程安全，无需垃圾回收。" },
    { q: "下列哪种语言以 goroutine 作为并发原语？",
      o: ["Java", "Go", "Python", "Ruby"], a: 1,
      why: "Go 以轻量级 goroutine 与 channel 构建并发。" },
    { q: "快速排序的平均时间复杂度是？",
      o: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], a: 1,
      why: "平均 O(n log n)，最坏 O(n²)。" },
    { q: "Python 之禅（The Zen of Python）隐藏在哪个模块里？",
      o: ["this", "zen", "poem", "art"], a: 0,
      why: "import this 触发彩蛋。" },
    { q: "C++ 中 RAII 的全称是？",
      o: ["资源获取即初始化", "随机访问内存接口", "递归算法迭代实现", "运行时抽象继承"], a: 0,
      why: "Resource Acquisition Is Initialization —— 以对象生命周期管理资源。" },
    { q: "JavaScript 中 setTimeout 的回调属于哪一类任务？",
      o: ["同步任务", "宏任务", "微任务", "GPU 任务"], a: 1,
      why: "setTimeout 回调进入宏任务队列；Promise.then 属于微任务。" },
    { q: "哪种语言被称为『胶水语言』，擅长连接不同系统？",
      o: ["C++", "Haskell", "Python", "Assembly"], a: 2,
      why: "Python 以胶水语言著称，连接 C/C++ 生态与各类工具。" },
    { q: "数据结构中『栈』的操作特点是？",
      o: ["先进先出 FIFO", "后进先出 LIFO", "随机访问", "双向出队"], a: 1,
      why: "栈：后进先出 LIFO；队列才是先进先出。" },
    { q: "以下哪种排序算法是稳定排序？",
      o: ["快速排序", "堆排序", "归并排序", "选择排序"], a: 2,
      why: "归并排序保序稳定；快排/堆排/选择均不稳定。" },
    { q: "哈希表的平均查找时间复杂度是？",
      o: ["O(1)", "O(log n)", "O(n)", "O(n²)"], a: 0,
      why: "哈希表平均 O(1)，最坏退化 O(n)。" },
    { q: "HTTP 状态码 404 代表？",
      o: ["服务器错误", "未授权", "资源未找到", "重定向"], a: 2,
      why: "404 Not Found —— 资源未找到；500 服务器错误，401 未授权。" },
    { q: "TypeScript 相对 JavaScript 的核心增强是？",
      o: ["静态类型系统", "运行速度", "语法更少", "垃圾回收"], a: 0,
      why: "TypeScript 添加编译期静态类型，types are tests。" },
    { q: "递归函数中『基准条件（base case）』的作用是？",
      o: ["提升性能", "终止递归", "分配内存", "捕获异常"], a: 1,
      why: "基准条件让递归收敛，否则栈溢出。" },
    { q: "二叉搜索树的中序遍历结果是什么？",
      o: ["随机序列", "升序序列", "降序序列", "层序序列"], a: 1,
      why: "BST 中序遍历得到升序序列。" },
    { q: "Git 中哪个命令用于创建并切换到新分支？",
      o: ["git branch -b", "git checkout -b", "git merge -n", "git push -b"], a: 1,
      why: "git checkout -b 或新版 git switch -c。" },
    { q: "SQL 中 JOIN 子句的作用是？",
      o: ["删除数据", "连接多表查询", "创建索引", "限制行数"], a: 1,
      why: "JOIN 按条件连接多表行，是关系查询之魂。" },
    { q: "Linux 权限 755 对应的是？",
      o: ["rwxrwxrwx", "rwxr-xr-x", "rw-r--r--", "r-xr-x---"], a: 1,
      why: "属主 rwx，组与其他 r-x。" },
    { q: "Python 的 GIL 指的是？",
      o: ["全局解释器锁", "图形界面库", "通用输入输出层", "垃圾回收器"], a: 0,
      why: "Global Interpreter Lock —— 同一时刻仅一个线程执行字节码。" },
  ];

  /* ---- 月轮 · 高阶题库（Lv.4 解锁） ---- */
  const ADV = [
    { q: "Rust 中 Box<dyn Trait> 主要用于？",
      o: ["栈分配", "trait 对象的堆分配", "编译期单态化", "生命周期标注"], a: 1,
      why: "Box<dyn Trait> 将 trait 对象置于堆上，实现运行时多态。" },
    { q: "C++ 移动语义（move semantics）的核心价值是？",
      o: ["减少拷贝开销", "降低内存占用", "编译更快", "更强的封装"], a: 0,
      why: "移动所有权而非深拷贝资源。" },
    { q: "函数式编程中的『柯里化（currying）』指？",
      o: ["多参函数转为单参函数链", "缓存计算结果", "惰性求值", "尾递归优化"], a: 0,
      why: "f(a, b, c) → f(a)(b)(c)，逐个消耗参数。" },
    { q: "CAP 定理的三要素是？",
      o: ["一致性、可用性、分区容忍", "原子性、隔离性、持久性", "吞吐、延迟、容错", "加密、压缩、校验"], a: 0,
      why: "分布式系统三者最多同时满足其二。" },
    { q: "并发编程中的 CAS 是什么的缩写？",
      o: ["Compare-And-Swap", "Compute-And-Save", "Create-And-Set", "Cache-And-Store"], a: 0,
      why: "Compare-And-Swap，无锁编程基石。" },
    { q: "缓存行『伪共享（false sharing）』会导致？",
      o: ["性能下降", "数据丢失", "内存泄漏", "死锁"], a: 0,
      why: "多核写同一缓存行不同变量致缓存失效风暴。" },
    { q: "TCP 三次握手的主要目的是？",
      o: ["同步双方序列号", "加密数据", "压缩报文", "路由选择"], a: 0,
      why: "双方确认收发能力并同步初始序列号。" },
    { q: "以下哪个不是图灵完备所必需的？",
      o: ["条件分支", "循环或递归", "内存读写", "图形界面"], a: 3,
      why: "图灵完备只需条件分支、循环/递归与可读写内存。" },
    { q: "尾调用优化的作用是？",
      o: ["复用栈帧避免溢出", "加速函数返回", "内联展开代码", "缓存返回值"], a: 0,
      why: "尾调用处直接跳转，栈不再增长。" },
    { q: "数据库事务隔离级别中最高的是？",
      o: ["读未提交", "读已提交", "可重复读", "串行化"], a: 3,
      why: "Serializable 完全串行，代价也最大。" },
    { q: "编译器中『抽象语法树（AST）』的用途是？",
      o: ["表示源码语法结构", "存储机器码", "链接外部库", "分配寄存器"], a: 0,
      why: "AST 是编译期分析与变换的语法结构表示。" },
    { q: "布隆过滤器（Bloom Filter）的特点是？",
      o: ["可能误报、绝不漏报", "可能漏报、绝不误报", "精确匹配", "支持删除"], a: 0,
      why: "位图+多哈希：说不存在就一定不存在，说存在可能误报。" },
    { q: "Rust 生命周期标注（lifetime annotation）主要表达什么？",
      o: ["引用之间的有效期关系", "延长对象运行时间", "自动释放堆内存", "保证线程安全"], a: 0,
      why: "生命周期标注描述引用之间的存活关系，帮助编译器验证借用安全；它不会延长对象生命周期。" },
    { q: "B+ 树索引相较于普通二叉搜索树，最适合数据库磁盘访问的关键特点是？",
      o: ["树高较低且叶子节点可顺序遍历", "每个节点只有一个键", "所有查找都不需要磁盘 I/O", "插入永远不触发节点分裂"], a: 0,
      why: "B+ 树高扇出、树高较低，叶子节点通常按序链接，适合范围查询与页式存储。" },
    { q: "HTTP/2 多路复用（multiplexing）指什么？",
      o: ["多个独立数据流共享一个 TCP 连接并交错传输", "每个请求都必须新建 TCP 连接", "把所有响应压成一个 JSON", "取消 HTTP 请求头"], a: 0,
      why: "HTTP/2 允许多个 stream 在同一连接上并发交错传输；底层 TCP 丢包仍可能造成队头阻塞。" },
  ];

  /* ---- 三关试炼 · 每关五题，关末星兽 Boss 限时 20 秒 ---- */
  const startPanel = document.getElementById("quizStart");
  const playPanel = document.getElementById("quizPlay");
  const resultPanel = document.getElementById("quizResult");
  const startBtn = document.getElementById("quizStartBtn");
  const againBtn = document.getElementById("quizAgain");
  const nextBtn = document.getElementById("quizNext");
  const whyEl = document.getElementById("quizWhy");
  const diffTabs = document.querySelectorAll(".qtab");
  const bossTimerEl = document.getElementById("quizBossTimer");
  const stageEl = document.getElementById("quizStage");

  const STAGE_SIZE = 5;
  const STAGE_COUNT = 3;
  const TOTAL_QUESTIONS = STAGE_SIZE * STAGE_COUNT;
  const BOSS_TIME_MS = 20000;
  const STAGE_NAMES = ["星门初启", "月轮试锋", "夜神终阵"];

  let bank = BASIC, diff = "basic";
  let round = [], idx = 0, correct = 0, xpEarned = 0, combo = 0, maxCombo = 0;
  let answered = false, bossTimer = null, bossRemaining = BOSS_TIME_MS, bossRunRemaining = BOSS_TIME_MS;
  let bossStartedAt = 0, startedAt = 0, bossDrops = [];

  function show(el) {
    [startPanel, playPanel, resultPanel].forEach(p => p && p.classList.add("hidden"));
    if (el) el.classList.remove("hidden");
  }

  function pickRound() {
    const pool = bank.slice();
    round = [];
    while (round.length < TOTAL_QUESTIONS && pool.length) {
      round.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
  }

  function isBossQuestion() {
    return idx % STAGE_SIZE === STAGE_SIZE - 1;
  }

  function stopBossTimer() {
    if (bossTimer !== null) clearInterval(bossTimer);
    bossTimer = null;
  }

  function updateBossTimer() {
    if (!bossTimerEl) return;
    const seconds = Math.max(0, Math.ceil(bossRemaining / 1000));
    bossTimerEl.textContent = "星兽 Boss · " + seconds + " 秒";
    bossTimerEl.classList.toggle("urgent", seconds <= 5);
  }

  function pauseBossTimer() {
    if (bossTimer === null) return;
    bossRemaining = Math.max(0, bossRunRemaining - (Date.now() - bossStartedAt));
    stopBossTimer();
    updateBossTimer();
  }

  function resumeBossTimer() {
    if (!isBossQuestion() || answered || document.hidden || bossTimer !== null) return;
    if (bossRemaining <= 0) {
      answer(-1, null, true);
      return;
    }
    bossRunRemaining = bossRemaining;
    bossStartedAt = Date.now();
    bossTimer = setInterval(() => {
      bossRemaining = Math.max(0, bossRunRemaining - (Date.now() - bossStartedAt));
      updateBossTimer();
      if (bossRemaining <= 0) {
        stopBossTimer();
        answer(-1, null, true);
      }
    }, 100);
    updateBossTimer();
  }

  function renderQ() {
    const item = round[idx];
    const stage = Math.floor(idx / STAGE_SIZE) + 1;
    const withinStage = idx % STAGE_SIZE + 1;
    const boss = isBossQuestion();
    answered = false;
    document.getElementById("quizNo").textContent = idx + 1;
    if (stageEl) stageEl.textContent = "第" + stage + "关 · " + STAGE_NAMES[stage - 1] + " · " + withinStage + "/" + STAGE_SIZE;
    document.getElementById("quizQ").textContent = item.q;
    const opts = document.getElementById("quizOpts");
    opts.innerHTML = "";
    whyEl.classList.add("hidden");
    nextBtn.classList.add("hidden");
    if (bossTimerEl) {
      bossTimerEl.classList.toggle("hidden", !boss);
      bossTimerEl.classList.toggle("urgent", false);
    }
    item.o.forEach((text, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.textContent = "ABCD"[i] + " · " + text;
      b.addEventListener("click", () => answer(i, b, false));
      opts.appendChild(b);
    });
    renderCombo();
    if (boss) {
      bossRemaining = BOSS_TIME_MS;
      updateBossTimer();
      resumeBossTimer();
    } else {
      stopBossTimer();
    }
  }

  /* ---- 每日一题：以本地日期为种子，全站同日同题，零服务端 ---- */
  const DAILY_POOL = BASIC.concat(ADV);
  const dailyBox = document.getElementById("dailyBox");

  function dailyQuestion() {
    const rand = window.NG ? NG.seedRand(NG.today()) : Math.random;
    return DAILY_POOL[Math.floor(rand() * DAILY_POOL.length)];
  }

  function renderDaily() {
    if (!dailyBox) return;
    const item = dailyQuestion();
    const st = window.NG ? NG.dailyState() : { done: false, date: "", streak: 0 };
    document.getElementById("dailyDate").textContent = st.date;
    document.getElementById("dailyStreak").textContent = "连续 " + st.streak + " 日";
    document.getElementById("dailyQ").textContent = item.q;
    const opts = document.getElementById("dailyOpts");
    const why = document.getElementById("dailyWhy");
    opts.innerHTML = "";
    why.classList.add("hidden");
    dailyBox.classList.toggle("done", !!st.done);
    item.o.forEach((text, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt" + (st.done && i === item.a ? " right" : "");
      b.textContent = "ABCD"[i] + " · " + text;
      b.disabled = !!st.done;
      if (!st.done) b.addEventListener("click", () => answerDaily(i, b, item));
      opts.appendChild(b);
    });
    if (st.done) {
      why.textContent = "✅ 今日已完成 · 明日换题";
      why.classList.remove("hidden");
    }
  }

  function answerDaily(i, btn, item) {
    const ok = i === item.a;
    dailyBox.querySelectorAll(".opt").forEach(b => (b.disabled = true));
    btn.classList.add(ok ? "right" : "wrong");
    if (!ok) dailyBox.querySelectorAll(".opt")[item.a].classList.add("right");
    const gained = window.NG ? NG.onDailyAnswer(ok) : 0;
    const why = document.getElementById("dailyWhy");
    why.textContent = (ok ? "✅ " : "💡 ") + (item.explain || item.why || "请回顾题目中的关键概念。") + (gained ? " · +" + gained + " XP" : "");
    why.classList.remove("hidden");
    dailyBox.classList.add("done");
    document.getElementById("dailyStreak").textContent =
      "连续 " + (window.NG ? NG.dailyState().streak : 0) + " 日";
  }

  /* ---- 连击只记录，不乘 XP：遵守 2026-12-02 已校准的固定 1 XP 规则 ---- */
  function renderCombo() {
    const el = document.getElementById("quizCombo");
    if (!el) return;
    if (combo < 2) { el.classList.add("hidden"); return; }
    el.classList.remove("hidden");
    el.textContent = "⚡ " + combo + " 连击";
  }

  function answer(i, btn, timedOut) {
    if (answered) return;
    answered = true;
    stopBossTimer();
    const item = round[idx];
    const buttons = document.querySelectorAll("#quizOpts .opt");
    buttons.forEach(b => (b.disabled = true));
    const boss = isBossQuestion();
    const ok = i === item.a;
    if (ok) {
      if (btn) btn.classList.add("right");
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      correct++;
      if (window.NG) xpEarned += NG.onQuizCorrect(combo) || 0;
      if (boss && window.NG && typeof NG.onBossClear === "function") {
        const drop = NG.onBossClear();
        if (drop) bossDrops.push(drop);
      }
    } else {
      if (btn) btn.classList.add("wrong");
      if (buttons[item.a]) buttons[item.a].classList.add("right");
      combo = 0;
    }
    renderCombo();
    const correctText = item.o[item.a];
    const explanation = item.explain || item.why || "请回顾题目中的关键概念。";
    if (timedOut) {
      whyEl.textContent = "⏱️ 星兽倒计时结束。正确答案：" + correctText + "。解析：" + explanation;
    } else if (!ok) {
      whyEl.textContent = "💡 正确答案：" + correctText + "。解析：" + explanation;
    } else {
      whyEl.textContent = "✅ 正确。解析：" + explanation;
    }
    whyEl.classList.remove("hidden");
    nextBtn.classList.remove("hidden");
    const lastInStage = idx % STAGE_SIZE === STAGE_SIZE - 1;
    if (idx === round.length - 1) nextBtn.textContent = "查看战果 →";
    else if (lastInStage) nextBtn.textContent = "进入第" + (Math.floor(idx / STAGE_SIZE) + 2) + "关 →";
    else nextBtn.textContent = "下一题 →";
  }

  nextBtn.addEventListener("click", () => {
    if (!answered) return;
    idx++;
    if (idx < round.length) { renderQ(); return; }
    finish();
  });

  function finish() {
    stopBossTimer();
    if (window.NG) xpEarned += NG.onQuizDone(correct) || 0;
    const elapsed = Math.max(0, Math.round((Date.now() - startedAt) / 1000));
    document.getElementById("quizScore").textContent = correct + " / " + round.length;
    document.getElementById("quizComboMax").textContent = "最高连击 " + maxCombo;
    document.getElementById("quizAccuracy").textContent = "正确率 " + Math.round(correct / round.length * 100) + "%";
    document.getElementById("quizElapsed").textContent = "用时 " + elapsed + " 秒";
    document.getElementById("quizXp").textContent = "本轮获得 " + xpEarned + " XP（答对固定 +1，连击不加成）";
    const rating =
      correct === round.length ? "夜神认证 · 天资绝伦 ⭐⭐⭐" :
      correct >= 12 ? "智勇双全 · 夜空为你闪烁 ⭐⭐" :
      correct >= 8 ? "可造之材 · 再修几夜 ⭐" :
      "初窥门径 · 星光会等你回来 🌱";
    document.getElementById("quizRating").textContent = rating;
    const dropNames = bossDrops.map(x => x.name);
    const fragmentTotal = window.NG && NG.state && Array.isArray(NG.state().bossFragments)
      ? NG.state().bossFragments.length : bossDrops.length;
    document.getElementById("quizDrops").textContent = bossDrops.length
      ? "星兽掉落：" + dropNames.join("、") + " · 本机碎片累计 " + fragmentTotal + " 枚"
      : "本轮未获得星兽碎片 · 击败关末 Boss 可拾取";
    show(resultPanel);
    renderDaily();
  }

  function start() {
    stopBossTimer();
    idx = 0; correct = 0; xpEarned = 0; combo = 0; maxCombo = 0;
    answered = false; bossRemaining = BOSS_TIME_MS; bossDrops = [];
    startedAt = Date.now();
    pickRound();
    if (round.length !== TOTAL_QUESTIONS) {
      if (window.NG) NG.msg("题库题量不足，暂无法开启三关试炼");
      return;
    }
    renderQ();
    renderCombo();
    show(playPanel);
  }

  startBtn.addEventListener("click", start);
  againBtn.addEventListener("click", start);

  diffTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("locked")) {
        if (window.NG) NG.msg("月轮高阶试炼 · Lv.4 月印法师解锁");
        return;
      }
      diffTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      diff = tab.dataset.diff;
      bank = diff === "adv" ? ADV : BASIC;
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseBossTimer();
    else resumeBossTimer();
  });

  renderDaily();
})();