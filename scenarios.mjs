// The keys pressed on each page. `type` types text quickly in one capture.
const L = (key, listenMs) => ({ key, listenMs });
export default {
  "status-text-added-late": ["Tab", L("Enter", 3000)],
  "same-message-twice": ["Tab", L("Enter", 2500), L("Enter", 2500), L("Enter", 2500)],
  "submit-disabled-until-valid": ["Tab", "a", "Enter", "Tab"],
  "toggle-name-and-state": ["Tab", "Tab", "Space", "Space"],
  "count-on-every-key": ["Tab", { type: "hell" }, L("o", 4000)],
  "dialog-without-focus": ["Tab", "Enter", "Tab", "Tab", "Escape"],
  "code-in-separate-boxes": ["Tab", "1", "2", "3", "4", "5", "6", "Backspace", "Backspace"],
  "wait-page-reloads": [L("Space", 16000)],
};
