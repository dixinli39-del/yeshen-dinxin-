/* 用假 Issues 跑一遍 sync-content.yml 里的脚本体，验证生成逻辑（不改仓库文件） */
const fs = require("fs");
const path = require("path");
const os = require("os");

const ROOT = path.join(__dirname, "..", "..", "..");
const WF = path.join(ROOT, ".github/workflows/sync-content.yml");
const SRC = ROOT;

/* 1. 从 YAML 里抠出 script: | 块 */
const lines = fs.readFileSync(WF, "utf8").split("\n");
const start = lines.findIndex(l => /^\s*script: \|\s*$/.test(l));
if (start < 0) throw new Error("找不到 script: | 块");
const startIndent = lines[start].match(/^\s*/)[0].length;
const block = [];
for (let i = start + 1; i < lines.length; i++) {
  const ind = lines[i].match(/^\s*/)[0].length;
  if (lines[i].trim() && ind <= startIndent) break;   // 块标量在缩进回退处结束
  block.push(lines[i].slice(startIndent));
}
const indent = block.find(l => l.trim()).match(/^\s*/)[0].length;
const code = block.map(l => l.slice(indent)).join("\n");

/* 2. 沙箱目录：只放手工日志源，避免覆盖仓库快照 */
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sync-test-"));
fs.mkdirSync(path.join(dir, "data"));
fs.copyFileSync(path.join(SRC, "data/changelog.json"), path.join(dir, "data/changelog.json"));
process.chdir(dir);

/* 3. 假数据：合并 PR / 已采纳内容 Issue / 待审想法 / 拒绝 / 隐藏 / 日志 Issue */
const L = (...n) => n.map(name => ({ name }));
const issues = [
  { number: 9, title: "算法神域：加堆排序可视化", labels: L("type:code", "status:accepted"), state: "closed",
    user: { login: "zhang-san" }, html_url: "https://github.com/o/r/pull/9",
    pull_request: { merged_at: "2026-11-20T02:00:00Z" }, body: "## 改了什么\r\n- 用 -- 注释" },
  { number: 8, title: "补 Ruby 图鉴", labels: L("type:language", "status:accepted"), state: "closed",
    user: { login: "li-si" }, html_url: "https://github.com/o/r/issues/8",
    closed_at: "2026-11-18T09:00:00Z", body: "内容：\n- glyph 💎\n- code puts\n<!-- 模板注释 -->" },
  { number: 7, title: "每日一题想要看解析开关", labels: L("type:idea"), state: "open", updated_at: "2026-11-17T09:00:00Z",
    user: { login: "wang-wu" }, html_url: "https://github.com/o/r/issues/7", body: "我想建议：\n\n答错也能看解析" },
  { number: 6, title: "归并排序解锁无效", labels: L("type:bug", "status:rejected"), state: "closed",
    user: { login: "zhang-san" }, html_url: "https://github.com/o/r/issues/6", closed_at: "2026-11-16T09:00:00Z", body: "现象：…" },
  { number: 5, title: "不适合本站的投稿", labels: L("type:content", "status:hidden"), state: "closed",
    user: { login: "spam-bot" }, html_url: "https://github.com/o/r/issues/5", closed_at: "2026-11-15T09:00:00Z", body: "…" },
  { number: 4, title: "月白主题上线", labels: L("type:changelog", "status:accepted"), state: "closed",
    user: { login: "zhao-liu" }, html_url: "https://github.com/o/r/issues/4", closed_at: "2026-11-14T09:00:00Z",
    body: "<!-- 说明 -->\n- 浅色主题可切换\n- 对比度按 AA 重算\n正文里的破折号不算条目" },
  { number: 3, title: "只是普通 Issue，没打类型标签", labels: [], state: "open", updated_at: "2026-11-13T09:00:00Z",
    user: { login: "someone" }, html_url: "https://github.com/o/r/issues/3", body: "hello" }
];

const github = {
  paginate: async () => issues,
  rest: { issues: { listForRepo: async () => ({ data: [] }) } }
};
const context = { repo: { owner: "o", repo: "r" } };
const core = { notice: m => console.log("[notice] " + m) };

(async () => {
  await new Function("github", "context", "core", "require",
    "return (async () => {\n" + code + "\n})()")(github, context, core, require);

  /* 4. 断言 */
  const out = JSON.parse(fs.readFileSync("data/contents.json", "utf8"));
  const eq = (name, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : "\n    got  " + JSON.stringify(got) + "\n    want " + JSON.stringify(want)));
    if (!ok) process.exitCode = 1;
  };
  eq("updatedAt 是当天", /^\d{4}-\d{2}-\d{2}$/.test(out.updatedAt), true);
  eq("日志 = 手工 2 条 + Issue 1 条", out.changelog.length, 3);
  eq("Issue 日志取 bullet 且丢 HTML 注释", out.changelog.filter(e => e.title === "月白主题上线")[0].items,
    ["浅色主题可切换", "对比度按 AA 重算"]);
  eq("日志按日期倒序（最新的在前）", out.changelog[0].title, "共建圣殿上线");
  eq("想法墙：排除 hidden、排除无类型标签、排除 PR", out.ideas.map(i => i.number), [8, 7, 6]);
  eq("想法状态映射", out.ideas.map(i => i.status), ["已采纳", "讨论中", "未采纳"]);
  eq("名录：合并 PR + 已采纳投稿（changelog 类只署名不算名录）", out.contributors.map(c => c.handle), ["zhang-san", "li-si"]);
  eq("changelog 作者在日志里署名", out.changelog.filter(e => e.title === "月白主题上线")[0].thanks, ["zhao-liu"]);
  eq("PR 无 type 标签时记为 code", out.contributors.filter(c => c.kind === "code").map(c => c.title),
    ["算法神域：加堆排序可视化"]);
  eq("条目都带 https 链接", out.contributors.every(c => /^https:\/\//.test(c.url)), true);
  eq("idea 摘要压掉换行", /\n/.test(out.ideas.filter(i => i.number === 7)[0].summary), false);
  console.log("\n生成文件：" + path.join(dir, "data/contents.json"));
})();
