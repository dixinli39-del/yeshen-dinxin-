() => {
  const all = s => Array.prototype.slice.call(document.querySelectorAll(s));
  const snap = () => ({
    visible: ["commLog", "commIdeas", "commContribs"].filter(id => !document.getElementById(id).classList.contains("hidden")),
    sel: all("#commTabs .ftab").map(b => b.textContent + ":" + b.getAttribute("aria-selected")).join(" "),
    active: all("#commTabs .ftab.active").map(b => b.textContent).join(","),
    focus: document.activeElement ? document.activeElement.textContent : null,
    meRows: all("#contribList .contrib-row.me").map(r => r.textContent.replace(/\s+/g, " ").slice(0, 30))
  });
  const tabs = all("#commTabs .ftab");
  const out = { steps: [] };
  tabs[1].click(); out.steps.push(["click 想法墙", snap()]);
  tabs[2].click(); out.steps.push(["click 名录", snap()]);
  tabs[2].focus();
  tabs[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  out.steps.push(["ArrowRight 回到日志", snap()]);
  tabs[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  out.steps.push(["ArrowLeft 到名录", snap()]);
  return out;
}
