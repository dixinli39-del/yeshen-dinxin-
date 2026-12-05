/* ============================================================
   live-check.js —— 线上宿主自检（node scripts/verify/node/live-check.js）
   目的：dist-check.js 只保证「上传的那一份」是对的；这一步确认两个宿主上真实可访的
   内容仍是同一份红线 —— CSP 没被宿主改掉、共建快照取得到、仓库专属文件没跟着上去。
   依赖：只用 Node 内置 https，不装任何包（零依赖红线）。
   网络：本机走 IPv6 连 Cloudflare 会被重置，这里强制 family:4 + HTTP/1.1 并重试 3 次；
   重试仍不通是网络问题，不代表站点坏了。
   ============================================================ */
"use strict";
const https = require("https");

const HOSTS = [
  // Pages 项目名 yeshen，实际域名由 Cloudflare 分配（yeshen.pages.dev 是别人的，别照抄）
  { name: "Cloudflare Pages", origin: "https://yeshen-1aj.pages.dev", anonymous: true },
  { name: "Qoder Sites", origin: "https://yeshen-nocturne-wz9mek9jmf2.qoder.website", anonymous: false },
];

const fail = [];
const ok = (cond, msg) => { console.log((cond ? "  ✓ " : "  ✗ ") + msg); if (!cond) fail.push(msg); };

function get(url, redirects = 5) {
  return new Promise(resolve => {
    const req = https.get(url, { family: 4, ALPNProtocols: ["http/1.1"], timeout: 20000 }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirects > 0) {
        res.resume();
        return resolve(get(new URL(res.headers.location, url).href, redirects - 1));
      }
      let body = "";
      res.setEncoding("utf8");
      res.on("data", c => (body += c));
      res.on("end", () => resolve({ status: res.statusCode, body }));
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", e => resolve({ status: 0, body: "", error: e.code || e.message }));
  });
}

async function getStable(url) {
  let last = { status: 0, body: "", error: "never contacted" };
  for (let i = 0; i < 3; i++) {
    last = await get(url);
    if (last.status) return last;
    await new Promise(r => setTimeout(r, 1500));
  }
  return last;
}

(async () => {
  for (const host of HOSTS) {
    console.log(`\n【${host.name}】${host.origin}`);

    const home = await getStable(host.origin + "/");
    if (!home.status) { ok(false, `主站取不到（${home.error}）—— 先排网络，再怀疑站点`); continue; }
    if (home.status === 401 || home.status === 403) {
      ok(!host.anonymous, `主站匿名访问 ${home.status}：该站点需登录，请在浏览器里核对（脚本不代填口令）`);
      continue;
    }

    ok(home.status === 200, `主站 200（实际 ${home.status}，${home.body.length} 字节）`);
    ok(/connect-src\s+'self'\s+https:\/\/\*\.supabase\.co\s+data:\s+blob:/.test(home.body), "主站 CSP 仅额外允许 Supabase HTTPS");
    ok(!/api\.github\.com|ghp_[A-Za-z0-9]|GITHUB_TOKEN|cfut_/.test(home.body), "主站 HTML 里没有 GitHub API / token 痕迹");

    const game = await getStable(host.origin + "/game/");
    ok(game.status === 200, `游戏页 200（实际 ${game.status}，${game.body.length} 字节）`);
    ok(/connect-src\s+'none'/.test(game.body), "游戏页 CSP 仍是 connect-src 'none'（游戏不发任何请求）");

    const data = await getStable(host.origin + "/data/contents.json");
    let parsed = null;
    try { parsed = JSON.parse(data.body); } catch (e) { /* 交给下一条断言 */ }
    ok(data.status === 200 && !!parsed, `data/contents.json 200 且能 JSON.parse（${data.status}）`);
    ok(Array.isArray(parsed && parsed.changelog), "快照里 changelog 是数组");

    const asset = await getStable(host.origin + "/js/main.js");
    ok(asset.status === 200 && asset.body.length > 1000, `js/main.js 200 且非空（${asset.body.length} 字节）`);

    /* 未匹配路径：两个宿主都回落成 index.html（软 404），所以这里查的是「别把仓库内容原样吐出来」 */
    for (const probe of ["/no-such-page", "/game/docs/", "/scripts/", "/.git/config"]) {
      const r = await getStable(host.origin + probe);
      const raw = /数据打通部署说明|dist-check|live-check|\[core\]|nocturne_brood/.test(r.body);
      ok(r.status < 200 || r.status >= 400 || !raw, `${probe} 未漏出仓库内容（${r.status}${raw ? "，且是原文件" : ""}）`);
    }
  }

  console.log(fail.length ? `\n✗ 线上自检 ${fail.length} 项未通过` : "\n✓ 线上自检通过");
  process.exit(fail.length ? 1 : 0);
})();
