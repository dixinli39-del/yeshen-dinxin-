/* ============================================================
   夜神 NOCTURNE·DEV — community.js
   共建圣殿：更新日志 · 想法墙 · 共建者名录
   数据只来自同源静态快照 data/contents.json —— 浏览器绝不直连 GitHub API，
   快照由 .github/workflows/sync-content.yml 在审核合并后生成。
   ============================================================ */
(function () {
  "use strict";
  const NG = window.NG;
  const DATA_URL = "data/contents.json";
  const GH_BASE = "https://github.com/dixinli39-del/yeshen-dinxin-";
  const KIND_LABEL = { code: "代码", language: "语言图鉴", bug: "Bug 修复", content: "内容投稿", idea: "想法" };

  const el = id => document.getElementById(id);
  const status = el("commStatus");
  const panelLog = el("commLog");
  if (!status || !panelLog) return;
  const panels = { log: panelLog, idea: el("commIdeas"), contrib: el("commContribs") };
  const contribList = el("contribList");
  const handleInput = el("ghHandle");
  const tabs = Array.prototype.slice.call(document.querySelectorAll("#commTabs .ftab"));
  let data = null;

  /* ---- 小工具：一律用 textContent 落文字，快照里的标题再怎么写也进不了 HTML ---- */
  function make(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function clear(host) { while (host && host.firstChild) host.removeChild(host.firstChild); }
  function empty(host, text) { if (host) host.appendChild(make("p", "comm-empty", text)); }
  function isHttps(u) {
    try { return new URL(String(u), location.href).protocol === "https:"; } catch (e) { return false; }
  }
  function link(href, cls, text) {
    if (!href || !isHttps(href)) return make("span", cls, text);
    const a = make("a", cls, text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }
  function list(v) { return Array.isArray(v) ? v.filter(Boolean) : []; }

  function say(text, kind, retry) {
    status.className = "comm-status" + (kind ? " " + kind : "");
    clear(status);
    status.appendChild(make("span", "", text));
    if (retry) {
      const b = make("button", "comm-retry", "重试");
      b.type = "button";
      b.addEventListener("click", load);
      status.appendChild(b);
    }
  }

  /* ---- 更新日志 ---- */
  function renderLog(entries) {
    clear(panels.log);
    if (!entries.length) return empty(panels.log, "还没有更新记录。");
    entries.forEach(e => {
      const box = make("article", "log-item");
      const head = make("div", "log-head");
      const when = make("time", "log-date", e.date || "未注明日期");
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(e.date))) when.dateTime = String(e.date);
      head.appendChild(when);
      head.appendChild(make("h3", "log-title", e.title || "更新"));
      box.appendChild(head);
      const ul = make("ul", "log-list");
      list(e.items).forEach(t => ul.appendChild(make("li", "", t)));
      box.appendChild(ul);
      const thanks = list(e.thanks);
      if (thanks.length) {
        const row = make("p", "log-thanks");
        row.appendChild(make("span", "", "感谢 "));
        thanks.forEach((t, i) => {
          if (i) row.appendChild(document.createTextNode(" "));
          row.appendChild(link(GH_BASE + "/" + encodeURIComponent(t), "thanks-chip", "@" + t));
        });
        row.appendChild(make("span", "", " 提出 / 实现"));
        box.appendChild(row);
      }
      panels.log.appendChild(box);
    });
  }

  /* ---- 想法墙（含 Bug / 内容投稿的公开讨论） ---- */
  function renderIdeas(items) {
    clear(panels.idea);
    if (!items.length) {
      return empty(panels.idea, "还没有已审的投稿 —— 你的第一个想法可以在 GitHub Issues 里开，审核后会自动出现在这面墙上。");
    }
    const grid = make("div", "idea-grid");
    items.forEach(i => {
      const card = make("article", "idea-card" + (i.status === "已采纳" ? " accepted" : ""));
      card.appendChild(link(i.url, "idea-title", i.title || "（无标题）"));
      const meta = make("div", "idea-meta");
      meta.appendChild(make("span", "idea-status", i.status || "讨论中"));
      if (i.kind) meta.appendChild(make("span", "idea-kind", KIND_LABEL[i.kind] || i.kind));
      if (i.author) meta.appendChild(make("span", "idea-author", "@" + i.author));
      if (i.number) meta.appendChild(make("span", "idea-no", "#" + i.number));
      card.appendChild(meta);
      if (i.summary) card.appendChild(make("p", "idea-sum", i.summary));
      grid.appendChild(card);
    });
    panels.idea.appendChild(grid);
  }

  /* ---- 共建者名录：按用户名归组，本人条目高亮 ---- */
  function renderContribs(items) {
    if (!contribList) return;
    clear(contribList);
    if (!items.length) {
      return empty(contribList, "名录虚位以待 —— 第一个被合并的投稿会把作者写进这里。");
    }
    const mine = myHandle().toLowerCase();
    const byUser = {};
    items.forEach(c => {
      const key = String(c.handle || "").toLowerCase();
      if (!key) return;
      (byUser[key] = byUser[key] || { handle: c.handle, items: [] }).items.push(c);
    });
    const users = Object.keys(byUser).map(k => byUser[k])
      .sort((a, b) => b.items.length - a.items.length || a.handle.localeCompare(b.handle));
    const grid = make("div", "contrib-grid");
    users.forEach(u => {
      const me = !!mine && u.handle.toLowerCase() === mine;
      const row = make("div", "contrib-row" + (me ? " me" : ""));
      if (me) row.title = "这是你";
      row.appendChild(make("span", "contrib-mono", u.handle.slice(0, 1).toUpperCase()));
      const info = make("div", "contrib-info");
      info.appendChild(link("https://github.com/" + encodeURIComponent(u.handle), "contrib-name", "@" + u.handle));
      const chips = make("div", "contrib-chips");
      u.items.forEach(it => {
        const label = (KIND_LABEL[it.kind] || "投稿") + " · " + (it.title || "");
        chips.appendChild(link(it.url, "contrib-chip", label));
      });
      info.appendChild(chips);
      row.appendChild(info);
      grid.appendChild(row);
    });
    contribList.appendChild(grid);
    const hint = make("p", "contrib-note");
    hint.appendChild(make("span", "", "名录由审核后合并的 Issue / PR 生成，本站不录入也不上传任何个人信息；"));
    hint.appendChild(link(GH_BASE + "/graphs/contributors", "", "在 GitHub 查看完整贡献统计"));
    contribList.appendChild(hint);
  }

  function myHandle() {
    if (NG && NG.ghHandle) return NG.ghHandle();
    return handleInput ? handleInput.value.trim() : "";
  }

  /* 贡献徽章只在名录里查得到本人条目时才结算，本机改不了 */
  function checkBadges() {
    const mine = myHandle().toLowerCase();
    if (!data || !mine || !NG || !NG.onContributions) return;
    const hits = list(data.contributors).filter(c => String(c.handle || "").toLowerCase() === mine);
    if (hits.length) NG.onContributions(hits.map(c => c.kind));
  }

  function renderAll() {
    renderLog(list(data && data.changelog));
    renderIdeas(list(data && data.ideas));
    renderContribs(list(data && data.contributors));
  }

  /* ---- 面板切换：tablist 语义，左右键换页 ---- */
  function selectTab(name, moveFocus) {
    tabs.forEach(t => {
      const on = t.dataset.panel === name;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (panels[t.dataset.panel]) panels[t.dataset.panel].classList.toggle("hidden", !on);
      if (on && moveFocus) t.focus();
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t.dataset.panel));
    t.addEventListener("keydown", e => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      selectTab(tabs[(i + step + tabs.length) % tabs.length].dataset.panel, true);
    });
  });

  /* ---- 取快照 ---- */
  function load() {
    renderAll();
    if (location.protocol === "file:") {
      say("共建快照要经 http(s) 同源读取（现在是 file:// 直接打开页面）。部署到 GitHub Pages 后，这里会自动出现更新日志、想法与名录。", "err");
      return;
    }
    say("正在读取共建数据……", "loading");
    fetch(DATA_URL, { cache: "no-store" }).then(r => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(d => {
      data = d && typeof d === "object" ? d : {};
      renderAll();
      say("共建数据更新于 " + (data.updatedAt || "未知") + " · 由 GitHub Issues / PR 审核合并后生成，浏览器不直连 API", "ok");
      checkBadges();
    }).catch(err => {
      renderAll();
      say("读不到 " + DATA_URL + "（" + err.message + "）—— 快照还没生成或已被移动。", "err", true);
    });
  }

  /* ---- 本机 GitHub 用户名：只写 localStorage，不上传 ---- */
  if (handleInput) {
    handleInput.value = myHandle();
    const btn = el("ghHandleSave");
    const save = () => {
      if (!NG || !NG.setGhHandle) return;
      NG.setGhHandle(handleInput.value);
      handleInput.value = NG.ghHandle();
      renderContribs(list(data && data.contributors));
      checkBadges();
      NG.msg(handleInput.value ? "已记下 @" + handleInput.value + "（仅存本机）" : "已清空本机用户名");
    };
    if (btn) btn.addEventListener("click", save);
    handleInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); save(); } });
  }

  load();
})();
