(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => n.toLocaleString("de-DE"); // 1.203

  /* ---------- NAV ---------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("solid", window.scrollY > 60);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  $("#burger").addEventListener("click", () => nav.classList.toggle("open"));
  $$("#navLinks a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));

  const sections = $$("body > section[id]");
  const linkFor = id => $(`#navLinks a[href="#${id}"]`);
  const navObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      $$("#navLinks a").forEach(a => a.classList.remove("active"));
      const l = linkFor(e.target.id); if (l) l.classList.add("active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach(s => navObs.observe(s));

  /* ---------- REVEAL + one-shot animations ---------- */
  const onceHandlers = new Map();
  const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      const fn = onceHandlers.get(e.target);
      if (fn) { fn(); onceHandlers.delete(e.target); }
      revObs.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  const observeReveal = el => revObs.observe(el);
  $$(".reveal").forEach(observeReveal);
  const whenVisible = (el, fn) => { onceHandlers.set(el, fn); revObs.observe(el); };

  /* ---------- Counters ---------- */
  const animateCount = el => {
    const to = +el.dataset.to, dur = 1600, t0 = performance.now();
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  setTimeout(() => $$(".count").forEach(animateCount), 400);

  /* ---------- Households chart ---------- */
  const pop = $("#popChart");
  const maxH = Math.max(...HOUSEHOLDS.map(h => h.v));
  pop.innerHTML = HOUSEHOLDS.map(h =>
    `<div class="pop-col"><span class="pop-val">${h.v}</span><div class="pop-track"><div class="pop-bar" data-h="${(h.v / maxH) * 100}"></div></div><span class="pop-y">${h.y}.</span></div>`
  ).join("");
  whenVisible(pop.closest(".reveal"), () =>
    $$(".pop-bar", pop).forEach((b, i) => setTimeout(() => (b.style.height = b.dataset.h + "%"), i * 120)));

  /* ---------- Land bar ---------- */
  const total = LAND.reduce((s, l) => s + l.v, 0);
  const bar = $("#landBar");
  bar.innerHTML = LAND.map(l => `<div class="land-seg" style="background:${l.c}" data-w="${(l.v / total) * 100}" title="${l.k}: ${l.v} ha"></div>`).join("");
  $("#landLegend").innerHTML = LAND.map(l =>
    `<li><i style="background:${l.c}"></i>${l.k} <b>${l.v} ha</b> <span class="note">${((l.v / total) * 100).toFixed(1).replace(".", ",")}%</span></li>`).join("");
  whenVisible(bar.closest(".reveal"), () => $$(".land-seg", bar).forEach(s => (s.style.width = s.dataset.w + "%")));

  /* ---------- Transliteration ---------- */
  const L2C = { "Lj": "Љ", "LJ": "Љ", "lj": "љ", "Nj": "Њ", "NJ": "Њ", "nj": "њ", "Dž": "Џ", "DŽ": "Џ", "dž": "џ",
    A:"А",B:"Б",V:"В",G:"Г",D:"Д",Đ:"Ђ",E:"Е",Ž:"Ж",Z:"З",I:"И",J:"Ј",K:"К",L:"Л",M:"М",N:"Н",O:"О",P:"П",R:"Р",S:"С",T:"Т",Ć:"Ћ",U:"У",F:"Ф",H:"Х",C:"Ц",Č:"Ч",Š:"Ш",
    a:"а",b:"б",v:"в",g:"г",d:"д",đ:"ђ",e:"е",ž:"ж",z:"з",i:"и",j:"ј",k:"к",l:"л",m:"м",n:"н",o:"о",p:"п",r:"р",s:"с",t:"т",ć:"ћ",u:"у",f:"ф",h:"х",c:"ц",č:"ч",š:"ш" };
  const C2L = {}; Object.entries(L2C).forEach(([l, c]) => { if (!(c in C2L) || l.length === 2 && l[1] === l[1].toLowerCase()) C2L[c] = l; });
  const ROMAN = /^[IVXLCDM]+\.?$/;
  const toCyr = str => str.replace(/[A-Za-zČĆŽŠĐčćžšđ]+/g, w => {
    if (ROMAN.test(w) || /^(AI|CC|BY|SA|OSM)$/.test(w)) return w;
    return w.replace(/Lj|LJ|lj|Nj|NJ|nj|Dž|DŽ|dž|./g, ch => L2C[ch] ?? ch);
  });
  const toLat = str => [...str].map(ch => C2L[ch] ?? ch).join("");
  const norm = s => toLat(s).toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/[̀-ͯ]/g, "");

  let script = "lat";
  try { script = localStorage.getItem("pec-script") || "lat"; } catch (_) {}
  const originals = new WeakMap();
  const SKIP = new Set(["SCRIPT", "STYLE", "IFRAME"]);
  const translit = root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        const p = n.parentElement;
        if (!p || SKIP.has(p.tagName) || p.closest(".no-tr,.credits ul,.script-toggle")) return NodeFilter.FILTER_REJECT;
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      if (!originals.has(n)) originals.set(n, n.nodeValue);
      const o = originals.get(n);
      n.nodeValue = script === "cyr" ? toCyr(o) : o;
    });
    $$("[placeholder],[alt],[title],[aria-label]", root).forEach(el => {
      ["placeholder", "alt", "title", "aria-label"].forEach(a => {
        if (!el.hasAttribute(a)) return;
        const key = "orig_" + a.replace("-", "_");
        if (!el.dataset[key]) el.dataset[key] = el.getAttribute(a);
        el.setAttribute(a, script === "cyr" ? toCyr(el.dataset[key]) : el.dataset[key]);
      });
    });
  };
  const setScript = s => {
    script = s;
    try { localStorage.setItem("pec-script", s); } catch (_) {}
    document.documentElement.lang = s === "cyr" ? "sr-Cyrl" : "sr-Latn";
    $$("#scriptToggle span").forEach(sp => sp.classList.toggle("on", sp.dataset.s === s));
    document.title = s === "cyr" ? toCyr("Pečenjevce — selo na Jablanici") : "Pečenjevce — selo na Jablanici";
    translit(document.body);
  };
  $("#scriptToggle").addEventListener("click", () => setScript(script === "lat" ? "cyr" : "lat"));

  /* ---------- Clans ---------- */
  const FILTERS = [
    { k: "all", t: "Svi rodovi", f: () => true },
    { k: "kr", t: "Iz Krive Reke", f: c => c.od === "Kriva Reka" },
    { k: "other", t: "Iz drugih mesta", f: c => c.od && c.od !== "Kriva Reka" && !c.romi },
    { k: "unk", t: "Nepoznatog porekla", f: c => !c.od && !c.romi && !c.izumrli },
    { k: "romi", t: "Romski rodovi", f: c => c.romi },
    { k: "izumrli", t: "Izumrli", f: c => c.izumrli },
  ];
  let activeF = "all";
  const fBox = $("#clanFilters");
  fBox.innerHTML = FILTERS.map(f => `<button class="chip${f.k === "all" ? " on" : ""}" data-k="${f.k}">${f.t}</button>`).join("");
  fBox.addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    activeF = b.dataset.k;
    $$(".chip", fBox).forEach(c => c.classList.toggle("on", c === b));
    renderClans();
  });
  const pin = '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>';
  const input = $("#clanSearch");
  const plural = n => (n % 10 === 1 && n % 100 !== 11) ? "rod" : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? "roda" : "rodova";
  const renderClans = () => {
    const q = norm(input.value.trim());
    const filt = FILTERS.find(f => f.k === activeF).f;
    const list = CLANS.filter(filt).filter(c => !q || norm(c.rod).includes(q) || c.prez.some(p => norm(p).includes(q)) || (c.od && norm(c.od).includes(q)));
    const grid = $("#clanGrid");
    if (!list.length) {
      grid.innerHTML = `<div class="clan-empty">Nema roda sa tim prezimenom u zapisu iz 1977. Možda je vaša porodica stigla kasnije — pišite nam da je dodamo!</div>`;
    } else {
      grid.innerHTML = list.map((c, i) => {
        const hitP = q && c.prez.some(p => norm(p).includes(q));
        const prez = c.prez.map(p => q && norm(p).includes(q) ? `<mark>${p}</mark>` : `<span>${p}</span>`).join("");
        const from = c.od ? `<p class="from">${pin}${c.od}${c.kad ? " · " + c.kad : ""}</p>`
          : `<p class="from unk">${c.izumrli ? "Izumrli rod" : c.romi ? "Romski rod" : "Nepoznatog porekla"}</p>`;
        return `<article class="clan${hitP ? " hit" : ""}" style="animation-delay:${Math.min(i, 20) * 25}ms"><h4>${c.rod}</h4>${from}${prez ? `<div class="prez">${prez}</div>` : ""}${c.note ? `<p class="cnote">${c.note}</p>` : ""}</article>`;
      }).join("");
    }
    const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
    $("#clanCount").innerHTML = q
      ? `Pronađeno: ${list.length} ${plural(list.length)} za „<span class="no-tr">${esc(input.value.trim())}</span>“`
      : `${list.length} ${plural(list.length)}`;
    if (script === "cyr") { translit(grid); translit($("#clanCount")); }
  };
  input.addEventListener("input", renderClans);
  renderClans();

  /* origins */
  const counts = {};
  CLANS.forEach(c => { if (c.od && !c.od.startsWith("„")) counts[c.od] = (counts[c.od] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = sorted.filter(([, n]) => n > 1);
  const rest = sorted.filter(([, n]) => n === 1);
  const rows = [...top, [`Ostala mesta (${rest.length})`, rest.length]];
  const maxO = Math.max(...rows.map(r => r[1]));
  const ob = $("#originBars");
  ob.innerHTML = rows.map(([k, n]) => `<li><span>${k}</span><div class="ob"><i data-w="${(n / maxO) * 100}"></i></div><b>${n}</b></li>`).join("")
    + `<li class="note" style="grid-template-columns:1fr"><span>Ostala mesta: ${rest.map(r => r[0]).join(", ")}.</span></li>`;
  whenVisible(ob.closest(".reveal"), () => $$(".ob i", ob).forEach((i, k) => setTimeout(() => (i.style.width = i.dataset.w + "%"), k * 100)));

  /* toponyms */
  const sizes = [18, 19, 21, 23];
  $("#topoCloud").innerHTML = TOPONYMS.map((t, i) => `<span style="font-size:${sizes[(i * 7 + t.length) % sizes.length]}px">${t}</span>`).join("");

  /* ---------- Gallery + Lightbox ---------- */
  const gal = $("#gallery");
  gal.innerHTML = GALLERY.map((g, i) => `<button data-i="${i}"><img src="assets/img/${g.f}.jpg" alt="${g.t}" loading="lazy"><span>${g.t}</span></button>`).join("");
  const lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $("figcaption", lb);
  let cur = 0;
  const show = i => {
    cur = (i + GALLERY.length) % GALLERY.length;
    const g = GALLERY[cur], c = CREDITS[g.f];
    lbImg.src = `assets/img/${g.f}.jpg`; lbImg.alt = g.t;
    const title = script === "cyr" ? toCyr(g.t) : g.t;
    lbCap.innerHTML = `${title}<small>${c ? `Foto: ${c.a} · ${c.l}` : ""}</small>`;
  };
  gal.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; show(+b.dataset.i); lb.hidden = false; document.body.style.overflow = "hidden"; });
  const close = () => { lb.hidden = true; document.body.style.overflow = ""; };
  $(".lb-close", lb).onclick = close;
  $(".lb-prev", lb).onclick = () => show(cur - 1);
  $(".lb-next", lb).onclick = () => show(cur + 1);
  lb.addEventListener("click", e => { if (e.target === lb) close(); });
  document.addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  });

  /* ---------- Credits ---------- */
  $("#credits").innerHTML = Object.entries(CREDITS).map(([k, c]) =>
    `<li><a href="${c.u}" target="_blank" rel="noopener">${k}</a> — ${c.a}, ${c.l}</li>`).join("");

  if (script === "cyr") setScript("cyr");
})();
