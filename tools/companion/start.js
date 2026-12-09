// start the page once everything above is defined
applyTheme(); renderMe(); renderWaiting(); draw(); refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 60e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
