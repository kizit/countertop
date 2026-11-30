/* Fixtures: the made-up household (wildcard/shared/household.js, window.HH) plus a busy variant and a sparse variant.
   Fixed moment: Thursday 19 November, 9:24 AM. Event day offsets are relative to Thursday. */
(function () {
  const H = window.HH, base = H;
  const busyEv = [
    { d: 0, h: 7, m: 45, mins: 30, t: "Drop off Leo at school", who: "jordan" }, { d: 0, h: 8, m: 30, mins: 30, t: "Stand-up call", who: "jordan" },
    { d: 0, h: 10, m: 30, mins: 60, t: "Coffee with Sam", who: "jordan", loc: "Maple Street Café" }, { d: 0, h: 12, m: 0, mins: 60, t: "Parent-teacher conference: Ava (Ms. Delgado, room 214)", who: "ava" },
    { d: 0, h: 14, m: 0, mins: 45, t: "Dental cleaning and checkup at Lakewood Family Dentistry", who: "leo" }, { d: 0, h: 16, m: 0, mins: 45, t: "Piano lesson", who: "ava" },
    { d: 0, h: 17, m: 15, mins: 30, t: "Pick up the cake", who: "jordan" }, { d: 0, h: 18, m: 0, mins: 90, t: "Soccer practice", who: "leo", loc: "Westside Fields" }, { d: 0, h: 20, m: 0, mins: 60, t: "Call with Grandma and Grandpa", who: "all" },
    { d: 1, h: 8, m: 15, mins: 45, t: "Dentist – Ava", who: "ava" }, { d: 1, h: 12, m: 0, mins: 60, t: "Team lunch", who: "jordan" }, { d: 1, h: 15, m: 30, mins: 60, t: "Science fair setup", who: "ava" }, { d: 1, h: 18, m: 30, mins: 60, t: "Pizza night", who: "all" },
    { d: 2, h: 9, m: 0, mins: 120, t: "Leo's swim practice", who: "leo" }, { d: 2, h: 11, m: 30, mins: 60, t: "Birthday party at Jump Zone", who: "ava" }, { d: 2, h: 14, m: 0, mins: 60, t: "Hardware store run", who: "jordan" }, { d: 2, h: 19, m: 0, mins: 120, t: "Book club", who: "jordan" },
    { d: 3, h: 0, m: 0, mins: 0, t: "Grandma visiting", who: "all", allDay: true }, { d: 3, h: 9, m: 0, mins: 180, t: "Swim meet", who: "leo" }, { d: 4, h: 8, m: 30, mins: 90, t: "Pancake breakfast", who: "all" },
    { d: 5, h: 11, m: 0, mins: 60, t: "Car service", who: "jordan" }, { d: 6, h: 0, m: 0, mins: 0, t: "No school – teacher day", who: "ava", allDay: true }];
  const groc2 = ["Whole milk (2 gallons)", "Free-range eggs, dozen", "Sourdough bread", "Coffee beans", "Bananas", "Baby spinach", "Greek yogurt", "Chicken thighs", "Sparkling water", "Parmesan", "Olive oil", "Cherry tomatoes", "Paper towels", "Dish soap", "Oat milk", "Frozen peas", "Lemons", "Basmati rice", "Black beans", "Butter"];
  window.S3 = window.S3 || {}; S3.FX = {
    normal: H,
    busy: Object.assign({}, H, { events: busyEv, grocery: groc2, groceryDone: ["Whole milk (2 gallons)", "Bananas", "Coffee beans"], tip: "The shortest war in history lasted between 38 and 45 minutes, between Britain and Zanzibar in 1896.",
      chores: H.chores.concat([{ t: "Wash the car windows before the weekend", who: "jordan", done: false }, { t: "Return library books", who: "ava", done: false }, { t: "Sort the mail", who: "leo", done: true }]),
      dinner: Object.assign({}, H.dinner, { t: "Slow-roasted lemon and herb chicken thighs with crispy potatoes", sub: "A sheet-pan supper for four", mins: 55 }) }),
    sparse: Object.assign({}, H, { events: [{ d: 1, h: 15, m: 30, mins: 60, t: "Science fair setup", who: "ava" }], grocery: ["Milk", "Eggs"], groceryDone: [], chores: [], dinner: null, tip: "" })
  };
})();

// A bright, visually busy scene for contrast testing (overexposed snow field with dense tree-line texture).
(function () { if (!window.ART) return; const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, r = rnd(7); let t = "";
  for (let i = 0; i < 260; i++) { const x = r() * 1920, h = 40 + r() * 190, w = 12 + r() * 26; t += '<path d="M' + x + ' 760 L' + (x + w / 2) + ' ' + (760 - h) + ' L' + (x + w) + ' 760Z" fill="' + (i % 3 ? "#2c4a3c" : "#46705c") + '" opacity=".9"/>'; }
  for (let i = 0; i < 400; i++) t += '<circle cx="' + r() * 1920 + '" cy="' + (760 + r() * 320) + '" r="' + (2 + r() * 6) + '" fill="#d9e4ee" opacity=".7"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="#e9f2fb"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs><rect width="1920" height="1080" fill="url(#s)"/><rect y="760" width="1920" height="320" fill="#f6f9fc"/>' + t + '</svg>';
  ART.snow = () => ART.enc(svg); })();
