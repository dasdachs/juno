/**
 * Lets the browser's (or phone's) Back action close the open dialog.
 *
 * While any dialog is open, one extra history entry for the same URL sits on
 * top. Back removes it and closes the topmost dialog; if a dialog is still open
 * afterwards the entry is added again. Closing by hand removes the entry, so
 * Back never needs an extra press.
 */
const openDialogs: Array<() => void> = [];
let settling = false;
let removingEntry = false;

const hasEntry = () => Boolean(window.history.state?.junoDialog);

function settle() {
  settling = false;
  if (typeof window === 'undefined') return; // a test's page was torn down first
  if (removingEntry) return; // popstate will settle again
  if (openDialogs.length > 0 && !hasEntry()) {
    // Keep the router's own state so it sees the same location
    window.history.pushState({ ...window.history.state, junoDialog: true }, '');
  } else if (openDialogs.length === 0 && hasEntry()) {
    removingEntry = true;
    window.history.back();
  }
}

// Deferred so moving from one sheet to another does not touch the history.
function scheduleSettle() {
  if (settling) return;
  settling = true;
  setTimeout(settle);
}

window.addEventListener('popstate', () => {
  if (removingEntry) removingEntry = false;
  else if (!hasEntry()) openDialogs[openDialogs.length - 1]?.();
  scheduleSettle();
});

/** Registers an open dialog; call the returned function when it closes. */
export function registerDialog(close: () => void): () => void {
  openDialogs.push(close);
  scheduleSettle();
  return () => {
    openDialogs.splice(openDialogs.indexOf(close), 1);
    scheduleSettle();
  };
}
