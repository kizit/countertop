/* A time window: from and to (HH:MM, the end may be earlier than the start to cross midnight), days of the week (0 = Sunday)
   and, for a scheduled theme, a range of dates. One function decides whether a moment is inside it, so a theme schedule and a
   stack window agree about midnight and day names. The moment is a Date read in the local time of the device running the
   page (the Echo's or the browser's), never the server's; daylight saving follows that device. */
const TIMEWIN = {
  // is the moment d inside the window w? Nothing set means always
  match(w, d){
    w = w || {};
    if (w.from && w.to && w.from !== w.to){
      const hm = d.getHours() * 60 + d.getMinutes(), m = x => { const [h, mi] = String(x).split(":").map(Number); return h * 60 + (mi || 0); };
      const a = m(w.from), b = m(w.to);
      if (a < b ? !(hm >= a && hm < b) : !(hm >= a || hm < b)) return false;
    }
    if (w.days && w.days.length && !w.days.includes(d.getDay())) return false;
    if (w.dFrom && w.dTo){
      const k = (d.getMonth() + 1) * 100 + d.getDate(), n = x => { const [mo, da] = String(x).split("-").map(Number); return mo * 100 + da; };
      const a = n(w.dFrom), b = n(w.dTo);
      if (a <= b ? !(k >= a && k <= b) : !(k >= a || k <= b)) return false;
    }
    return true;
  },
  // a stack window from a file or the editor, checked: {from, to, days} or undefined when it limits nothing
  norm(w){
    if (!w || typeof w !== "object") return;
    const t = x => typeof x === "string" && /^([01]?\d|2[0-3]):[0-5]\d$/.test(x) ? x.replace(/^(\d):/, "0$1:") : "";
    const from = t(w.from), to = t(w.to), o = {};
    if (from && to && from !== to){ o.from = from; o.to = to; }
    const days = Array.isArray(w.days) ? [...new Set(w.days.filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort((a, b) => a - b) : [];
    if (days.length && days.length < 7) o.days = days;
    return Object.keys(o).length ? o : undefined;
  },
  // the window as a sentence, for the editor
  say(w){
    const D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    w = TIMEWIN.norm(w); if (!w) return "Always";
    return (w.from ? w.from + " to " + w.to : "All day") + (w.days ? ", " + w.days.map(n => D[n]).join(" ") : ", every day");
  }
};
