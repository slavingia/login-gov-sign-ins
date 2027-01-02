// The keys pressed on each page. `type` types text quickly in one capture.
const L = (key, listenMs) => ({ key, listenMs });
export default {
  "status-text-added-late": ["Tab", L("Enter", 3000)],
  "same-message-twice": ["Tab", L("Enter", 4000), "Shift+Tab", "Tab", L("Enter", 4000), "Shift+Tab", "Tab", L("Enter", 4000)],
  "submit-disabled-until-valid": ["Tab", "a", L("Enter", 3000), "Tab", L("Enter", 6000)],
  "toggle-name-and-state": ["Tab", "Tab", "Space", "Shift+Tab", "Tab", "Space"],
  "count-on-every-key": ["Tab", { type: "hell" }, L("o", 4000)],
  "dialog-without-focus": ["Tab", "Enter", "Escape", "Tab"],
  "code-in-separate-boxes": ["Tab", "1", "2", "3", "4", "5", "6", "Backspace", "Backspace"],
  "rewrite-while-typing": ["Tab", "ArrowRight", ...Array(7).fill("ArrowLeft"), "Backspace", "Backspace", "1", "5", "Tab", "Shift+Tab"],
  "wait-page-reloads": [L("Space", 28000)],
};
