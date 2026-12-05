"use strict";
/* 三大主力工作站契约：公开范围、独立存储、执行边界与游戏 JS 基线。 */
const fs = require("fs");
const assert = require("assert");
const html = fs.readFileSync("index.html", "utf8");
const main = fs.readFileSync("js/main.js", "utf8");
const langs = fs.readFileSync("js/langs.js", "utf8");
const gameHtml = fs.readFileSync("game/index.html", "utf8");
const gameReadme = fs.readFileSync("game/README.md", "utf8");

function has(label, condition) {
  if (!condition) throw new Error("✗ " + label);
  console.log("✓ " + label);
}

const primary = ["python", "javascript", "cpp"];
has("主页面公开三个工作区标签", primary.every(id => html.includes('data-pane="' + id + '"')));
has("三个语言拥有独立编辑文本区", primary.every(id => html.includes('id="ed-' + id + '"')));
has("不再公开 HTML / CSS / 其他语言工作区标签", !/data-pane="(?:html|css|typescript|java|rust|go|ruby|php|swift)"/.test(html));
has("主工作站语言列表严格限制为 Python / JavaScript / C++", /PRIMARY_EDITORS\s*=\s*\["python",\s*"javascript",\s*"cpp"\]/.test(main));
has("内部 28 种语言数据仍完整保留", (langs.match(/\{ id:/g) || []).length === 28);
has("三个工作区使用独立本机存储键", ["yeshen-python", "yeshen-js", "yeshen-cpp"].every(key => main.includes('"' + key + '"')));
has("支持手动保存与按语言导出", main.includes("saveWorkspaceBtn") && main.includes("exportWorkspaceBtn") && main.includes("URL.createObjectURL"));
has("仅 JavaScript 被标记为当前可运行", /javascript:\s*\{[^}]*runnable:\s*true/.test(main) && /python:\s*\{[^}]*runnable:\s*false/.test(main) && /cpp:\s*\{[^}]*runnable:\s*false/.test(main));
has("Python / C++ 未接入执行服务时不会进入 JS runner", main.includes('if (activeLanguage !== "javascript")') && html.includes("安全运行环境尚未接入"));
const preview = (html.match(/<iframe[^>]*id="preview"[^>]*>/) || [""])[0];
has("JavaScript 预览保持 sandbox 且不授予 allow-same-origin", /sandbox=/.test(preview) && !/allow-same-origin/.test(preview));
has("游戏页仍保持 connect-src none", /connect-src 'none'/.test(gameHtml));
has("游戏入口链接回 JavaScript 工作站", gameHtml.includes("../index.html#playground"));
const realms = ["weave", "rhythm", "bughunt", "hexagram", "danmaku", "alchemy"];
has("六大游戏场景仍由本地 JavaScript 模块加载", realms.every(name => gameHtml.includes("realms/" + name + ".js")));
has("游戏开发说明绑定 JavaScript 运行基线", gameReadme.includes("JavaScript 是网页游戏运行基线"));

console.log("✓ 三大主力工作站契约全部通过");
