/* ============================================================
   夜神 NOCTURNE·DEV — 冒烟检查（无依赖，node scripts/smoke.js）
   CI 与本地共用：把「硬约束」变成能跑的检查，而不是文档里的一句话。
   ============================================================ */
"use strict";
const fs = require("fs");
const fail = [];
const html = fs.readFileSync("index.html", "utf8");

/* 1. 关键锚点存在（JS 靠这些 id 找元素，缺一个就是一片静默失效） */
[
  "main-content", "navLinks", "langGrid", "langFilter", "sortCanvas", "quizStart",
  "dailyBox", "preview", "consoleOut", "runBtn", "stopBtn", "rankRoad", "badgeWall",
  "profileModal", "checkinModal", "levelupModal", "toasts",
  "commStatus", "commLog", "commIdeas", "commContribs", "contribList", "ghHandle",
  "cloudAccount", "cloudStatus", "cloudEmail", "cloudPassword", "cloudAnalyticsConsent", "cloudProgressConsent", "cloudSync", "cloudReport"
].forEach(id => {
  if (!new RegExp('id="' + id + '"').test(html)) fail.push("index.html 缺少 #" + id);
});

/* 2. 预览沙箱：不给 allow-same-origin，否则 iframe 能碰到父窗口 */
const frame = (html.match(/<iframe[^>]*id="preview"[^>]*>/) || [""])[0];
if (!/sandbox=/.test(frame)) fail.push("预览 iframe 缺少 sandbox");
if (/allow-same-origin/.test(frame)) fail.push("预览 iframe 不得带 allow-same-origin");

/* 3. 主站 CSP 仅额外允许 Supabase HTTPS；符阵秘境继续保持 connect-src 'none' */
if (!/connect-src 'self' https:\/\/\*\.supabase\.co data: blob:/.test(html)) fail.push("主站 CSP 未精确允许 Supabase HTTPS 连接");

/* 4. 引用到的本地文件必须真的存在（历史教训：5 个引用文件全缺） */
(html.match(/(?:src|href)="([^"]+)"/g) || []).map(s => s.replace(/^[a-z]+="/, "").replace(/"$/, "")).forEach(r => {
  if (/^(https?:|#|data:|mailto:)/i.test(r)) return;
  const p = r.split("?")[0].split("#")[0];
  if (p && !fs.existsSync(p)) fail.push("引用了不存在的本地文件：" + r);
});

/* 5. 首页语言数与 langs.js 一致 —— 数字不许编 */
try {
  const scope = {};
  new Function("window", fs.readFileSync("js/langs.js", "utf8"))(scope);
  const n = (scope.LANGS || []).length;
  if (n && !html.includes('data-count="' + n + '"')) fail.push("首页 data-count 与 langs.js 的 " + n + " 种语言不符");
} catch (e) {
  fail.push("langs.js 无法在 node 里求值：" + e.message);
}

/* 6. 数据文件必须能 JSON.parse */
fs.readdirSync("data").filter(f => f.endsWith(".json")).forEach(f => {
  try {
    JSON.parse(fs.readFileSync("data/" + f, "utf8"));
  } catch (e) {
    fail.push("data/" + f + " 不是合法 JSON：" + e.message);
  }
});

/* 7. 前端只通过云端适配器连接 Supabase；禁止 GitHub API 与仓库密钥 */
["js", "css"].concat(["index.html"]).forEach(p => {
  (fs.statSync(p).isDirectory() ? fs.readdirSync(p).map(f => p + "/" + f) : [p]).forEach(f => {
    const t = fs.readFileSync(f, "utf8");
    if (/api\.github\.com/.test(t)) fail.push(f + "：前端不得调用 GitHub API");
    if (/ghp_[A-Za-z0-9]{20,}|GITHUB_TOKEN/.test(t)) fail.push(f + "：疑似出现 token");
  });
});

/* 8. 符阵秘境：独立页必须自带 CSP、引用齐全、零网络，且与主站用同一个契约键 */
if (!fs.existsSync("game/index.html")) {
  fail.push("缺少 game/index.html（主站导航与入口卡都指向它）");
} else {
  const ghtml = fs.readFileSync("game/index.html", "utf8");
  if (!/connect-src 'none'/.test(ghtml)) fail.push("game/index.html 的 CSP 没掐死 connect-src");
  (ghtml.match(/(?:src|href)="([^"]+)"/g) || []).map(s => s.replace(/^[a-z]+="/, "").replace(/"$/, "")).forEach(r => {
    if (/^(https?:|#|data:|mailto:)/i.test(r)) return;
    const p = r.split("?")[0].split("#")[0];
    if (!p) return;
    /* 游戏页里的 ../ 是相对 game/ 的，不是相对仓库根 */
    const abs = require("path").normalize("game/" + p);
    if (!fs.existsSync(abs)) fail.push("game/index.html 引用了不存在的文件：" + r);
  });
  const CONTRACT = /nocturne_shared/;
  ["js/nocturne-bridge-adapter.js", "game/js/bridge.js"].forEach(f => {
    if (!CONTRACT.test(fs.readFileSync(f, "utf8"))) fail.push(f + "：不再读写共享契约 nocturne_shared");
  });
  ["game/js", "game/js/realms"].forEach(dir => {
    fs.readdirSync(dir).filter(f => f.endsWith(".js")).forEach(f => {
      const t = fs.readFileSync(dir + "/" + f, "utf8");
      if (/\bfetch\s*\(|XMLHttpRequest|sendBeacon/.test(t)) fail.push(dir + "/" + f + "：游戏侧出现网络调用");
      if (/api\.github\.com/.test(t)) fail.push(dir + "/" + f + "：游戏侧不得调用 GitHub API");
    });
  });
}

/* 9. 主站必须挂着桥接适配器，否则进度只在本机各记各的 */
if (!/nocturne-bridge-adapter\.js/.test(html)) fail.push("index.html 未引入 nocturne-bridge-adapter.js");
if (!/id="runeSync"/.test(html)) fail.push("index.html 缺少秘境进度同步位 #runeSync");

if (fail.length) {
  console.error("✗ 冒烟检查未通过：\n  - " + fail.join("\n  - "));
  process.exit(1);
}
console.log("✓ 冒烟检查通过（锚点 · 沙箱 · CSP · 引用 · 数据 · 零 API · 秘境桥接）");
