/* Original procedural scenery for the lab (drawn here: gradients, ridges, soft grain). No photographs, no downloads. */
window.ART = (() => {
  const enc = s => "data:image/svg+xml," + encodeURIComponent(s);
  // ridge(): layered mountains under a gradient sky with a sun/moon disc. opts: sky [top,bottom], disc {x,y,r,c}, layers [[color, base, amp, seedShift]]
  function ridge(o) {
    const W = o.w || 1920, H = o.h || 1080, rnd = s => { let a = s; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
    const path = (base, amp, seed) => { const r = rnd(seed), pts = []; let y = base; const n = 14; for (let i = 0; i <= n; i++) { y = base + (r() - .5) * 2 * amp; pts.push([i / n * W, y]); }
      let d = "M0 " + H + " L0 " + pts[0][1]; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; d += " C" + cx + " " + y0 + " " + cx + " " + y1 + " " + x1 + " " + y1; } return d + " L" + W + " " + H + "Z"; };
    const stars = (o.stars ? [...Array(o.stars)].map((_, i) => '<circle cx="' + ((i * 397) % W) + '" cy="' + ((i * 211) % (H * .5)) + '" r="' + (1 + i % 2) + '" fill="#fff" opacity="' + (.25 + (i % 5) / 10) + '"/>').join("") : "");
    const d = o.disc ? '<circle cx="' + o.disc.x + '" cy="' + o.disc.y + '" r="' + o.disc.r + '" fill="' + o.disc.c + '"/><circle cx="' + o.disc.x + '" cy="' + o.disc.y + '" r="' + o.disc.r * 3 + '" fill="url(#gl)" />' : "";
    return enc('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="' + o.sky[0] + '"/><stop offset=".75" stop-color="' + o.sky[1] + '"/></linearGradient>' +
      (o.disc ? '<radialGradient id="gl"><stop offset="0" stop-color="' + o.disc.c + '" stop-opacity=".45"/><stop offset="1" stop-color="' + o.disc.c + '" stop-opacity="0"/></radialGradient>' : "") + '</defs><rect width="' + W + '" height="' + H + '" fill="url(#s)"/>' + stars + d +
      o.layers.map(l => '<path d="' + path(l[1] * H, l[2] * H, l[3]) + '" fill="' + l[0] + '"/>').join("") + '</svg>');
  }
  return { enc, ridge,
    goldenHour: () => ridge({ sky: ["#2b3f6e", "#f2a65a"], disc: { x: 820, y: 560, r: 70, c: "#fff1cf" }, layers: [["#6a5a7e", .66, .05, 3], ["#4b4a6a", .74, .05, 11], ["#2c3050", .84, .04, 5], ["#171b30", .94, .03, 9]] }),
    morning: () => ridge({ sky: ["#8fb8de", "#f6e6cf"], disc: { x: 540, y: 430, r: 60, c: "#fffaf0" }, layers: [["#9db0c9", .64, .05, 2], ["#7d92b0", .74, .05, 7], ["#586f90", .84, .04, 13], ["#3a4c6b", .94, .03, 4]] }),
    dusk: () => ridge({ sky: ["#1d1f45", "#c4607a"], disc: { x: 1500, y: 600, r: 56, c: "#ffd7b0" }, stars: 60, layers: [["#4a3558", .7, .05, 6], ["#2e2447", .8, .05, 8], ["#181530", .92, .03, 12]] }),
    sage: () => ridge({ sky: ["#dfe6d3", "#f4efe2"], disc: { x: 1500, y: 360, r: 80, c: "#fff6dd" }, layers: [["#c5d0b4", .7, .04, 21], ["#a9ba94", .8, .04, 5], ["#86a07a", .9, .03, 17]] })
  };
})();
