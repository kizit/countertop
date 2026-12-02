/* Photo frame: photos from a shared album, one at a time. Styles: Full bleed (the usual look, the photo fills the box) and Matted (Editorial: the photo in a mat, like a print on the wall, with its caption printed underneath, never over the picture) */
Tile("photos", {
  title:"Photo frame", cat:"Photos & video", cls:"m-photos", every:1, size:[16, 12, 8, 6], feeds:["photos"], noFit:true,
  desc:"Shows the photos from an album or folder one at a time. Set it up in Setup → Photo albums (iCloud, a local folder, Nextcloud/ownCloud, Immich, Plex, Jellyfin or PhotoPrism).",
  css:`.m-photos.ps-matted{--mp:#101419;--mi:#e9ecf1;--mi2:#b9c1cb;display:flex;flex-direction:column;box-sizing:border-box;background:var(--mp);padding:max(10px,min(5.5%,34px)) max(10px,min(5.5%,34px)) max(10px,min(4%,26px))}
    html.light .m-photos.ps-matted{--mp:#f4f0e8;--mi:#1c2127;--mi2:#3c4650}
    .m-photos.ps-matted .win{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;box-shadow:0 0 0 1px rgba(128,128,128,.45);background:#000}
    .m-photos.ps-matted .cap{position:static;flex:0 0 auto;padding:12px 2px 0;background:none;color:var(--mi);font-family:Fraunces,Georgia,serif;font-style:italic;font-size:20px;line-height:1.25;flex-wrap:wrap;align-items:baseline;gap:2px 20px}
    .m-photos.ps-matted .cap span{color:var(--mi2);font-family:inherit;font-style:normal;font-size:15px;letter-spacing:.08em;text-transform:uppercase}
    .m-photos.ps-matted.nometa .cap span,.m-photos.ps-matted.nocap .cap{display:none}`,
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Full bleed", "Matted"], default:"Follow theme", fam:{standard:"Full bleed", editorial:"Matted"},
      help:"Full bleed: the photo fills the box. Matted: the photo sits in a mat like a print, with its caption printed underneath. Follow theme picks Matted for Editorial themes."},
    album:{type:"source", kind:"albums", label:"Album", default:""},
    every:{type:"int", label:"Seconds per photo", default:60, min:10, max:3600},
    shuffle:{type:"bool", label:"Shuffle", default:true},
    captions:{type:"bool", label:"Show captions", default:true},
    capName:{type:"bool", label:"Album name", default:true, when:{captions:true}},
    capDate:{type:"bool", label:"Date", default:true, when:{captions:true}},
    capCount:{type:"bool", label:"Photo count", default:true, when:{captions:true}}
  },

  // Matted: the caption is printed in the mat, so it must not eat the picture. The date and count go first, then the whole caption, when it would take more than a third of the box.
  matFit(el){
    const cap = el.querySelector(".cap"); if (!cap || !el.clientHeight) return;
    el.classList.remove("nometa", "nocap");
    if (cap.offsetHeight > el.clientHeight * .3) el.classList.add("nometa");
    if (cap.offsetHeight > el.clientHeight * .3) el.classList.add("nocap");
  },
  render(el){
    const s = this.s, P = STATE.albums[s.album || ""], matted = slug(styleOf(this)) === "matted";
    el.classList.toggle("ps-matted", matted);
    if (!P || !P.photos || !P.photos.length){
      const none = !(SOURCES.albums || []).length;
      const why = none ? "Add a photo album in Setup → Photo albums" : P && P.error ? "Couldn't load the album: " + P.error : "Loading photos…";
      el.innerHTML = '<div class="ph" data-keep><b>📷</b><div>' + esc(this.name) + '</div><small>' + esc(why) + '</small></div>';
      el._layers = null; el._shown = null;
      return;
    }
    if (el._layers !== (matted ? "matted" : true)){
      const layers = '<div class="blur" data-deco></div><div class="img" data-keep></div><div class="blur" data-deco style="opacity:0"></div><div class="img" data-keep style="opacity:0"></div>';
      el.innerHTML = matted ? '<div class="win">' + layers + '</div><div class="cap"></div>' : layers + '<div class="cap"></div>';
      el._layers = matted ? "matted" : true; el._shown = null; el._flip = 0; el._order = []; el._i = -1; el._errs = 0;
    }
    if (matted) this.matFit(el);
    if (el._shown && Date.now() - el._shownAt < (s.every || 60) * 1000 - 500) return;
    if (!el._order.length || el._order.length !== P.photos.length){
      el._order = P.photos.map((_, i) => i);
      if (s.shuffle) for (let i = el._order.length - 1; i > 0; i--){ const k = Math.floor(Math.random() * (i + 1)); [el._order[i], el._order[k]] = [el._order[k], el._order[i]]; }
      el._i = -1;
    }
    el._i = (el._i + 1) % el._order.length;
    const ph = P.photos[el._order[el._i]];
    const img = new Image();
    img.onload = () => {
      el._errs = 0;
      const blurs = el.querySelectorAll(".blur"), imgs = el.querySelectorAll(".img"), f = el._flip;
      if (imgs.length < 2) return;
      // show the whole photo on blurred bars when filling the box would crop away more than a quarter of it
      const pw = img.naturalWidth || ph.w, pht = img.naturalHeight || ph.h, bw = el.clientWidth, bh = el.clientHeight;
      const pa = pw && pht ? pw / pht : 0, ba = bw && bh ? bw / bh : 0;
      const portrait = pa && ba ? Math.min(pa, ba) / Math.max(pa, ba) < 0.75 : pht > pw;
      blurs[1 - f].style.backgroundImage = imgs[1 - f].style.backgroundImage = 'url("' + ph.url + '")';
      imgs[1 - f].classList.toggle("fit", portrait);
      blurs[1 - f].style.opacity = portrait ? "1" : "0"; imgs[1 - f].style.opacity = "1";
      blurs[f].style.opacity = "0"; imgs[f].style.opacity = "0";
      el._flip = 1 - f;
      const when = ph.date ? new Date(ph.date) : null;
      // dates follow the Language and formats setting (the default locale is the chosen one)
      const parts = [];
      if (s.capDate !== false && when && !isNaN(when)) parts.push(when.toLocaleDateString([], {month:"long", year:"numeric"}));
      if (s.capCount !== false) parts.push((el._i + 1) + " of " + el._order.length);
      el.querySelector(".cap").innerHTML = s.captions === false ? "" :
        (s.capName !== false ? esc(ph.caption || P.album || "") : "") + (parts.length ? "<span>" + esc(parts.join(" · ")) + "</span>" : "");
      if (matted) this.matFit(el);
    };
    img.onerror = () => {
      el._errs = (el._errs || 0) + 1;
      el._shownAt = Date.now() - Math.max(0, ((s.every || 60) - 5) * 1000);
      if (el._errs >= 2 && Date.now() - (el._reloadedAt || 0) > 60000 && typeof loadPhotos === "function"){
        el._reloadedAt = Date.now(); loadPhotos();
      }
    };
    img.src = ph.url;
    el._shown = ph.url; el._shownAt = Date.now();
  }
});
