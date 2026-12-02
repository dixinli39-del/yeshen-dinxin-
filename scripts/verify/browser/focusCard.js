() => {
  var card = document.querySelector(".lang-card");
  if (!card) return "NO-CARD";
  card.focus();
  return {
    focused: document.activeElement === card,
    tag: card.tagName,
    tabindex: card.getAttribute("tabindex"),
    role: card.getAttribute("role"),
    cls: card.className
  };
}
