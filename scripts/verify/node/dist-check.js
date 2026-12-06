/* ============================================================
   dist-check.js —— 发布快照自检（node scripts/verify/node/dist-check.js）
   目的：dist/ 是给托管平台的那一份，仓库里的测试、文档、原始 zip 都不该进去；
   进去的文件又必须互相引用得上，CSP 与「零 GitHub API」两条红线不能被打包过程削弱。
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..", "..");        // 站点仓库根
const DIST = path.join(ROOT, "dist");
const fail = [];

if (!fs.existsSync(DIST)) {
  console.error("✗ 没有 dist/：先按发布流程生成公开产物");
  process.exit(1);
}

const pages = ["index.html", "game/index.html", "games/index.html", "games/energy-snake/index.html", "admin/index.html"];
const abs = p => path.normalize(path.join(DIST, p));

/* 1. 页面引用的本地文件必须在快照里（../ 相对 game/ 解析） */
pages.forEach(page => {
  const base = path.dirname(abs(page));
  const html = fs.readFileSync(abs(page), "utf8");
  (html.match(/(?:src|href)="([^"]+)"/g) || [])
    .map(s => s.replace(/^[a-z]+="/, "").replace(/"$/, ""))
    .filter(r => !/^(https?:|#|data:|mailto:)/i.test(r))
    .map(r => r.split("?")[0].split("#")[0])
    .filter(Boolean)
    .forEach(r => {
      const target = path.normalize(path.join(base, r));
      if (!fs.existsSync(target)) fail.push(page + " 引用了快照里没有的文件：" + r);
    });
  return html;
});

/* 2. 红线：CSP 与零 GitHub API / 零 token，打包后仍然成立 */
const siteHtml = fs.readFileSync(abs("index.html"), "utf8");
const gameHtml = fs.readFileSync(abs("game/index.html"), "utf8");
const arcadeHtml = fs.readFileSync(abs("games/index.html"), "utf8");
const snakeHtml = fs.readFileSync(abs("games/energy-snake/index.html"), "utf8");
const adminHtml = fs.readFileSync(abs("admin/index.html"), "utf8");
if (!/connect-src 'self' https:\/\/\*\.supabase\.co data: blob:/.test(siteHtml)) fail.push("主站 CSP 未精确允许 Supabase HTTPS 连接");
if (!/connect-src 'none'/.test(gameHtml)) fail.push("符阵秘境 CSP 的 connect-src none 在快照里丢了");
if (!/connect-src 'none'/.test(arcadeHtml)) fail.push("游戏大厅 CSP 的 connect-src none 在快照里丢了");
if (!/connect-src 'none'/.test(snakeHtml)) fail.push("能量贪吃蛇 CSP 的 connect-src none 在快照里丢了");
if (!/connect-src 'self' https:\/\/\*\.supabase\.co/.test(adminHtml)) fail.push("管理员页面 CSP 未精确允许 Supabase HTTPS 连接");
if (!adminHtml.includes("admin.js") || !adminHtml.includes("admin.css")) fail.push("管理员页面脚本或样式引用不完整");
if (!arcadeHtml.includes("energy-snake/index.html")) fail.push("游戏大厅未链接到可玩的能量贪吃蛇");
if (!snakeHtml.includes("js/engine.js") || !snakeHtml.includes("js/game.js")) fail.push("能量贪吃蛇执行模块引用不完整");
if (!/sandbox=/.test(siteHtml) || /allow-same-origin/.test((siteHtml.match(/<iframe[^>]*id="preview"[^>]*>/) || [""])[0])) {
  fail.push("预览 iframe 的 sandbox 约束在快照里不完整");
}

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d =>
  d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
const files = walk(DIST);
files.forEach(f => {
  const t = fs.readFileSync(f, "utf8");
  const rel = path.relative(DIST, f);
  if (/api\.github\.com/.test(t)) fail.push(rel + "：快照里出现 GitHub API 调用");
  if (/ghp_[A-Za-z0-9]{20,}|GITHUB_TOKEN/.test(t)) fail.push(rel + "：快照里疑似出现 token");
  if (/\bfetch\s*\(\s*['"]https?:/.test(t)) fail.push(rel + "：快照里出现外部 fetch");
});

/* 3. 仓库专属内容不得进快照 */
["scripts", "docs", ".github", "game/scripts", "game/docs", "game/README.md"].forEach(p => {
  if (fs.existsSync(path.join(DIST, p))) fail.push("快照里混进了仓库专属内容：" + p + "/");
});
if (files.some(f => /\.zip$|\.qode\.json$/.test(f) || (/\.txt$/.test(f) && path.basename(f) !== "robots.txt"))) fail.push("快照里混进了压缩包或本地草稿文件");

/* 4. 数据文件仍能 JSON.parse（Actions 生成的快照直接对外） */
fs.readdirSync(path.join(DIST, "data")).filter(f => f.endsWith(".json")).forEach(f => {
  try { JSON.parse(fs.readFileSync(path.join(DIST, "data", f), "utf8")); }
  catch (e) { fail.push("dist/data/" + f + " 不是合法 JSON：" + e.message); }
});

if (fail.length) {
  console.error("✗ 发布快照自检未通过：\n  - " + fail.join("\n  - "));
  process.exit(1);
}
console.log("✓ 发布快照自检通过：" + files.length + " 个文件 · 引用 · CSP · 零 API · 无仓库专属内容 · 数据可解析");
