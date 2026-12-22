// start the page once everything above is defined
fromCache(); applyTheme(); renderMe(); renderWaiting(); draw(); refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 60e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
// keep the page itself on the phone so it opens offline (browsers only allow this over https or on localhost)
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/companion/sw.js", {scope: "/companion"}).catch(() => {});
addEventListener("beforeinstallprompt", e => { e.preventDefault(); S.installEvt = e; });
renderTimers();
