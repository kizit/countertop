// Extra made-up data for the Visual Lab (not the app's demo fixture, which stays as it is): a busy household calendar,
// events with extreme text, and editable checklists. Injected after demo-data.js by lab-core.js, so only these feeds change.
const J = x => JSON.stringify(x);

// ---- calendar fixtures: [dayOffset, "HH:MM" | "all", minutes, title, calendar, location] ----
// Thursday 19 Nov 2026 is day 0. Five calendars: Family (blue), Kids (orange), Work (green), Home (purple), Birthdays and holidays (pink).
const CALS = { fam: "#4a90e2", kids: "#f4a259", work: "#3fb68b", home: "#b06ad4", bday: "#e5586b" };
const BUSY = [
  [-3, "09:00", 60, "Standup", "work"], [-2, "all", 0, "Ava: school photos", "kids"], [-1, "18:00", 90, "Swim practice", "kids", "Aquatic Center"],
  [0, "08:00", 30, "School drop-off", "kids"], [0, "09:30", 60, "Q4 planning review", "work"], [0, "10:30", 60, "Coffee with Sam", "fam", "Maple Street Café"], [0, "12:00", 45, "Dentist – Leo", "fam"],
  [0, "15:30", 30, "Pick up dry cleaning", "home"], [0, "16:00", 45, "Piano lesson", "kids"], [0, "18:00", 90, "Soccer practice", "kids", "Westside Fields"], [0, "20:00", 30, "Put out the recycling", "home"],
  [1, "all", 0, "Dad: work trip to Chicago", "work"], [1, "08:15", 45, "Orthodontist – Ava", "fam"], [1, "13:00", 60, "Parent–teacher conferences (sign-up sheet in the kitchen drawer)", "kids"], [1, "19:00", 120, "Book club", "fam"],
  [2, "all", 0, "Dad: work trip to Chicago", "work"], [2, "07:45", 20, "Carpool: Hendersons", "kids"], [2, "17:30", 60, "Plumber – kitchen sink", "home"],
  [3, "all", 0, "Grandma visiting", "fam"], [3, "09:00", 180, "Swim meet", "kids", "Lakeside Natatorium"], [3, "19:30", 150, "Movie night", "fam"], [3, "14:00", 60, "Mow the lawn (last time this year!)", "home"],
  [4, "all", 0, "Grandma visiting", "fam"], [4, "08:30", 90, "Pancake breakfast", "fam"], [4, "11:00", 60, "Car service", "home"], [4, "16:00", 120, "Leo: birthday party at the trampoline park", "bday", "Jump Zone"], [4, "18:30", 90, "Dinner at the Rossis'", "fam"],
  [5, "all", 0, "Leo's birthday", "bday"], [5, "10:00", 90, "Family hike", "fam", "Red Rocks"],
  [7, "08:00", 30, "Weekly team sync", "work"], [7, "10:00", 60, "Vendor call: new fridge", "home"], [7, "18:30", 90, "Leo's recital", "kids"],
  [8, "all", 0, "No school – teacher day", "kids"], [8, "20:00", 0, "Trash night", "home"], [8, "13:00", 60, "Quarterly budget review", "work"],
  [9, "19:30", 150, "Movie night", "fam"], [9, "09:00", 30, "Standup", "work"],
  [10, "all", 0, "Thanksgiving", "bday"], [10, "13:00", 240, "Thanksgiving dinner at Grandma's", "fam", "412 Elm Street"], [10, "09:00", 90, "Turkey in the oven", "home"],
  [11, "all", 0, "Black Friday: stay home", "fam"], [11, "10:00", 60, "Decorate the tree", "fam"],
  [13, "08:30", 60, "Dad: flight home", "work"], [13, "18:00", 60, "Dinner with the Parkers", "fam"],
  [14, "07:30", 45, "Orchestra rehearsal – Ava", "kids"], [14, "15:00", 90, "Holiday cards: print and address", "home"],
  [16, "all", 0, "Aunt Maria's birthday", "bday"], [16, "12:00", 60, "Lunch with Maria", "fam"],
  [18, "09:00", 60, "Annual review (prep slides!)", "work"], [18, "19:00", 120, "School winter concert", "kids", "Lincoln Elementary Auditorium"],
  [21, "all", 0, "Winter break begins", "kids"], [21, "18:00", 90, "Holiday lights drive", "fam"],
  [23, "all", 0, "Christmas Eve", "bday"], [23, "17:00", 180, "Dinner at home", "fam"],
  [-8, "10:00", 60, "Dentist – Ava", "fam"], [-6, "19:00", 90, "School board meeting", "kids"], [-5, "08:00", 30, "Standup", "work"]
];
// calendars with one event that has an extreme title, for text-overflow tests
const LONG = [
  [0, "18:30", 90, "Soccer practice followed by team pizza and the end-of-season trophy ceremony at Westside Fields clubhouse", "kids", "Westside Fields clubhouse, 1450 W Alameda Ave"],
  [1, "09:00", 30, "Dentist", "fam"], [2, "all", 0, "Grandma and Grandpa visiting from out of town (arriving by train in the afternoon)", "fam"],
  [3, "19:00", 60, "Book club", "fam"], [4, "08:00", 45, "Orthodontist – Ava", "fam"], [6, "17:30", 60, "Dinner", "fam"]
];

