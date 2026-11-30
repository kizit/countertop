/* The made-up household every Wildcard concept draws, so the concepts are comparable. It mirrors the Visual Lab's demo data
   (same fixed moment: Thursday 19 November, 9:24 AM, 49°F, mostly clear, showers on Friday). Nothing here is real. */
window.HH = (() => {
  const people = { ava: { n: "Ava", c: "#f4a259", init: "A" }, leo: { n: "Leo", c: "#6fb3a8", init: "L" }, jordan: { n: "Jordan", c: "#7cb7ff", init: "J" }, sam: { n: "Sam", c: "#c79ae8", init: "S" }, all: { n: "Everyone", c: "#e8c547", init: "·" } };
  const ev = (d, h, m, mins, t, who, extra) => Object.assign({ d, h, m, mins, t, who }, extra);
  const events = [
    ev(0, 8, 30, 30, "Stand-up call", "jordan"), ev(0, 10, 30, 60, "Coffee with Sam", "jordan", { loc: "Maple Street Café" }), ev(0, 16, 0, 45, "Piano lesson", "ava"), ev(0, 18, 0, 90, "Soccer practice", "leo", { loc: "Westside Fields" }),
    ev(1, 8, 15, 45, "Dentist – Ava", "ava"), ev(1, 15, 30, 60, "Science fair setup", "ava"), ev(1, 18, 30, 60, "Pizza night", "all"),
    ev(2, 9, 0, 120, "Leo's swim practice", "leo"), ev(2, 19, 0, 120, "Book club", "jordan"),
    ev(3, 0, 0, 0, "Grandma visiting", "all", { allDay: true }), ev(3, 9, 0, 180, "Swim meet", "leo"),
    ev(4, 0, 0, 0, "Grandma visiting", "all", { allDay: true }), ev(4, 8, 30, 90, "Pancake breakfast", "all"),
    ev(5, 11, 0, 60, "Car service", "jordan"), ev(6, 0, 0, 0, "No school – teacher day", "ava", { allDay: true })];
  const days = ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"], dnames = ["Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday"];
  const hi = [58, 52, 49, 55, 61, 57, 38], lo = [34, 37, 31, 30, 35, 36, 27], code = ["partly", "rain", "cloud", "sun", "sun", "partly", "snow"], pop = [0, 60, 5, 5, 5, 5, 70];
  const temp = h => Math.round(49 + 11 * Math.sin((h - 9) / 24 * 2 * Math.PI));        // the demo weather's curve, h = hour of the day
  const fmt = (h, m, ap = true) => { const H = ((h + 11) % 12) + 1; return H + (m ? ":" + String(m).padStart(2, "0") : "") + (ap ? (h < 12 ? " AM" : " PM") : ""); };
  return {
    people, events, days, dnames, hi, lo, code, pop, temp, fmt,
    now: { h: 9, m: 24, dow: "Thursday", date: "November 19", month: "November", dom: 19, temp: 49, cond: "Mostly clear", hi: 58, lo: 34, sunrise: [6, 53], sunset: [16, 39], moon: "Waxing gibbous", rainNote: "Dry for the next 12 hours", city: "Lakewood", wind: "6 mph NW", humidity: 41, aqi: 24 },
    grocery: ["Milk", "Eggs", "Sourdough bread", "Coffee beans", "Bananas", "Spinach", "Greek yogurt", "Chicken thighs", "Sparkling water", "Parmesan"],
    groceryDone: ["Milk", "Bananas"],
    chores: [{ t: "Pack lunches", who: "jordan", done: true }, { t: "Feed the dog", who: "leo", done: true }, { t: "Water the plants", who: "ava", done: false }, { t: "Take out the recycling", who: "leo", done: false }, { t: "Fold the laundry", who: "jordan", done: false }, { t: "Practice piano", who: "ava", done: false }],
    dinner: { t: "Lemon herb chicken", sub: "Roast chicken thighs with potatoes", mins: 40, note: "Chicken thighs are on sale at Corner Market · $1.99/lb", steps: ["Heat the oven to 425°F.", "Toss the chicken with oil, lemon, garlic and herbs.", "Spread on a sheet pan with the potatoes.", "Roast 35 to 40 minutes, until the skin is crisp."] },
    countdown: { t: "Thanksgiving", n: 7, unit: "days" },
    home: [{ t: "Front door", v: "Locked", on: true, ic: "lock" }, { t: "Garage", v: "Closed", on: true, ic: "warehouse" }, { t: "Porch light", v: "On", on: true, ic: "lightbulb" }, { t: "Kitchen light", v: "Off", on: false, ic: "lightbulb" }, { t: "Thermostat", v: "68°", on: true, ic: "thermometer" }],
    tip: "Peanuts aren't nuts. They're legumes, like peas and lentils.",
    meta: { id: "household-v1", moment: "Thursday 19 November, 9:24 AM, Mountain time", place: "Lakewood" }
  };
})();
