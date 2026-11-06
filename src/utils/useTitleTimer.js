import { useEffect } from "react";

export const clock = (secs) => {
  const s = Math.max(0, Math.floor(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export const APP_NAME = "unstuckme";

// the tab title is page title + optional timer prefix. both live here so
// PageTitle and a running timer never overwrite each other
let baseTitle = APP_NAME;
let timerLabel = null;

function render() {
  document.title = timerLabel ? `${timerLabel} · ${baseTitle}` : baseTitle;
}

// set by PageTitle ("Projects · unstuckme"); the timer prefix stays on top
export function setBaseTitle(title) {
  baseTitle = title || APP_NAME;
  render();
}

// shows a running timer in the browser tab title (e.g. "12:34 left · Hub · unstuckme")
// so it stays visible after switching tabs. pass null when no timer runs;
// the page's normal title comes back then, and on unmount
export function useTitleTimer(label) {
  useEffect(() => {
    if (!label) return;
    timerLabel = label;
    render();
    return () => {
      if (timerLabel === label) timerLabel = null;
      render();
    };
  }, [label]);
}