const eventsScript = (name) => {
  const src = name === "long" ? LONG : BUSY;
  return `
(() => {
  const now = new Date(window.__DEMO_TIME || Date.now()), p2 = v => String(v).padStart(2, "0"), CAL = ${J(CALS)};
  const day = n => { const d = new Date(now); d.setDate(d.getDate() + n); return d; };
  const iso = (d, h, m) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + "T" + p2(h) + ":" + p2(m) + ":00";
  const E = ${J(src)}.map(([n, t, len, title, cal, loc]) => {
    const d = day(n), c = CAL[cal];
    if (t === "all") return {summary: title, start: iso(d, 0, 0).slice(0, 10), allDay: true, cal, color: c};
    const [h, m] = t.split(":").map(Number), s = new Date(d), e = new Date(d); s.setHours(h, m, 0, 0); e.setTime(s.getTime() + len * 60e3);
    return Object.assign({summary: title, start: iso(d, h, m), cal, color: c}, len ? {end: iso(e, e.getHours(), e.getMinutes())} : {}, loc ? {location: loc} : {});
  });
  window.__LAB_EVENTS = {events: E.sort((a, b) => String(a.start).localeCompare(String(b.start)))};
})();`;
};

// ---- editable checklists (the List tile's "kept on this dashboard" mode) ----
const L = (id, name, items, extra) => Object.assign({list: name, source: "dashboard", items: items.map((t, i) => ({id: id + i, text: t[0], done: !!t[1]}))}, extra || {});
const LISTS = {
  demo: L("g", "Grocery", [["Milk", 1], ["Eggs", 1], ["Sourdough bread"], ["Coffee beans"], ["Bananas", 1], ["Spinach"], ["Greek yogurt"], ["Chicken thighs"], ["Sparkling water", 1], ["Parmesan"], ["Dish soap"], ["Olive oil"]]),
  routine: L("r", "Morning routine", [["Make beds", 1], ["Pack lunches", 1], ["Feed the dog", 1], ["Take vitamins"], ["Check backpacks"], ["Shoes on, out the door"]], {daily: true}),
  alldone: L("a", "Packing list", [["Passports", 1], ["Chargers", 1], ["Sunscreen", 1], ["Swimsuits", 1], ["Snacks for the car", 1]]),
  empty: L("e", "To do", []),
  long: L("l", "Weekend projects", [["Return the borrowed ladder to the neighbors and thank them for the use of the extension cord", 0], ["Dr. Patel referral paperwork", 1], ["Call the insurance company about the claim from last month's hail storm", 0], ["Birthday present for Leo (the blue one, size 7)", 0], ["Pick up the dry cleaning before 6", 1], ["Pantry: flour, sugar, baking soda, vanilla, chocolate chips", 0], ["Gutters", 0], ["Wash the car", 0], ["Library books due Tuesday", 1]])
};
const notesScript = (name) => `
(() => {
  window.__LAB_LISTS = ${J(LISTS)};
  window.__LAB_LIST_DEFAULT = ${J(name || "demo")};
})();`;

// installed after the app's demo data: answers /events and /notes from the lab's own data when a scene asks for it
const wrapScript = `
(() => {
  const rf = window.fetch;
  window.fetch = function(input, opt){
    const u = typeof input === "string" ? input : input.url, m = (opt && opt.method) || "GET", p = u.replace(/^https?:\\/\\/[^/]+/, "");
    if (m === "GET" && window.__LAB_EVENTS && /^\\/events/.test(p)) return Promise.resolve(new Response(JSON.stringify(window.__LAB_EVENTS), {headers: {"Content-Type": "application/json"}}));
    if (m === "GET" && window.__LAB_LISTS && /^\\/notes/.test(p)){
      const l = window.__LAB_LISTS[window.__LAB_LIST_DEFAULT];
      return Promise.resolve(new Response(JSON.stringify(l), {headers: {"Content-Type": "application/json"}}));
    }
    return rf(input, opt);
  };
})();`;

// what a scene's fx asks for -> the init script text
function initScript(fx) {
  if (!fx) return "";
  let s = "";
  if (fx.events) s += eventsScript(fx.events);
  if (fx.notes) s += notesScript(fx.notes);
  return s ? s + wrapScript : "";
}
module.exports = { initScript, CALS, BUSY, LISTS };
