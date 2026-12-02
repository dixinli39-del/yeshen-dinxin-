() => {
  const txt = id => { const n = document.getElementById(id); return n ? n.textContent.trim() : null; };
  const all = s => Array.prototype.slice.call(document.querySelectorAll(s));
  return {
    url: location.href,
    status: txt("commStatus"),
    statusClass: (document.getElementById("commStatus") || {}).className,
    logItems: all("#commLog .log-item").length,
    logFirstTitle: (document.querySelector("#commLog .log-title") || {}).textContent,
    logBullets: all("#commLog .log-list li").length,
    ideaCards: all("#commIdeas .idea-card").length,
    ideaMeta: all("#commIdeas .idea-card").map(c => c.textContent.replace(/\s+/g, " ").slice(0, 46)),
    contribRows: all("#contribList .contrib-row").length,
    contribText: all("#contribList .contrib-row").map(r => r.textContent.replace(/\s+/g, " ").slice(0, 46)),
    visiblePanels: ["commLog", "commIdeas", "commContribs"].filter(id => !document.getElementById(id).classList.contains("hidden")),
    tabs: all("#commTabs .ftab").map(b => b.textContent + "|sel=" + b.getAttribute("aria-selected") + "|ti=" + b.tabIndex),
    ghHrefCount: all('a[href*="github.com/dixinli39-del"]').length,
    ghHrefs: Array.from(new Set(all('a[href*="github.com/dixinli39-del"]').map(a => a.getAttribute("href").slice(0, 96)))),
    achCount: window.NG ? window.NG.state().ach.length : -1,
    achHas: window.NG ? ["gh-code", "gh-lang", "gh-bug"].map(k => k + "=" + window.NG.state().ach.includes(k)).join(",") : "",
    badgeCount: txt("badgeCount"),
    wallBadges: all("#badgeWall .badge").length,
    wallEarned: all("#badgeWall .badge.earned").length,
    handleValue: (document.getElementById("ghHandle") || {}).value,
    theme: document.documentElement.dataset.theme,
    navHasCommunity: !!document.querySelector('#navLinks a[href="#community"]')
  };
}
