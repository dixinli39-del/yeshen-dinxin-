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
  "cloudAccount", "cloudStatus", "cloudAdminLink", "cloudEmail", "cloudPassword", "cloudAnalyticsConsent", "cloudProgressConsent", "cloudSync", "cloudReport"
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

/* 5. 语言数据仍保留完整图鉴，但公开工作区只显示 Python / JavaScript / C++ */
try {
  const scope = {};
  new Function("window", fs.readFileSync("js/langs.js", "utf8"))(scope);
  const languages = scope.LANGS || [];
  const primary = ["python", "javascript", "cpp"];
  const visibleCount = primary.filter(id => languages.some(item => item.id === id)).length;
  const app = fs.readFileSync("js/main.js", "utf8");
  if (languages.length !== 28) fail.push("内部语言目录数量不再是 28，需确认是否误删语言配置");
  if (visibleCount !== 3 || !html.includes('data-count="3"')) fail.push("首页主力工作站数量与 Python / JavaScript / C++ 不一致");
  primary.forEach(id => {
    if (!html.includes('data-pane="' + id + '"')) fail.push("缺少 " + id + " 工作区标签");
    if (!html.includes('id="ed-' + id + '"')) fail.push("缺少 " + id + " 独立编辑区");
    if (!app.includes('"' + id + '"')) fail.push("main.js 未配置 " + id + " 工作区");
  });
  if (!/PRIMARY_EDITORS\s*=\s*\["python",\s*"javascript",\s*"cpp"\]/.test(app)) {
    fail.push("公开语言卡片未限制为三大主力工作站");
  }
  if (/data-pane="(?:html|css|typescript|java|rust|go)"/.test(html)) fail.push("首页仍公开显示非主力语言工作区");
  if (!html.includes("安全运行环境尚未接入")) fail.push("Python/C++ 运行能力边界说明缺失");
} catch (e) {
  fail.push("langs.js / 主力工作站检查失败：" + e.message);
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

/* 10. 游戏大厅必须链接到真实可运行的第一款游戏；规划中项目不冒充可运行入口 */
[
  ["games/index.html", ["能量贪吃蛇", "像素平台冒险", "地牢探索", "宝石解谜", "星际射击", "宠物养成", "energy-snake/index.html"]],
  ["games/energy-snake/index.html", ["js/engine.js", "js/game.js", "gameCanvas", "startBtn", "pauseBtn", "resumeBtn", "restartBtn", "difficulty"]],
  ["games/energy-snake/js/engine.js", ["class EnergySnakeEngine", "setDirection", "tickMs", "placeFood", "step"]]
].forEach(([file, tokens]) => {
  if (!fs.existsSync(file)) { fail.push("缺少游戏大厅文件：" + file); return; }
  const source = fs.readFileSync(file, "utf8");
  tokens.forEach(token => { if (!source.includes(token)) fail.push(file + " 缺少必要内容：" + token); });
});

/* 11. 管理员控制台必须有服务端角色验证，浏览器不得持有服务端密钥 */
[
  ["admin/index.html", ["管理员系统已关闭", "NOCTURNE CONTROL PLANE", "admin.js is intentionally not loaded"]],
  ["admin/admin.css", [".metrics", ".role-form"]],
  ["admin/admin.js", ["adminAction", "bootstrap", "overview", "set-role", "email_confirmed_at"]],
  ["backend/supabase/functions/admin-control/index.ts", ["verify", "email_confirmed_at", "app_metadata", "service_role", "super_admin"]],
  ["backend/supabase/migrations/20261205114004_admin_rbac_audit_foundation.sql", ["enable row level security", "admin_audit_log"]],
  ["backend/supabase/migrations/20261205114144_admin_audit_service_role_api_access.sql", ["revoke all", "grant all", "service_role"]]
].forEach(([file, tokens]) => {
  if (!fs.existsSync(file)) { fail.push("缺少管理员系统文件：" + file); return; }
  const source = fs.readFileSync(file, "utf8");
  tokens.forEach(token => { if (!source.toLowerCase().includes(token.toLowerCase())) fail.push(file + " 缺少安全契约：" + token); });
});
const browserSources = ["js/cloud-platform.js", "js/cloud-account.js", "admin/admin.js"].map(f => fs.readFileSync(f, "utf8")).join("\n");
if (/SUPABASE_SERVICE_ROLE_KEY|sb_secret_/.test(browserSources)) fail.push("浏览器代码不得包含 Supabase 服务端密钥");
if (browserSources.includes("18172629825@163.com")) fail.push("所有者邮箱不得硬编码进公开浏览器代码");
if (!browserSources.includes("resetPasswordForEmail") && !browserSources.includes("requestPasswordReset")) fail.push("云端账号缺少密码重置请求接口");
if (!browserSources.includes("Invalid login credentials") && !browserSources.includes("invalid_credentials")) fail.push("云端账号缺少中文登录错误映射");
if (!browserSources.includes("trim()")) fail.push("登录邮箱应在提交前去除首尾空格");
if (!browserSources.includes("password: password")) fail.push("密码必须原样提交给 Supabase Auth，不得 trim 或改写");
if (!fs.readFileSync("index.html", "utf8").includes("cloudRecoveryPanel")) fail.push("主站缺少密码恢复界面");
const adminQaSource = fs.readFileSync("admin/admin.js", "utf8");
if (!adminQaSource.includes("nocturne-admin-qa-backup-v1") || !adminQaSource.includes("restoreQaProfile")) fail.push("管理员满级体验档案必须支持备份与恢复");
if (!adminQaSource.includes('role!=="super_admin"')) fail.push("满级体验档案必须限制为超级管理员");
if (/<script[^>]+src=["\'](?:\.\/)?admin\.js["\']/.test(fs.readFileSync("admin/index.html", "utf8"))) fail.push("管理员关闭页不得加载后台脚本");
if (!adminQaSource.includes("40000") || !adminQaSource.includes("weave:7")) fail.push("满级体验档案未覆盖主站 Lv.10 与全部七个战役秘境");
if (!/verify_jwt\s*=\s*true/.test(fs.readFileSync("backend/supabase/config.toml", "utf8"))) fail.push("管理员 Edge Function 必须启用 JWT 验证");

if (fail.length) {
  console.error("✗ 冒烟检查未通过：\n  - " + fail.join("\n  - "));
  process.exit(1);
}
console.log("✓ 冒烟检查通过（锚点 · 沙箱 · CSP · 引用 · 数据 · 零 API · 秘境桥接）");
