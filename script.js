(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rustig = matchMedia('(prefers-reduced-motion: reduce)');
  const smal = matchMedia('(max-width: 800px)');

  /* De Juntas-route: één pad dat de film uitsnijdt en waar het vliegtuig over vliegt.
     Punten zijn verhoudingen (0-1), zodat de lijn op elk scherm klopt. */
  const PADEN = {
    hero: {
      breed: [[.36, -.04], [.02, .2], [.44, .36], [.25, .62], [.16, .78], [.07, .88], [.03, 1.06]],
      smal: [[-.04, .3], [.16, .04], [.34, .1], [.54, .2], [.74, .3], [.88, .2], [1.04, .08]],
    },
    usp: { breed: [[.5, -.03], [.5, .08], [.12, .08], [.12, .2], [.12, .33], [.88, .3], [.88, .44], [.88, .58], [.12, .56], [.12, .7], [.12, .84], [.5, .86], [.5, 1.03]] },
    zorg: { breed: [[-.12, .7], [.02, .95], [.16, .2], [.3, .22], [.44, .24], [.5, .9], [.64, .8], [.78, .7], [.86, .02], [1.12, .3]] },
    baan: { breed: [[-.12, .3], [.08, .34], [.22, .02], [.42, .1], [.62, .18], [.8, .3], [1.12, .02]] },
  };
  const NS = 'http://www.w3.org/2000/svg';
  const VLIEGTUIG = 'M137.644 175.644C139.479 173.809 139.448 170.826 137.576 169.029L127.33 159.196L135.271 135.2L130.234 130.162L117.918 150.164L107.372 140.043L108.437 133.553L103.884 129L100.542 138.542L91.0005 141.884L95.5534 146.437L102.044 145.371L112.165 155.918L92.163 168.233L97.2003 173.271L121.197 165.329L131.03 175.576C132.826 177.448 135.81 177.478 137.644 175.644Z';

  function maakRoute(svg) {
    const naam = svg.dataset.route, film = svg.parentElement.querySelector('.film-beeld');
    const lijn = document.createElementNS(NS, 'path'); lijn.setAttribute('class', 'lijn');
    const groep = document.createElementNS(NS, 'g');
    groep.innerHTML = `<circle r="46" fill="${svg.dataset.vlak}"/><path d="${VLIEGTUIG}" fill="#bd8266" transform="rotate(-45) scale(1.15) translate(-115 -153)"/>`;
    svg.append(lijn, groep);
    let lengte = 0, plek = 0, kant = 1;
    const r = {
      svg,
      teken() {
        const w = svg.clientWidth, h = svg.clientHeight;
        if (!w) return;
        const p = (smal.matches && PADEN[naam].smal || PADEN[naam].breed).map(([x, y]) => `${(x * w).toFixed(1)} ${(y * h).toFixed(1)}`);
        let d = `M${p[0]}`;
        for (let i = 1; i < p.length; i += 3) d += `C${p[i]} ${p[i + 1]} ${p[i + 2]}`;
        lijn.setAttribute('d', d);
        lijn.style.strokeWidth = smal.matches ? 11 : 16;
        lengte = lijn.getTotalLength();
        if (film && naam === 'hero') film.style.clipPath = smal.matches
          ? `path("${d}L${w + 40} ${h + 40}L-40 ${h + 40}Z")`
          : `path("${d}L${w + 40} ${h + 60}L${w + 40} -40Z")`;
        r.zet(plek);
        r.naTeken?.();
      },
      punt: t => lijn.getPointAtLength(t * lengte),
      get plek() { return plek; },
      /* welke t hoort bij een horizontale plaats (pad loopt altijd van links naar rechts) */
      bijX(x) {
        let a = 0, b = 1;
        for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (lijn.getPointAtLength(m * lengte).x < x) a = m; else b = m; }
        return a;
      },
      zet(t, spoor = false, richting = kant) {
        plek = t; kant = richting;
        if (!lengte) return;
        const l = t * lengte, a = lijn.getPointAtLength(Math.max(0, l - 2)), b = lijn.getPointAtLength(l + 2), m = lijn.getPointAtLength(l);
        const hoek = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        groep.setAttribute('transform', `translate(${m.x} ${m.y}) rotate(${hoek}) scale(${smal.matches ? .62 : 1}) scale(${kant} 1)`);
        lijn.style.strokeDasharray = spoor ? `${l} ${lengte + 40}` : 'none';
      },
    };
    r.teken();
    new ResizeObserver(() => r.teken()).observe(svg);
    return r;
  }

  const routes = Object.fromEntries($$('[data-route]').map(s => [s.dataset.route, maakRoute(s)]));

  /* Hero: het vliegtuig trekt één keer de lijn, daarna volgt het de scroll. */
  const hero = routes.hero, RUST = () => smal.matches ? .5 : .56;
  let vliegt = false;
  if (hero) {
    if (rustig.matches || scrollY > 200) hero.zet(RUST());
    else {
      vliegt = true;
      const start = performance.now(), duur = 2600;
      const stap = nu => {
        const t = Math.min(1, (nu - start) / duur), e = 1 - Math.pow(1 - t, 3);
        // de lijn loopt voor het vliegtuig uit naar het einde zodra het zijn plek nadert
        hero.zet(e * RUST(), true);
        const lijn = $('.lijn', hero.svg), L = lijn.getTotalLength(), kop = Math.max(e * RUST(), Math.pow(t, 1.6));
        lijn.style.strokeDasharray = `${kop * L} ${L + 40}`;
        if (t < 1) requestAnimationFrame(stap); else { vliegt = false; hero.zet(RUST()); }
      };
      hero.zet(0, true); requestAnimationFrame(stap);
    }
  }
  /* Werelddelen: het vliegtuig glijdt naar zijn doel en keert zich om als het terugvliegt. */
  let doel = .14, wijst = false, glijdt = false, neus = 1;
  const glij = () => {
    const b = routes.baan, weg = doel - b.plek;
    if (Math.abs(weg) > .004) neus = Math.sign(weg);
    kantNu += (neus - kantNu) * .16;
    b.zet(b.plek + weg * .085, false, kantNu);
    if (Math.abs(weg) > .0005 || Math.abs(neus - kantNu) > .01) requestAnimationFrame(glij); else { kantNu = neus; b.zet(doel, false, neus); glijdt = false; }
  };
  let kantNu = 1;
  const naarBaan = (t, vanKaart = false) => {
    if (wijst && !vanKaart) return;
    doel = t;
    if (!glijdt) { glijdt = true; requestAnimationFrame(glij); }
  };
  const kaarten = $$('.baan li');
  let wacht;
  const open = i => {
    kaarten.forEach((k, j) => k.classList.toggle('aan', i === j));
    if (rustig.matches || smal.matches || !routes.baan) return;
    const lijst = $('.baan ul').getBoundingClientRect(), vak = routes.baan.svg.getBoundingClientRect();
    wijst = true;
    naarBaan(routes.baan.bijX(lijst.left - vak.left + lijst.width * (i + 1.15) / (kaarten.length + 1.3)), true);
  };
  kaarten.forEach((k, i) => {
    k.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(wacht); wacht = setTimeout(open, 70, i); } });
    k.addEventListener('focusin', () => open(i));
  });
  $('.baan ul').addEventListener('pointerleave', () => clearTimeout(wacht));
  addEventListener('scroll', () => { wijst = false; }, { passive: true });

  /* USP's: het vliegtuig daalt mee met de scroll, de foto volgt het punt in het midden van het scherm. */
  const punten = $$('.usp li'), puntfotos = $$('.usp-foto img');
  let wijstUsp = false;
  const volgUsp = () => {
    if (wijstUsp) return;
    const r = $('.usp ol').getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const oog = innerHeight * .52;
    let i = punten.findIndex(p => p.getBoundingClientRect().bottom > oog);
    if (i < 0) i = punten.length - 1;
    kiesUsp(i);
  };
  const kiesUsp = i => {
    if (punten[i].classList.contains('aan')) return;
    vliegUsp(i);
    const oud = puntfotos.find(f => f.classList.contains('aan'));
    puntfotos.forEach(f => f.classList.remove('vorig', 'aan'));
    oud?.classList.add('vorig'); puntfotos[i].classList.add('aan');
    punten.forEach((p, j) => p.classList.toggle('aan', i === j));
  };
  /* het pad daalt altijd: zoek de t die bij de hoogte van het punt hoort */
  const uspT = i => {
    const v = routes.usp.svg.getBoundingClientRect(), p = $('h3', punten[i]).getBoundingClientRect(), y = p.top + p.height / 2 - v.top;
    let a = 0, b = 1;
    for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (routes.usp.punt(m).y < y) a = m; else b = m; }
    return a;
  };
  let uspDoel = 0, uspVliegt = false, uspKant = 1;
  const uspStap = () => {
    const b = routes.usp, weg = uspDoel - b.plek;
    if (Math.abs(weg) > .01) uspKant += (Math.sign(weg) - uspKant) * .2;
    else uspKant += (Math.sign(uspKant) - uspKant) * .2;
    b.zet(b.plek + weg * .11, false, uspKant);
    if (Math.abs(weg) > .0008 || Math.abs(Math.abs(uspKant) - 1) > .02) requestAnimationFrame(uspStap); else uspVliegt = false;
  };
  const vliegUsp = i => {
    if (smal.matches || !routes.usp) return;
    uspDoel = uspT(i);
    if (rustig.matches) return routes.usp.zet(uspDoel);
    if (!uspVliegt) { uspVliegt = true; requestAnimationFrame(uspStap); }
  };
  if (routes.usp && !smal.matches) routes.usp.naTeken = () => { const i = punten.findIndex(p => p.classList.contains('aan')); uspDoel = uspT(i); if (!uspVliegt) routes.usp.zet(uspDoel); };
  routes.usp?.naTeken?.();
  punten.forEach((p, i) => {
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { wijstUsp = true; kiesUsp(i); } });
    p.addEventListener('focusin', () => { wijstUsp = true; kiesUsp(i); });
  });
  $('.usp ol').addEventListener('pointerleave', () => { wijstUsp = false; });

  /* Zorgeloos: het vliegtuig tekent de lijn langs de vijf haltes. */
  const haltes = $$('.haltes li'), zorg = routes.zorg;
  let halteT = [];
  const zetHaltes = () => {
    if (smal.matches) return;
    const v = zorg.svg.getBoundingClientRect();
    halteT = haltes.map(h => {
      const b = h.getBoundingClientRect(), t = zorg.bijX(b.left - v.left + b.width / 2);
      h.style.setProperty('--y', `${zorg.punt(t).y.toFixed(1)}px`);
      return t;
    });
  };
  const volgZorg = () => {
    const v = $('.haltes').getBoundingClientRect();
    const t = rustig.matches ? .985 : Math.min(.985, Math.max(.02, (innerHeight * .96 - v.top) / (innerHeight * .62)));
    if (!smal.matches && zorg) zorg.zet(t, !rustig.matches);
    haltes.forEach((h, i) => h.classList.toggle('aan', t >= (smal.matches ? (i + .5) / 5 : halteT[i])));
  };
  if (zorg) { zorg.naTeken = zetHaltes; zetHaltes(); volgZorg(); }

  let bezig = false;
  const volg = () => {
    bezig = false;
    volgUsp();
    if (zorg && !rustig.matches) volgZorg();
    if (rustig.matches) return;
    if (hero && !vliegt) {
      const h = hero.svg.getBoundingClientRect();
      if (h.bottom > 0) hero.zet(RUST() + Math.min(1, Math.max(0, scrollY / (h.height || 1))) * (.98 - RUST()));
    }
    if (routes.baan) {
      const b = routes.baan.svg.getBoundingClientRect();
      if (b.height && b.top < innerHeight && b.bottom > 0) naarBaan(.14 + .72 * Math.min(1, Math.max(0, (innerHeight - b.top) / (innerHeight + b.height))));
    }
  };
  addEventListener('scroll', () => { if (!bezig) { bezig = true; requestAnimationFrame(volg); } }, { passive: true });
  routes.baan?.zet(.14);
  volg();

  /* Films: enkel laden en spelen als ze in beeld zijn; één knop pauzeert alles. */
  const films = $$('video[data-film]'), pauzes = $$('.pauze');
  let stil = rustig.matches || navigator.connection?.saveData === true;
  const inBeeld = new Set();
  const speel = v => {
    if (stil || !inBeeld.has(v)) return v.pause();
    if (!v.src) v.src = v.dataset.film;
    v.play().then(() => v.classList.add('speelt')).catch(() => {});
  };
  const oog = new IntersectionObserver(l => l.forEach(({ target, isIntersecting }) => {
    inBeeld[isIntersecting ? 'add' : 'delete'](target); speel(target);
  }), { threshold: .1 });
  films.forEach(v => { v.muted = true; oog.observe(v); });
  const toon = () => pauzes.forEach(k => { k.setAttribute('aria-pressed', stil); k.setAttribute('aria-label', stil ? 'Bewegende beelden afspelen' : 'Bewegende beelden pauzeren'); });
  pauzes.forEach(k => { k.hidden = false; k.addEventListener('click', () => { stil = !stil; toon(); films.forEach(speel); }); });
  toon();
  if (smal.matches) $('.online').open = false;

  /* Getuigenissen: twee gewone scrollrijen die traag tegen elkaar in schuiven en meebewegen met de pagina.
     Ze staan stil bij aanwijzen, aanraken, focus of via de pauzeknop. */
  const stromen = $$('.stroom').map((el, i) => {
    const s = { el, kant: i ? -1 : 1, plek: i ? 900 : 0, zien: false, vast: false, tot: 0, vaart: 0, sleep: false };
    el.scrollLeft = s.plek;
    new IntersectionObserver(([e]) => { s.zien = e.isIntersecting; }).observe(el);
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') s.vast = true; });
    el.addEventListener('pointerleave', () => { s.vast = false; });
    el.addEventListener('pointerdown', () => { s.tot = performance.now() + 8000; });
    /* Slepen met de muis, met uitloop. Vingers gebruiken het gewone scrollen. */
    let van = null, beginX = 0, laatst = 0, gesleept = false;
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button) return;
      van = e.clientX; beginX = el.scrollLeft; laatst = e.timeStamp; gesleept = false; s.vaart = 0;
    });
    el.addEventListener('pointermove', e => {
      if (van === null) return;
      if (!(e.buttons & 1)) return los();
      if (!s.sleep) {
        if (Math.abs(e.clientX - van) < 5) return;
        s.sleep = gesleept = true; el.setPointerCapture(e.pointerId); el.classList.add('sleept');
      }
      const was = el.scrollLeft; el.scrollLeft = beginX - (e.clientX - van); s.plek = el.scrollLeft;
      s.vaart = s.vaart * .6 + (el.scrollLeft - was) / Math.max(4, e.timeStamp - laatst) * .4; laatst = e.timeStamp;
    });
    const los = e => {
      if (van === null) return;
      van = null; s.sleep = false; el.classList.remove('sleept');
      if (rustig.matches || (e && e.timeStamp - laatst > 90)) s.vaart = 0;
      if (Math.abs(s.vaart) > .05) s.kant = Math.sign(s.vaart);
    };
    el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
    el.addEventListener('click', e => { if (gesleept) { e.preventDefault(); e.stopPropagation(); gesleept = false; } }, true);
    return s;
  });
  let vorigeY = scrollY, vorigeT = performance.now();
  const drijf = nu => {
    const dy = scrollY - vorigeY, dt = Math.min(50, nu - vorigeT); vorigeY = scrollY; vorigeT = nu;
    stromen.forEach(s => {
      if (!s.zien || s.sleep) return;
      if (Math.abs(s.vaart) > .02) { s.plek = s.el.scrollLeft + s.vaart * dt; s.el.scrollLeft = s.plek; s.vaart *= Math.pow(.925, dt / 16); return; }
      s.vaart = 0;
      if (stil) return;
      if (Math.abs(s.el.scrollLeft - s.plek) > 2) s.plek = s.el.scrollLeft;
      if (s.vast || nu < s.tot || s.el.contains(document.activeElement)) return;
      const eind = s.el.scrollWidth - s.el.clientWidth;
      s.plek += s.kant * (dt * .022 + Math.max(-60, Math.min(60, dy)) * .3);
      if (s.plek >= eind) { s.plek = eind; s.kant = -1; } else if (s.plek <= 0) { s.plek = 0; s.kant = 1; }
      s.el.scrollLeft = s.plek;
    });
    requestAnimationFrame(drijf);
  };
  requestAnimationFrame(drijf);
  $$('.blader').forEach(k => k.addEventListener('click', () => stromen.forEach(s => {
    s.vaart = 0;
    s.tot = performance.now() + 6000;
    s.el.scrollBy({ left: k.dataset.kant * Math.min(900, s.el.clientWidth * .8), behavior: rustig.matches ? 'auto' : 'smooth' });
  })));

  /* Vertrekken: de foto volgt de reis die je aanwijst. */
  const reizen = $$('.reis'), fotos = $$('.kijk img');
  const kies = i => {
    if (reizen[i].classList.contains('aan')) return;
    const oud = fotos.find(f => f.classList.contains('aan'));
    fotos.forEach(f => f.classList.remove('vorig', 'aan'));
    oud?.classList.add('vorig');
    fotos[i].classList.add('aan');
    reizen.forEach((r, j) => r.classList.toggle('aan', i === j));
  };
  reizen.forEach((r, i) => { r.addEventListener('pointerenter', () => kies(i)); r.addEventListener('focusin', () => kies(i)); });

  /* Menu */
  const nav = $('.nav'), menuknop = $('.menuknop'), knoppen = $$('.nav button[aria-controls]');
  const sluit = behalve => knoppen.forEach(k => { if (k !== behalve) { k.setAttribute('aria-expanded', 'false'); document.getElementById(k.getAttribute('aria-controls')).hidden = true; } });
  knoppen.forEach(k => k.addEventListener('click', () => {
    const open = k.getAttribute('aria-expanded') !== 'true';
    sluit(k); k.setAttribute('aria-expanded', open); document.getElementById(k.getAttribute('aria-controls')).hidden = !open;
  }));
  menuknop.addEventListener('click', () => { const o = nav.classList.toggle('open'); menuknop.setAttribute('aria-expanded', o); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = knoppen.find(k => k.getAttribute('aria-expanded') === 'true');
    if (open) { sluit(); open.focus(); } else if (nav.classList.contains('open')) { menuknop.click(); menuknop.focus(); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.kop')) sluit(); });

  /* Keuzepanelen: vervangen de standaard keuzelijsten. Zonder JavaScript blijft de <select> staan. */
  const vink = '<svg viewBox="0 0 12 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1.500 5 3 3 6-6.500"/></svg>';
  const plat = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const panelen = $$('.veld select').map(sel => {
    const veld = sel.parentElement, label = $('label', veld), leeg = sel.options[0].text, plaats = sel.id === 'loc';
    const el = (tag, klas, html = '') => { const e = document.createElement(tag); e.className = klas; e.innerHTML = html; return e; };
    const naam = el('span', 'veld-naam', label.textContent); naam.id = `${sel.id}-naam`;
    const knop = el('button', 'veld-knop', '<span></span>'); knop.type = 'button';
    const waarde = knop.firstChild; waarde.id = `${sel.id}-waarde`;
    const paneel = el('div', `keuze ${plaats ? 'keuze-plaats' : 'keuze-maand'}`); paneel.id = `${sel.id}-keuze`; paneel.hidden = true;
    knop.setAttribute('aria-expanded', 'false'); knop.setAttribute('aria-controls', paneel.id); knop.setAttribute('aria-labelledby', `${naam.id} ${waarde.id}`);
    const optie = o => `<label class="optie"><input type="checkbox" name="${sel.name}" value="${o.value}"><i>${vink}</i><span>${o.text}</span></label>`;
    const titels = { Continent: 'Werelddeel', Land: 'Land' };
    const groepen = [...sel.querySelectorAll('optgroup')];
    const blokken = groepen.length
      ? groepen.map(g => `<fieldset><legend>${titels[g.label] || 'Streek of stad'}</legend><div class="opties">${[...g.children].map(optie).join('')}</div></fieldset>`).join('')
      : `<fieldset><legend class="vh">${label.textContent}</legend><div class="opties">${[...sel.options].slice(1).map(optie).join('')}</div></fieldset>`;
    paneel.innerHTML = (plaats ? '<input class="filter" type="search" placeholder="Zoek een land of stad" aria-label="Zoek een bestemming" autocomplete="off">' : '')
      + `<div class="keuze-lijst">${blokken}<p class="niets" role="status"></p></div><div class="keuze-voet"><button type="button" class="wis">Wis keuze</button><button type="button" class="knop klaar">Klaar</button></div>`;
    label.remove(); sel.remove(); veld.append(naam, knop, paneel);

    const vakjes = $$('input[type=checkbox]', paneel), filter = $('.filter', paneel), wis = $('.wis', paneel);
    const toonWaarde = () => {
      const k = vakjes.filter(v => v.checked).map(v => v.closest('label').textContent.trim());
      waarde.textContent = !k.length ? leeg : k.length < 3 ? k.join(', ') : `${k.length} ${plaats ? 'bestemmingen' : 'maanden'}`;
      veld.classList.toggle('gekozen', k.length > 0); wis.disabled = !k.length;
    };
    const zeef = () => {
      const q = plat(filter.value.trim()); let n = 0;
      vakjes.forEach(v => { const weg = !plat(v.closest('label').textContent).includes(q); v.closest('label').hidden = weg; n += !weg; });
      $$('fieldset', paneel).forEach(f => { f.hidden = !$('label:not([hidden])', f); });
      $('.niets', paneel).textContent = n ? '' : 'Geen bestemming gevonden. Bel ons gerust, we denken graag mee.';
    };
    const zet = open => {
      if (open) panelen.forEach(p => p.paneel !== paneel && p.zet(false));
      paneel.hidden = !open; knop.setAttribute('aria-expanded', open); veld.classList.toggle('open', open);
      if (!open) return;
      const balk = $('.zoek').getBoundingClientRect(), kop = $('.kop').getBoundingClientRect().bottom;
      const onder = innerHeight - balk.bottom - 28, boven = balk.top - kop - 28;
      const op = !smal.matches && onder < 420 && boven > onder;
      paneel.classList.toggle('op', op);
      paneel.style.setProperty('--ruimte', smal.matches ? '340px' : `${Math.max(300, Math.min(560, op ? boven : onder))}px`);
      if (filter && matchMedia('(hover: hover)').matches) filter.focus({ preventScroll: true });
    };
    knop.addEventListener('click', () => zet(paneel.hidden));
    paneel.addEventListener('change', toonWaarde);
    filter?.addEventListener('input', zeef);
    filter?.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    wis.addEventListener('click', () => { vakjes.forEach(v => { v.checked = false; }); vakjes[0].dispatchEvent(new Event('change', { bubbles: true })); (filter || vakjes[0]).focus({ preventScroll: true }); });
    $('.klaar', paneel).addEventListener('click', () => { zet(false); knop.focus({ preventScroll: true }); });
    veld.addEventListener('keydown', e => { if (e.key === 'Escape' && !paneel.hidden) { e.stopPropagation(); zet(false); knop.focus(); } });
    veld.addEventListener('focusout', e => { if (e.relatedTarget && !veld.contains(e.relatedTarget)) zet(false); });
    document.addEventListener('pointerdown', e => { if (!veld.contains(e.target)) zet(false); });
    toonWaarde();
    return { paneel, zet };
  });

  /* Zoeken: lege velden niet meesturen, knop zegt wat hij doet. */
  const zoek = $('.zoek'), zoekknop = $(':scope > .knop', zoek);
  zoek.addEventListener('change', () => { zoekknop.textContent = [...new FormData(zoek).values()].some(Boolean) ? 'Zoek reizen' : 'Toon alle reizen'; });
  zoek.addEventListener('submit', () => {
    const leeg = $$('select,input', zoek).filter(v => !v.value); leeg.forEach(v => v.disabled = true);
    setTimeout(() => leeg.forEach(v => v.disabled = false));
  });

  /* Ontwerpversie: formulieren versturen niets. */
  $$('form[data-demo]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); $('.melding', f).textContent = 'Dit is een ontwerpversie, er is niets verstuurd.'; }));
})();
