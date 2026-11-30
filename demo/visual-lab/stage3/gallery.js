const $ = (s, r = document) => r.querySelector(s), esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let state = {}, db = null, store = null; try { store = localStorage; state = JSON.parse(store.getItem("stage3dec") || "{}"); } catch (e) {}
const NAMES = { approve: "Approve direction", revise: "Request changes", reject: "Reject" };
function paintAll() { document.querySelectorAll(".dec").forEach(paint); summary(); }
function paint(D) {
  const id = D.dataset.id, st = state[id] || {}, t = (DATA.find(x => x.id === id) || {}).title || id; D.className = "dec" + (st.status ? " s-" + st.status : "");
  D.innerHTML = '<div class="row"><b>Your decision: ' + esc(t) + '</b>' + Object.keys(NAMES).map(k => '<button class="' + k + (st.status === k ? " on" : "") + '" data-k="' + k + '">' + NAMES[k] + '</button>').join("") + '<span class="saved"></span></div><textarea placeholder="Notes: what to keep, change or drop">' + esc(st.notes || "") + '</textarea>';
  D.querySelectorAll("button").forEach(b => b.onclick = () => save(id, { status: st.status === b.dataset.k ? "" : b.dataset.k }));
  let tm; D.querySelector("textarea").oninput = e => { clearTimeout(tm); const v = e.target.value; tm = setTimeout(() => save(id, { notes: v }, true), 600); };
}
function save(id, p, quiet) { state[id] = Object.assign({}, state[id], p, { at: new Date().toISOString() }); try { store && store.setItem("stage3dec", JSON.stringify(state)); } catch (e) {} if (db) { try { db.doc("decisions/" + id).set(Object.assign({ title: (DATA.find(x => x.id === id) || {}).title }, state[id])); } catch (e) {} } if (!quiet) paintAll(); else summary(); }
function summary() { $("#sumout").textContent = DATA.map(d => { const s = state[d.id] || {}; return d.title + ": " + (NAMES[s.status] || "no decision") + (s.notes ? "\n   " + s.notes : ""); }).join("\n"); }
$("#cp").onclick = async () => { try { await navigator.clipboard.writeText($("#sumout").textContent); $("#cp").textContent = "Copied"; } catch (e) { $("#cp").textContent = "Select the text above and copy"; } };
paintAll();
(async () => { try { const c = window.claude && await window.claude.use("db"); if (!c) return; db = c; c.collection("decisions").onSnapshot(snap => { snap.docs.forEach(d => { const v = d.data(); if (v && v.status !== undefined) { const m = state[d.id]; if (!m || !m.at || (v.at && v.at > m.at)) state[d.id] = { status: v.status, notes: v.notes || "", at: v.at }; } }); paintAll(); }, () => {}); } catch (e) {} })();
