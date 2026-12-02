() => {
  const t = s => { const n = document.querySelector(s); return n ? n.textContent.replace(/\s+/g, " ").trim() : null; };
  Array.prototype.slice.call(document.querySelectorAll("dialog")).forEach(d => { if (d.open) d.close(); });
  return {
    status: t("#commStatus"),
    statusClass: document.getElementById("commStatus").className,
    logItems: document.querySelectorAll("#commLog .log-item").length,
    ideaEmpty: t("#commIdeas .comm-empty"),
    ideaCards: document.querySelectorAll("#commIdeas .idea-card").length,
    contribEmpty: t("#contribList .comm-empty"),
    contribNote: t("#contribList .contrib-note"),
    retryBtn: !!document.querySelector("#commStatus .comm-retry")
  };
}
