(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => n.toLocaleString("de-DE");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ================= Transliteration (Lat ⇄ Ćir) ================= */
  const L2C = { Lj:"Љ", LJ:"Љ", lj:"љ", Nj:"Њ", NJ:"Њ", nj:"њ", "Dž":"Џ", "DŽ":"Џ", "dž":"џ",
    A:"А",B:"Б",V:"В",G:"Г",D:"Д",Đ:"Ђ",E:"Е",Ž:"Ж",Z:"З",I:"И",J:"Ј",K:"К",L:"Л",M:"М",N:"Н",O:"О",P:"П",R:"Р",S:"С",T:"Т",Ć:"Ћ",U:"У",F:"Ф",H:"Х",C:"Ц",Č:"Ч",Š:"Ш",
    a:"а",b:"б",v:"в",g:"г",d:"д",đ:"ђ",e:"е",ž:"ж",z:"з",i:"и",j:"ј",k:"к",l:"л",m:"м",n:"н",o:"о",p:"п",r:"р",s:"с",t:"т",ć:"ћ",u:"у",f:"ф",h:"х",c:"ц",č:"ч",š:"ш" };
  const C2L = {}; Object.entries(L2C).forEach(([l, c]) => { if (!(c in C2L) || (l.length === 2 && l[1] === l[1].toLowerCase())) C2L[c] = l; });
  const toCyr = s => s.replace(/[A-Za-zČĆŽŠĐčćžšđ]+/g, w =>
    /^[IVXLCDM]+$/.test(w) || /^(AI|CC|BY|SA|LE)$/.test(w) ? w : w.replace(/Lj|LJ|lj|Nj|NJ|nj|Dž|DŽ|dž|./g, ch => L2C[ch] ?? ch));
  const toLat = s => [...s].map(ch => C2L[ch] ?? ch).join("");
  const norm = s => toLat(s).toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/[̀-ͯ]/g, "");

  let script = "lat";
  try { script = localStorage.getItem("pec-script") || "lat"; } catch (_) {}
  const T = s => (script === "cyr" ? toCyr(s) : s);
  const originals = new WeakMap();
  const translit = root => {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        const p = n.parentElement;
        if (!p || /SCRIPT|STYLE/.test(p.tagName) || p.closest(".no-tr,.credits ul,.script-toggle")) return NodeFilter.FILTER_REJECT;
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => {
      if (!originals.has(n)) originals.set(n, n.nodeValue);
      n.nodeValue = T(originals.get(n));
    });
    $$("[placeholder],[alt],[aria-label]", root).forEach(el => ["placeholder", "alt", "aria-label"].forEach(a => {
      if (!el.hasAttribute(a)) return;
      const k = "o" + a.replace("-", "");
      if (!el.dataset[k]) el.dataset[k] = el.getAttribute(a);
      el.setAttribute(a, T(el.dataset[k]));
    }));
  };
  const setScript = s => {
    script = s;
    try { localStorage.setItem("pec-script", s); } catch (_) {}
    document.documentElement.lang = s === "cyr" ? "sr-Cyrl" : "sr-Latn";
    $$("#scriptToggle span").forEach(sp => sp.classList.toggle("on", sp.dataset.s === s));
    document.title = T("Pečenjevce — selo na Jablanici");
    translit(document.body);
    if (hasGsap) ScrollTrigger.refresh();
  };
  $("#scriptToggle").addEventListener("click", () => setScript(script === "lat" ? "cyr" : "lat"));

  /* ================= Smooth scroll (Lenis) ================= */
  let lenis = null;
  if (!reduce && typeof Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    if (hasGsap) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    }
  }
  const scrollTo = target => lenis ? lenis.scrollTo(target, { offset: 0, duration: 1.4 }) : $(target)?.scrollIntoView({ behavior: "smooth" });
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href"); if (id.length < 2 || !$(id)) return;
    e.preventDefault(); closeMenu(); scrollTo(id);
  }));

  /* ================= Announcement + header ================= */
  const header = $("#header"), announce = $("#announce");
  const setHdrTop = () => header.style.setProperty("--hdr-top", announce.isConnected ? announce.offsetHeight + "px" : "0px");
  setHdrTop(); addEventListener("resize", setHdrTop);
  $(".announce-x").addEventListener("click", () => { announce.remove(); setHdrTop(); $(".hero").style.height = "100svh"; hasGsap && ScrollTrigger.refresh(); });
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY, past = y > (announce.isConnected ? announce.offsetHeight : 0) + 10;
    header.classList.toggle("scrolled", past);
    header.classList.toggle("hide", y > lastY && y > 400 && !document.body.classList.contains("menu-lock"));
    lastY = y;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const menu = $("#menu"), menuBtn = $("#menuBtn");
  const closeMenu = () => {
    menu.classList.remove("open"); header.classList.remove("menu-open");
    document.body.classList.remove("menu-lock"); menuBtn.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true"); lenis?.start();
  };
  menuBtn.addEventListener("click", () => {
    if (menu.classList.contains("open")) return closeMenu();
    menu.classList.add("open"); header.classList.add("menu-open"); document.body.classList.add("menu-lock");
    menuBtn.setAttribute("aria-expanded", "true"); menu.setAttribute("aria-hidden", "false"); lenis?.stop();
  });
  addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });

  /* ================= Lightbox ================= */
  const lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $("figcaption", lb);
  let lbList = [], lbI = 0;
  const lbShow = i => {
    lbI = (i + lbList.length) % lbList.length;
    const it = lbList[lbI], c = CREDITS[it.f];
    lbImg.src = it.src; lbImg.alt = it.cap;
    lbCap.innerHTML = `${T(it.cap)}<small>${c ? `Foto: ${c.a} · ${c.l}` : it.ai ? "AI vizual" : ""}</small>`;
  };
  const openLb = (list, i) => { lbList = list; lbShow(i); lb.hidden = false; lenis?.stop(); };
  const closeLb = () => { lb.hidden = true; lenis?.start(); };
  $(".lb-close", lb).onclick = closeLb;
  $(".lb-prev", lb).onclick = () => lbShow(lbI - 1);
  $(".lb-next", lb).onclick = () => lbShow(lbI + 1);
  lb.addEventListener("click", e => { if (e.target === lb) closeLb(); });
  addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb(); if (e.key === "ArrowLeft") lbShow(lbI - 1); if (e.key === "ArrowRight") lbShow(lbI + 1);
  });
  const imgSrc = p => p.includes("/") ? `assets/${p}.jpg` : `assets/img/${p}.jpg`;

  /* ================= Hero ================= */
  const title = $(".hero-title");
  const splitChars = el => {
    const txt = el.textContent; el.setAttribute("aria-label", txt);
    el.innerHTML = txt.split(" ").map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="ch">${c}</span>`).join("")}</span>`).join(" ");
  };
  if (hasGsap && !reduce) {
    splitChars(title);
    gsap.to(".hero-title .ch", { y: 0, opacity: 1, duration: 1.2, ease: "expo.out", stagger: 0.035, delay: 0.15 });
    gsap.from([".hero-sub", ".hero .pill"], { y: 24, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.1, delay: 0.55 });
    gsap.from(".hero-bar", { yPercent: 100, duration: 1.1, ease: "expo.out", delay: 0.7 });
    gsap.to(".hero-video", { scale: 1, duration: 2.4, ease: "power3.out" });
    gsap.to(".hero-video", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-inner", { y: -80, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "60% top", scrub: true } });
  } else { $(".hero-video").style.transform = "none"; }
  const animateCount = el => {
    const to = +el.dataset.to, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 1800), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(Math.round(to * e)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  setTimeout(() => $$(".count").forEach(animateCount), 700);

  /* ================= Segmented control helper ================= */
  const makeSeg = (box, items, onPick, start = 0) => {
    box.innerHTML = `<span class="seg-ind"></span>` + items.map((t, i) => `<button role="tab" data-i="${i}" aria-selected="${i === start}">${t}</button>`).join("");
    const ind = $(".seg-ind", box);
    const move = i => {
      const b = $$("button", box)[i];
      ind.style.width = b.offsetWidth + "px"; ind.style.transform = `translateX(${b.offsetLeft}px)`;
      $$("button", box).forEach((x, k) => x.setAttribute("aria-selected", k === i));
    };
    // Edge fades show there are more tabs when the control is wider than the screen
    const edges = () => {
      const max = box.scrollWidth - box.clientWidth;
      box.classList.toggle("more-l", box.scrollLeft > 4);
      box.classList.toggle("more-r", max > 4 && box.scrollLeft < max - 4);
    };
    box.addEventListener("scroll", edges, { passive: true });
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      move(+b.dataset.i); onPick(+b.dataset.i);
      box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
    });
    addEventListener("resize", () => { move(+($('[aria-selected="true"]', box)?.dataset.i || 0)); edges(); });
    document.fonts?.ready.then(() => { move(start); edges(); });
    requestAnimationFrame(() => { move(start); edges(); });
    // One-time "peek": nudge the strip so people notice it scrolls
    if (!reduce) {
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return; io.disconnect();
        if (box.scrollWidth - box.clientWidth < 4) return;
        setTimeout(() => { box.scrollTo({ left: 60, behavior: "smooth" }); setTimeout(() => box.scrollTo({ left: 0, behavior: "smooth" }), 650); }, 400);
      }), { threshold: 0.9 });
      io.observe(box);
    }
    return move;
  };

  /* ================= Sights ================= */
  let sIdx = 0, sImg = 0;
  const track = $("#sightTrack"), stage = $(".stage");
  const dots = document.createElement("div"); dots.className = "stage-dots"; stage.appendChild(dots);
  const renderSight = () => {
    const s = SIGHTS[sIdx];
    $("#sightTitle").textContent = s.title;
    $("#sightChips").innerHTML = s.chips.map((c, i) => `<li style="animation-delay:${i * 60}ms">${c}</li>`).join("");
    $("#sightDesc").textContent = s.desc;
    track.innerHTML = s.imgs.map((f, i) => `<img src="${imgSrc(f)}" alt="${s.title}" ${i ? 'loading="lazy"' : ""}>`).join("");
    dots.innerHTML = s.imgs.length > 1 ? s.imgs.map(() => "<i></i>").join("") : "";
    sImg = 0; showSightImg();
    $(".arrows").style.visibility = s.imgs.length > 1 ? "visible" : "hidden";
    $("#sightTitle").classList.remove("fade-swap"); void $("#sightTitle").offsetWidth; $("#sightTitle").classList.add("fade-swap");
    if (script === "cyr") { translit($("#znamenitosti")); }
  };
  const showSightImg = () => {
    $$("img", track).forEach((im, i) => im.classList.toggle("on", i === sImg));
    $$("i", dots).forEach((d, i) => d.classList.toggle("on", i === sImg));
  };
  makeSeg($("#sightTabs"), SIGHTS.map(s => s.tab), i => { sIdx = i; renderSight(); });
  $("#sightPrev").onclick = () => { const n = SIGHTS[sIdx].imgs.length; sImg = (sImg - 1 + n) % n; showSightImg(); };
  $("#sightNext").onclick = () => { const n = SIGHTS[sIdx].imgs.length; sImg = (sImg + 1) % n; showSightImg(); };
  $("#sightMore").onclick = () => openLb(SIGHTS[sIdx].imgs.map(f => ({ src: imgSrc(f), cap: SIGHTS[sIdx].title, f })), sImg);
  renderSight();
  if (hasGsap && !reduce) gsap.from(".stage", { scale: 0.92, ease: "none", scrollTrigger: { trigger: ".stage", start: "top bottom", end: "top 35%", scrub: true } });

  /* ================= Marquee ================= */
  const cards = FACTS.map(([b, s]) => `<div class="fact-card"><b>${b}</b><span>${s}</span></div>`).join("");
  $("#marquee").innerHTML = cards + cards.replace(/class="fact-card"/g, 'class="fact-card" aria-hidden="true"');

  /* ================= Fill text ================= */
  const fill = $("#fillText");
  const fillWords = () => {
    const words = fill.textContent.trim().split(/\s+/);
    fill.innerHTML = words.map(w => `<span class="w">${w}</span> `).join("");
    return $$(".w", fill);
  };
  let fws = fillWords();
  const paintFill = p => { const n = Math.round(p * fws.length); fws.forEach((w, i) => w.classList.toggle("on", i < n)); };
  if (hasGsap && !reduce) ScrollTrigger.create({ trigger: ".statement", start: "top 80%", end: "bottom 45%", scrub: true, onUpdate: s => paintFill(s.progress) });
  else paintFill(1);

  /* ================= Expand + legends ================= */
  const LEGENDS = [
    "Neki ban je krenuo u boj na Bojniku. Pre bitke naredio je da mu se spremi pečenje kod manastira Svete Marije, na brdu Bela Glava, baš u sredini današnjeg sela.",
    "Turci su selo zapalili zajedno sa stanovnicima. Preživeli, opečeni i sprženi, dali su selu ime po svojoj nesreći.",
    "Pečenezi, tursko-tatarsko pleme, u XI veku prodrli su do Soluna. Potučene od Vizantinaca, Vizantija ih je naselila oko Niša, Ovčeg polja i današnje Sofije.",
  ];
  const lt = $("#legendText");
  const setLegend = i => {
    $$(".lg-ic").forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-selected", k === i); });
    lt.style.opacity = 0;
    setTimeout(() => { lt.textContent = T(LEGENDS[i]); lt.style.opacity = 1; }, 180);
  };
  $$(".lg-ic").forEach(b => b.addEventListener("click", () => setLegend(+b.dataset.i)));
  lt.textContent = LEGENDS[0];
  if (hasGsap && !reduce) {
    const frame = $("#expandFrame"), fImg = $("#expandFrame > img"), shade = $("#expandShade"), content = $("#expandContent");
    const clamp01 = v => Math.max(0, Math.min(1, v));
    const io = gsap.parseEase("power2.inOut");
    const paintExpand = p => {
      const small = innerWidth < 900;
      const [iy, ix] = small ? [22, 12] : [18, 26];
      const e = io(clamp01(p / 0.62));
      const r = 16 * (1 - e);
      frame.style.clipPath = `inset(${iy * (1 - e)}% ${ix * (1 - e)}% ${iy * (1 - e)}% ${ix * (1 - e)}% round ${r}px)`;
      fImg.style.transform = `scale(${1.25 - 0.25 * e})`;
      shade.style.opacity = clamp01((p - 0.42) / 0.25);
      const c = clamp01((p - 0.55) / 0.2);
      content.style.opacity = c; content.style.transform = `translateY(${30 * (1 - c)}px)`;
    };
    paintExpand(0);
    ScrollTrigger.create({ trigger: ".expand", start: "top top", end: "bottom bottom", scrub: true, onUpdate: s => paintExpand(s.progress), onRefresh: s => paintExpand(s.progress) });
  }

  /* ================= Horizontal timeline ================= */
  const ht = $("#histTrack"), hN = TIMELINE.length, pad2 = n => String(n).padStart(2, "0");
  ht.innerHTML = TIMELINE.map((t, i) => `
    <li class="hcard">
      <div class="hcard-img"><img src="assets/${t.img}.jpg" alt="${t.t}" loading="lazy"></div>
      <p class="hcard-year">${t.y}</p>
      <h3 class="hcard-title">${t.t}</h3>
      <p class="hcard-text">${t.d}</p>
    </li>`).join("");
  $("#histAll").textContent = pad2(hN);
  const cardsH = $$(".hcard", ht);
  const setHist = p => {
    $("#histFill").style.transform = `scaleX(${p})`;
    const best = Math.round(p * (hN - 1));
    $("#histNow").textContent = pad2(best + 1);
    cardsH.forEach((c, i) => c.classList.toggle("on", i === best));
  };
  if (hasGsap && !reduce) {
    const dist = () => Math.max(0, ht.scrollWidth - innerWidth);
    gsap.to(ht, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: ".hist", start: "top top", end: () => "+=" + dist(), pin: ".hist-pin", scrub: 0.6,
        anticipatePin: 1, invalidateOnRefresh: true, onUpdate: s => setHist(s.progress)
      }
    });
    setHist(0);
  } else {
    ht.style.overflowX = "auto";
    ht.addEventListener("scroll", () => setHist(ht.scrollLeft / Math.max(1, ht.scrollWidth - ht.clientWidth)));
    setHist(0);
  }

  /* ================= Collage + flip counter + land ================= */
  const g = GALLERY.map(x => ({ src: imgSrc(x.f), cap: x.t, f: x.f }));
  const nCols = innerWidth < 700 ? 3 : 5;
  const cols = Array.from({ length: nCols }, () => []);
  g.forEach((it, i) => cols[i % nCols].push(i));
  $("#collage").innerHTML = cols.map(c => {
    const list = [...c, ...c];
    return `<div class="col">${list.map(i => `<button data-i="${i}"><img src="${g[i].src}" alt="${g[i].cap}" loading="lazy"></button>`).join("")}</div>`;
  }).join("");
  $("#collage").addEventListener("click", e => { const b = e.target.closest("button"); if (b) openLb(g, +b.dataset.i); });
  if (hasGsap && !reduce) {
    $$(".col").forEach((c, i) => {
      const dir = i % 2 ? 1 : -1, amt = 80 + (i % 3) * 60;
      gsap.fromTo(c, { y: dir * -amt - 120 }, { y: dir * amt - 120, ease: "none", scrollTrigger: { trigger: ".collage", start: "top bottom", end: "bottom top", scrub: true } });
    });
  } else $$(".col").forEach(c => (c.style.transform = "translateY(-120px)"));

  const flip = $("#flip"), num = "1377";
  flip.innerHTML = [...num].map(() => `<span class="d"><span class="reel">${"0123456789".split("").map(d => `<span>${d}</span>`).join("")}</span></span>`).join("");
  const runFlip = () => $$(".reel", flip).forEach((r, i) => setTimeout(() => (r.style.transform = `translateY(-${(+num[i]) * 10}%)`), i * 140));
  const total = LAND.reduce((s, l) => s + l.v, 0);
  $("#landBar").innerHTML = LAND.map(l => `<div class="land-seg" style="background:${l.c}" data-w="${(l.v / total) * 100}" title="${l.k}: ${l.v} ha"></div>`).join("");
  $("#landLegend").innerHTML = LAND.map(l => `<li><i style="background:${l.c}"></i>${l.k} <b>${l.v} ha</b></li>`).join("");
  const runLand = () => $$(".land-seg").forEach(s => (s.style.width = s.dataset.w + "%"));
  const once = (el, fn) => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(); io.disconnect(); } }), { threshold: 0.4 }); io.observe(el); };
  once($(".counter-wrap"), runFlip); once($(".land"), runLand);

  /* ================= Stories ================= */
  const sw = $("#stories"), bars = $("#storyBars");
  sw.innerHTML = STORIES.map(s => `<img src="assets/${s.img}.jpg" alt="${s.lbl}" loading="lazy">`).join("") ;
  bars.innerHTML = STORIES.map((s, i) => `<button aria-label="${s.lbl}"><i></i></button>`).join("");
  const badge = document.createElement("span"); badge.className = "ai-badge"; badge.textContent = "AI vizual · zameniti"; $(".stories").appendChild(badge);
  // Scroll-driven: section pins, each story gets one "screen" of scrolling.
  const N = STORIES.length;
  let stI = -1;
  const barEls = $$("i", bars);
  const setStory = i => {
    if (i === stI) return;
    stI = i;
    const s = STORIES[stI];
    $$("img", sw).forEach((im, k) => im.classList.toggle("on", k === stI));
    ["#storyTitle", "#storyText", "#storyLabel"].forEach(sel => { const el = $(sel); el.classList.remove("fade-swap"); void el.offsetWidth; el.classList.add("fade-swap"); });
    $("#storyTitle").textContent = T(s.t); $("#storyText").textContent = T(s.d);
    $("#storyLabel").textContent = T(`0${stI + 1}. ${s.lbl}`);
    badge.style.display = s.ai ? "" : "none";
  };
  const paintBars = f => barEls.forEach((b, k) => (b.style.width = Math.max(0, Math.min(1, f - k)) * 100 + "%"));
  setStory(0); paintBars(0);
  if (hasGsap && !reduce) {
    const stST = ScrollTrigger.create({
      trigger: ".stories", start: "top top", end: () => "+=" + N * innerHeight * 0.9,
      pin: true, anticipatePin: 1,
      onUpdate: s => { const f = s.progress * N; setStory(Math.min(N - 1, Math.floor(f))); paintBars(f); }
    });
    bars.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const i = $$("button", bars).indexOf(b);
      const y = stST.start + (stST.end - stST.start) * ((i + 0.05) / N);
      lenis ? lenis.scrollTo(y, { duration: 1.1 }) : window.scrollTo(0, y);
    });
  } else {
    bars.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const i = $$("button", bars).indexOf(b); setStory(i); paintBars(i + 1); });
  }

  /* ================= Clans ================= */
  const FILTERS = [
    { t: "Svi", f: () => true },
    { t: "Kriva Reka", f: c => c.od === "Kriva Reka" },
    { t: "Druga mesta", f: c => (c.od && c.od !== "Kriva Reka" && !c.romi) || c.drugoMesto },
    { t: "Nepoznato", f: c => !c.od && !c.romi && !c.izumrli && !c.drugoMesto },
    { t: "Romski", f: c => c.romi },
    { t: "Izumrli", f: c => c.izumrli },
  ];
  let fI = 0;
  const input = $("#clanSearch");
  const plural = n => (n % 10 === 1 && n % 100 !== 11) ? "rod" : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? "roda" : "rodova";
  const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  // Show only the first few clans until "Prikaži sve" is pressed: 6 on small screens, 15 on desktop
  const smallMQ = matchMedia("(max-width: 900px)");
  const clanPreview = () => (smallMQ.matches ? 6 : 15);
  let clansOpen = false;
  const moreBtn = $("#clanMore");
  const renderClans = () => {
    const q = norm(input.value.trim());
    const list = CLANS.filter(FILTERS[fI].f).filter(c => !q || norm(c.rod).includes(q) || c.prez.some(p => norm(p).includes(q)) || (c.od && norm(c.od).includes(q)));
    const limited = !clansOpen && list.length > clanPreview();
    const shown = limited ? list.slice(0, clanPreview()) : list;
    const grid = $("#clanGrid");
    grid.classList.toggle("limited", limited);
    grid.innerHTML = !list.length
      ? `<div class="clan-empty">Nema roda sa tim prezimenom u zapisu iz 1977.</div>`
      : shown.map((c, i) => {
          const prez = c.prez.map(p => q && norm(p).includes(q) ? `<mark>${p}</mark>` : `<span>${p}</span>`).join("");
          const from = c.od ? `Iz: <b>${c.od}</b>${c.kad ? " · " + c.kad : ""}` : c.drugoMesto ? "Doseljeni iz drugog mesta" : c.izumrli ? "Izumrli rod" : c.romi ? "Romski rod" : "Nepoznatog porekla";
          const hit = q && c.prez.some(p => norm(p).includes(q));
          return `<article class="clan${hit ? " hit" : ""}" style="animation-delay:${Math.min(i, 16) * 22}ms"><h4>${c.rod}</h4><p class="from">${from}</p>${prez ? `<div class="prez">${prez}</div>` : ""}${c.note ? `<p class="cnote">${c.note}</p>` : ""}</article>`;
        }).join("");
    $("#clanCount").innerHTML = q ? `${list.length} ${plural(list.length)} za „<span class="no-tr">${esc(input.value.trim())}</span>“` : `${list.length} ${plural(list.length)}`;
    const needBtn = list.length > clanPreview();
    moreBtn.hidden = !needBtn;
    moreBtn.textContent = clansOpen ? "Prikaži manje" : `Prikaži sve (${list.length})`;
    moreBtn.setAttribute("aria-expanded", clansOpen);
    if (script === "cyr") { translit(grid); translit($("#clanCount")); translit(moreBtn); }
    hasGsap && ScrollTrigger.refresh();
  };
  moreBtn.addEventListener("click", () => {
    const closing = clansOpen;
    clansOpen = !clansOpen; renderClans();
    if (closing) { const top = $("#rodovi").getBoundingClientRect().top + scrollY; lenis ? lenis.scrollTo(top, { duration: 1 }) : window.scrollTo(0, top); }
  });
  smallMQ.addEventListener("change", renderClans);
  makeSeg($("#clanFilters"), FILTERS.map(f => f.t), i => { fI = i; clansOpen = false; renderClans(); });
  input.addEventListener("input", renderClans);
  renderClans();

  const counts = {};
  CLANS.forEach(c => { if (c.od && !c.od.startsWith("„")) counts[c.od] = (counts[c.od] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = sorted.filter(([, n]) => n > 1), rest = sorted.filter(([, n]) => n === 1);
  const rows = [...top, [`Ostala mesta`, rest.length]], maxO = Math.max(...rows.map(r => r[1]));
  const ob = $("#originBars");
  ob.innerHTML = rows.map(([k, n]) => `<li><span>${k}</span><div class="ob"><i data-w="${(n / maxO) * 100}"></i></div><b>${n}</b></li>`).join("")
    + `<li class="rest">${rest.map(r => r[0]).join(", ")}</li>`;
  once(ob, () => $$(".ob i", ob).forEach((i, k) => setTimeout(() => (i.style.width = i.dataset.w + "%"), k * 90)));
  $("#topoCloud").innerHTML = TOPONYMS.map(t => `<li>${t}</li>`).join("");

  /* ================= Generic reveals ================= */
  if (hasGsap && !reduce) {
    gsap.utils.toArray(".title-xl, .title-lg, .sub, .post, .panel, .visit-grid > *, .foot-top > *").forEach(el => {
      gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
    });
  }

  /* ================= Footer ================= */
  const word = $(".foot-word");
  word.innerHTML = [...word.textContent].map(c => `<span class="ch">${c}</span>`).join("");
  $("#year").textContent = new Date().getFullYear();
  $("#creditCount").textContent = `(${Object.keys(CREDITS).length})`;
  $$(".foot-credits").forEach(d => d.addEventListener("toggle", () => hasGsap && ScrollTrigger.refresh()));
  if (hasGsap && !reduce) {
    gsap.to(".foot-word .ch", { y: 0, duration: 1.2, ease: "expo.out", stagger: 0.045,
      scrollTrigger: { trigger: ".foot-mark", start: "top 95%" } });
    gsap.to(".foot-dot", { scale: 1, duration: 0.8, ease: "back.out(3)", delay: 0.55,
      scrollTrigger: { trigger: ".foot-mark", start: "top 95%" } });
  }

  /* ================= Credits ================= */
  $("#credits").innerHTML = Object.entries(CREDITS).map(([k, c]) => `<li>${c.u ? `<a href="${c.u}" target="_blank" rel="noopener">${k}</a>` : k} — ${c.a}, ${c.l}</li>`).join("");

  if (script === "cyr") setScript("cyr");
  addEventListener("load", () => hasGsap && ScrollTrigger.refresh());
})();
