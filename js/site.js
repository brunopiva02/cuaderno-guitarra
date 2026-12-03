/* ==========================================================================
   Cuaderno de guitarra — estructura del sitio + componentes interactivos
   Se activan con atributos data-* en el HTML (ver README.md).
   ========================================================================== */
(function () {
  const G = (window.G = window.G || {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const h = (tag, attrs = {}, html = '') => {
    const e = document.createElement(tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (html) e.innerHTML = html;
    return e;
  };
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ------------------------------------------------------------------
     TEORÍA: nombres de notas, parseo, escala mayor
     ------------------------------------------------------------------ */
  const EN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const ES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const ES_FLAT = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  const EN_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const LETTER_ES = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const STR = [null, 64, 59, 55, 50, 45, 40]; // afinación estándar, por número de cuerda

  G.names = () => localStorage.getItem('g-names') || 'es';
  G.acc = () => localStorage.getItem('g-acc') || 'sharp';
  const changed = () => document.dispatchEvent(new CustomEvent('g:names'));
  G.setNames = (n) => { localStorage.setItem('g-names', n); changed(); };
  G.setAcc = (a) => { localStorage.setItem('g-acc', a); changed(); };
  G.pcName = (pc, style = G.names()) => {
    pc = ((pc % 12) + 12) % 12;
    const flat = G.acc() === 'flat';
    const es = (flat ? ES_FLAT : ES)[pc], en = (flat ? EN_FLAT : EN)[pc];
    if (style === 'en') return en;
    if (style === 'both') return `${es} (${en})`;
    return es;
  };
  G.pcBoth = (pc) => {
    pc = ((pc % 12) + 12) % 12;
    const s = `${ES[pc]} · ${EN[pc]}`;
    return EN[pc].length > 1 ? `${s} = ${ES_FLAT[pc]} · ${EN_FLAT[pc]}` : s;
  };
  const accSym = (a) => (a > 0 ? '♯'.repeat(a) : a < 0 ? '♭'.repeat(-a) : '');
  G.spelled = (letter, acc, style = G.names()) =>
    style === 'en' ? letter + accSym(acc) : LETTER_ES[letter] + accSym(acc);

  function parsePc(s) {
    s = String(s).trim();
    const m = s.match(/^([A-Ga-g])([#♯b♭]*)/);
    if (!m) return null;
    let pc = LETTER_PC[m[1].toUpperCase()];
    for (const c of m[2]) pc += c === '#' || c === '♯' ? 1 : -1;
    return ((pc % 12) + 12) % 12;
  }
  function parseNote(s) {
    s = String(s).trim();
    if (/^\d+$/.test(s)) return +s;
    const m = s.match(/^([A-Ga-g][#♯b♭]*)(-?\d)$/);
    if (!m) return null;
    const base = LETTER_PC[m[1][0].toUpperCase()];
    let acc = 0;
    for (const c of m[1].slice(1)) acc += c === '#' || c === '♯' ? 1 : -1;
    return (+m[2] + 1) * 12 + base + acc;
  }
  G.parseNote = parseNote;

  /** Escala mayor bien escrita (cada letra una sola vez) */
  G.majorScale = (root) => {
    const m = root.match(/^([A-G])([#♯b♭]?)/);
    const letter = m[1];
    const rootAcc = m[2] ? (m[2] === '#' || m[2] === '♯' ? 1 : -1) : 0;
    const rootPc = (LETTER_PC[letter] + rootAcc + 12) % 12;
    const li = LETTERS.indexOf(letter);
    return MAJOR.map((iv, k) => {
      const L = LETTERS[(li + k) % 7];
      const pc = (rootPc + iv) % 12;
      let acc = ((pc - LETTER_PC[L] + 18) % 12) - 6;
      return { letter: L, acc, pc, degree: k + 1 };
    });
  };

  /* ------------------------------------------------------------------
     ESTRUCTURA: header, footer, toggles
     ------------------------------------------------------------------ */
  /* Nombre del sitio: se cambia solo acá */
  const SITE = { name: 'Cuaderno', tagline: 'DE GUITARRA' };
  G.SITE = SITE;
  const ROOT = document.body.dataset.root || '';
  const SECTION = document.body.dataset.section || '';
  const NAV = [
    ['inicio', 'Inicio', 'index.html'],
    ['clases', 'Clases', 'clases/index.html'],
    ['teoria', 'Teoría', 'teoria/index.html'],
    ['guitarristas', 'Guitarristas', 'guitarristas/index.html'],
    ['practica', 'Práctica', 'practica/index.html'],
    ['herramientas', 'Herramientas', 'herramientas/index.html'],
  ];
  const LOGO = `<svg viewBox="0 0 26 30" aria-hidden="true"><rect x="2" y="2" width="22" height="3.4" rx="1" fill="#C4502A"/>
    ${[3, 7, 11, 15, 19, 23].map((x) => `<line x1="${x}" y1="5" x2="${x}" y2="28" stroke="currentColor" stroke-width="1.3"/>`).join('')}
    ${[12, 19, 26].map((y) => `<line x1="3" y1="${y}" x2="23" y2="${y}" stroke="currentColor" stroke-width="1" opacity=".55"/>`).join('')}
    <circle cx="11" cy="15.5" r="2.6" fill="#C4502A"/></svg>`;
  const brand = `<a class="brand" href="${ROOT}index.html">${LOGO}<span class="brand-name">${SITE.name}<small>${SITE.tagline}</small></span></a>`;

  function buildShell() {
    const header = h('header', { class: 'site-header' });
    header.innerHTML = `<div class="wrap hdr">${brand}
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="hdr-menu"><span class="menu-ico" aria-hidden="true"></span>Menú</button>
      <div class="hdr-menu" id="hdr-menu">
      <nav class="main-nav" aria-label="Secciones">${NAV.map(([k, label, href]) =>
        `<a href="${ROOT}${href}" class="${k === SECTION ? 'active' : ''}"${k === SECTION ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
      <div class="hdr-tools">
        <span class="seg-label">Notas</span>
        <div class="seg" role="group" aria-label="Nombres de notas">
          <button data-names="es">Do Re Mi</button><button data-names="en">C D E</button>
        </div>
        <div class="seg" role="group" aria-label="Alteraciones">
          <button data-acc="sharp" title="Sostenidos" aria-label="Sostenidos">♯</button><button data-acc="flat" title="Bemoles" aria-label="Bemoles">♭</button>
        </div>
      </div></div></div>`;
    const menuBtn = $('.menu-btn', header);
    menuBtn.addEventListener('click', () => {
      const open = header.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('open')) { header.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); } });
    document.body.prepend(header);

    const footer = h('footer', { class: 'site-footer' });
    footer.innerHTML = `<div class="wrap foot">${brand}
      <nav>${NAV.map(([, label, href]) => `<a href="${ROOT}${href}">${label}</a>`).join('')}</nav>
      <div>Material de clase · uso exclusivo para alumnos</div></div>`;
    document.body.append(footer);

    const sync = () => {
      $$('[data-names]', header).forEach((b) => b.setAttribute('aria-pressed', b.dataset.names === G.names()));
      $$('[data-acc]', header).forEach((b) => b.setAttribute('aria-pressed', b.dataset.acc === G.acc()));
    };
    header.addEventListener('click', (e) => {
      const n = e.target.closest('[data-names]');
      const a = e.target.closest('[data-acc]');
      if (n) G.setNames(n.dataset.names);
      if (a) G.setAcc(a.dataset.acc);
      sync();
    });
    sync();
  }

  /* ------------------------------------------------------------------
     DIAPASÓN
     data-fretboard  data-frets="12" data-start="0" data-strings="1,2,3,4,5,6"
     data-notes="C,D,E" data-root="C" data-label="name|degree|none"
     data-show="marked|all|none" data-positions="5:3:1,4:0" data-readout="off"
     ------------------------------------------------------------------ */
  function readFbOpts(el) {
    const d = el.dataset;
    return {
      frets: +(d.frets || 12),
      start: +(d.start || 0),
      strings: (d.strings || '1,2,3,4,5,6').split(',').map(Number),
      notes: d.notes ? d.notes.split(',').map(parsePc) : null,
      root: d.root ? parsePc(d.root) : null,
      label: d.label || 'name',
      show: d.show || 'marked',
      positions: d.positions
        ? d.positions.split(',').map((p) => { const [s, f, l] = p.split(':'); return { s: +s, f: +f, l }; })
        : null,
      readout: d.readout !== 'off',
      extra: [],
      onPick: null,
      current: null,
    };
  }
  function degreeOf(pc, root) {
    const i = MAJOR.indexOf((pc - root + 12) % 12);
    return i < 0 ? '' : String(i + 1);
  }

  G.fretboard = (el, override = {}) => {
    const o = Object.assign(readFbOpts(el), override);
    el._fb = o;
    el.classList.add('fb');
    let scroll = $('.fb-scroll', el);
    if (!scroll) { scroll = h('div', { class: 'fb-scroll' }); el.append(scroll); }
    if (o.readout && !$('.fb-readout', el)) {
      el.append(h('div', { class: 'fb-readout', 'aria-live': 'polite' },
        '<span class="muted">Tocá cualquier casillero para escuchar la nota.</span>'));
    }
    o.redraw = () => drawFretboard(el, o, scroll);
    o.redraw();
    return o;
  };

  function drawFretboard(el, o, scroll) {
    const lw = 40, openW = o.start === 0 ? 44 : 10, fw = 62, top = 28, sg = 30;
    const n = o.frets - o.start;
    const rows = o.strings.length;
    const W = lw + openW + n * fw + 14;
    const H = top + (rows - 1) * sg + 34;
    const yOf = (i) => top + 8 + i * sg;
    const xOf = (f) => (f === 0 ? lw + openW / 2 - 4 : lw + openW + (f - o.start - 0.5) * fw);
    const boardTop = yOf(0) - 14, boardBot = yOf(rows - 1) + 14;
    let s = `<svg class="fb-svg" style="min-width:${Math.round(W * 0.78)}px" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diapasón de guitarra">`;
    s += `<rect x="${lw + openW}" y="${boardTop}" width="${n * fw}" height="${boardBot - boardTop}" rx="4" fill="#3B2618"/>`;
    // inlays
    [3, 5, 7, 9, 15, 17, 19, 21].forEach((f) => { if (f > o.start && f <= o.frets) s += `<circle cx="${xOf(f)}" cy="${(boardTop + boardBot) / 2}" r="5" fill="#E9DCC0" opacity=".22"/>`; });
    if (12 > o.start && 12 <= o.frets) {
      s += `<circle cx="${xOf(12)}" cy="${boardTop + (boardBot - boardTop) * 0.28}" r="5" fill="#E9DCC0" opacity=".22"/>`;
      s += `<circle cx="${xOf(12)}" cy="${boardTop + (boardBot - boardTop) * 0.72}" r="5" fill="#E9DCC0" opacity=".22"/>`;
    }
    // trastes
    for (let f = o.start + 1; f <= o.frets; f++) {
      const x = lw + openW + (f - o.start) * fw;
      s += `<line x1="${x}" y1="${boardTop}" x2="${x}" y2="${boardBot}" stroke="#B9A88C" stroke-width="2.4"/>`;
      s += `<text x="${xOf(f)}" y="14" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#6B5A47">${f}</text>`;
    }
    if (o.start === 0) {
      s += `<rect x="${lw + openW - 6}" y="${boardTop}" width="7" height="${boardBot - boardTop}" rx="1.5" fill="#F4EBD9" stroke="#3A2E22" stroke-width=".6"/>`;
      s += `<text x="${xOf(0)}" y="14" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#6B5A47">aire</text>`;
    }
    // cuerdas
    o.strings.forEach((sn, i) => {
      const y = yOf(i);
      s += `<text x="16" y="${y + 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#3A2E22">${sn}ª</text>`;
      s += `<line x1="${lw + 4}" y1="${y}" x2="${W - 10}" y2="${y}" stroke="#E9DCC0" stroke-width="${0.8 + (sn - 1) * 0.36}"/>`;
    });
    // marco de la zona elegida (posición de escala, forma, etc.)
    if (o.box) {
      const bx = (f) => (f <= 0 ? lw + 2 : lw + openW + (f - o.start - 1) * fw);
      const x1 = bx(Math.max(o.box.lo, o.start === 0 ? 0 : o.start + 1)), x2 = lw + openW + (Math.min(o.box.hi, o.frets) - o.start) * fw;
      s += `<rect x="${x1 + 2}" y="${boardTop - 7}" width="${x2 - x1 - 4}" height="${boardBot - boardTop + 14}" rx="12" fill="rgba(224,123,58,.10)" stroke="#E07B3A" stroke-width="2.5"/>`;
    }
    // posiciones
    const frets = [];
    if (o.start === 0) frets.push(0);
    for (let f = o.start + 1; f <= o.frets; f++) frets.push(f);
    o.strings.forEach((sn, i) => {
      const y = yOf(i);
      frets.forEach((f) => {
        const midi = STR[sn] + f, pc = midi % 12, x = xOf(f);
        const cw = f === 0 ? openW : fw;
        let mark = null, label = '';
        const pos = o.positions && o.positions.find((p) => p.s === sn && p.f === f);
        if (o.positions) { if (pos) { mark = 'n'; label = pos.l !== undefined ? pos.l : G.pcName(pc); } }
        else if (o.notes && o.notes.includes(pc)) {
          mark = o.root === pc ? 'root' : 'n';
          label = o.label === 'degree' && o.root !== null ? degreeOf(pc, o.root) : o.label === 'none' ? '' : G.pcName(pc);
        }
        if (o.root === pc && o.positions && pos) mark = 'root';
        const ex = o.extra.find((e) => e.s === sn && e.f === f);
        if (ex) { mark = ex.cls; label = ex.label !== undefined ? ex.label : G.pcName(pc); }
        if (o.current && o.current.s === sn && o.current.f === f) mark = 'cur', label = o.current.label || label;
        s += `<g class="fb-pos" data-s="${sn}" data-f="${f}" data-midi="${midi}">
          <rect x="${x - cw / 2}" y="${y - sg / 2}" width="${cw}" height="${sg}" fill="transparent"/>
          <circle class="fb-hover" cx="${x}" cy="${y}" r="12.5" fill="none" stroke="#E07B3A" stroke-width="2"/>`;
        if (mark) {
          const fill = { root: '#C4502A', n: '#F4EBD9', good: '#4F7A3A', bad: '#B23A2A', cur: '#E07B3A', faint: 'rgba(244,235,217,.25)',
            third: '#D4A155', fifth: '#557039', blue: '#4E6E8E', dim: 'rgba(244,235,217,.14)' }[mark];
          const tc = mark === 'n' || mark === 'third' ? '#1A1410' : mark === 'dim' ? 'rgba(244,235,217,.5)' : '#fff';
          const fs = label.length > 3 ? 9.5 : label.length > 2 ? 10.5 : 12;
          s += `<g class="mk mk-${mark}"><circle cx="${x}" cy="${y}" r="${mark === 'dim' ? 11 : 12.5}" fill="${fill}" stroke="${mark === 'n' ? '#1A1410' : 'none'}" stroke-width="1"/>`;
          if (label) s += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-family="Geist, sans-serif" font-weight="700" font-size="${fs}" fill="${tc}">${label}</text>`;
          s += `</g>`;
        } else if (o.show === 'all') {
          // con una nota elegida (buscador), el resto queda atenuado
          const lab = G.pcName(pc), filtered = o.notes && o.notes.length;
          s += `<text class="${filtered ? 'mk-dim' : ''}" x="${x}" y="${y + 4}" text-anchor="middle" font-family="Geist, sans-serif" font-weight="600" font-size="${lab.length > 3 ? 9 : 10.5}" fill="#E9DCC0" opacity="${filtered ? '.28' : '.62'}">${lab}</text>`;
        }
        s += `</g>`;
      });
    });
    // cursor de teclado (se ve solo al enfocar el diapasón con Tab)
    if (!o.kb || !o.strings.includes(o.kb.s) || !frets.includes(o.kb.f)) o.kb = { s: o.strings[0], f: frets[0] };
    s += `<circle class="kb-cursor" cx="${xOf(o.kb.f)}" cy="${yOf(o.strings.indexOf(o.kb.s))}" r="16" fill="none" stroke="#E07B3A" stroke-width="3"/>`;
    s += `</svg>`;
    const hadFocus = scroll.contains(document.activeElement);
    scroll.innerHTML = s;
    const svg = scroll.firstChild;
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', 'Diapasón. Flechas: moverse por cuerdas y trastes. Enter: escuchar la nota.');
    if (hadFocus) svg.focus({ preventScroll: true });
    let live = $('.sr-only', el);
    if (!live) { live = h('span', { class: 'sr-only', 'aria-live': 'polite' }); el.append(live); }
    svg.addEventListener('keydown', (e) => {
      let cs = o.kb.s, cf = o.kb.f;
      const si = o.strings.indexOf(cs), fi = frets.indexOf(cf);
      if (e.key === 'ArrowUp') cs = o.strings[Math.max(0, si - 1)];
      else if (e.key === 'ArrowDown') cs = o.strings[Math.min(o.strings.length - 1, si + 1)];
      else if (e.key === 'ArrowLeft') cf = frets[Math.max(0, fi - 1)];
      else if (e.key === 'ArrowRight') cf = frets[Math.min(frets.length - 1, fi + 1)];
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const g = svg.querySelector(`.fb-pos[data-s="${cs}"][data-f="${cf}"]`);
        if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return;
      } else return;
      e.preventDefault();
      o.kb = { s: cs, f: cf };
      const c = svg.querySelector('.kb-cursor');
      c.setAttribute('cx', xOf(cf)); c.setAttribute('cy', yOf(o.strings.indexOf(cs)));
      c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      live.textContent = `${G.pcName((STR[cs] + cf) % 12)}, ${cs}ª cuerda, ${cf === 0 ? 'al aire' : 'traste ' + cf}`;
    });
    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.fb-pos');
      if (!g) return;
      const sn = +g.dataset.s, f = +g.dataset.f, midi = +g.dataset.midi;
      G.play(midi);
      const c = g.querySelector('circle');
      const p = document.createElementNS(SVGNS, 'circle');
      p.setAttribute('cx', c.getAttribute('cx')); p.setAttribute('cy', c.getAttribute('cy'));
      p.setAttribute('r', '12'); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#E07B3A'); p.setAttribute('stroke-width', '3');
      p.classList.add('ping'); svg.append(p); setTimeout(() => p.remove(), 650);
      if (o.onPick) o.onPick(sn, f, midi, midi % 12);
      const ro = $('.fb-readout', el);
      if (ro && !o.quiet) {
        ro.innerHTML = `<span class="big">${G.pcName(midi % 12)}</span>
          <span>${sn}ª cuerda · ${f === 0 ? 'al aire' : 'traste ' + f}${o.root !== null && degreeOf(midi % 12, o.root) ? ' · grado ' + degreeOf(midi % 12, o.root) : ''}</span>
          <span class="mono">${G.pcBoth(midi % 12)}</span>`;
      }
    });
  }

  /* ------------------------------------------------------------------
     TECLADO (para ver tonos y semitonos)
     data-keyboard data-start="C4" data-keys="13" data-notes="C,D,E" data-root="C"
     data-steps="on" data-labels="white|all|none"
     ------------------------------------------------------------------ */
  const isWhite = (pc) => MAJOR.includes(pc);
  G.keyboard = (el) => {
    const d = el.dataset;
    const o = {
      start: parseNote(d.start || 'C4'),
      keys: +(d.keys || 13),
      notes: d.notes ? d.notes.split(',').map(parsePc) : null,
      root: d.root ? parsePc(d.root) : null,
      steps: d.steps === 'on',
      labels: d.labels || 'white',
    };
    el._kb = o;
    if (!$('.readout', el) && d.readout !== 'off') el.append(h('div', { class: 'readout', 'aria-live': 'polite' }, '<span class="muted">Tocá una tecla: cada tecla es un semitono.</span>'));
    o.redraw = () => drawKeyboard(el, o);
    o.redraw();
  };
  function drawKeyboard(el, o) {
    const ww = 46, wh = 150, bw = 28, bh = 94, pad = 4;
    const whites = [], blacks = [];
    let wi = 0;
    for (let m = o.start; m < o.start + o.keys; m++) {
      const pc = m % 12;
      if (isWhite(pc)) whites.push({ m, x: pad + wi++ * ww });
      else blacks.push({ m, x: pad + wi * ww - bw / 2 });
    }
    const W = pad * 2 + wi * ww;
    const H = wh + (o.steps ? 46 : 10);
    const lit = (m) => o.notes && o.notes.includes(m % 12);
    let s = `<svg class="kb-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Teclado de una octava">`;
    whites.forEach(({ m, x }) => {
      const pc = m % 12, root = o.root === pc && lit(m);
      const fill = root ? '#C4502A' : lit(m) ? '#F1C7A4' : '#FAF4E6';
      s += `<g class="kb-key" data-midi="${m}"><rect x="${x}" y="2" width="${ww}" height="${wh}" rx="5" fill="${fill}" stroke="#3A2E22" stroke-width="1.2"/>`;
      if (o.labels !== 'none') s += `<text x="${x + ww / 2}" y="${wh - 12}" text-anchor="middle" font-family="Geist, sans-serif" font-size="13" font-weight="700" fill="${root ? '#fff' : '#3A2E22'}">${G.pcName(pc)}</text>`;
      s += `</g>`;
    });
    blacks.forEach(({ m, x }) => {
      const pc = m % 12;
      const fill = lit(m) ? (o.root === pc ? '#C4502A' : '#E07B3A') : '#1A1410';
      s += `<g class="kb-key" data-midi="${m}"><rect x="${x}" y="2" width="${bw}" height="${bh}" rx="4" fill="${fill}"/>`;
      if (o.labels === 'all') {
        const st = G.names();
        let up = st === 'en' ? EN[pc] : ES[pc], dn = st === 'en' ? EN_FLAT[pc] : ES_FLAT[pc];
        if (G.acc() === 'flat') [up, dn] = [dn, up];
        s += `<text x="${x + bw / 2}" y="${bh - 24}" text-anchor="middle" font-family="Geist, sans-serif" font-size="8.5" font-weight="600" fill="#F4EBD9">${up}</text>`;
        s += `<text x="${x + bw / 2}" y="${bh - 12}" text-anchor="middle" font-family="Geist, sans-serif" font-size="8.5" font-weight="600" fill="#F4EBD9" opacity=".75">${dn}</text>`;
      }
      s += `</g>`;
    });
    if (o.steps && o.notes) {
      const centers = [];
      for (let m = o.start; m < o.start + o.keys; m++) {
        if (!lit(m)) continue;
        const w = whites.find((k) => k.m === m), b = blacks.find((k) => k.m === m);
        centers.push({ m, x: w ? w.x + ww / 2 : b.x + bw / 2 });
      }
      for (let i = 1; i < centers.length; i++) {
        const a = centers[i - 1], b = centers[i], dist = b.m - a.m;
        const lab = dist === 1 ? 'S' : dist === 2 ? 'T' : dist + 'st';
        const col = dist === 1 ? '#A3401D' : '#3D4A2A';
        const y = wh + 14;
        s += `<path d="M ${a.x + 4} ${y} Q ${(a.x + b.x) / 2} ${y + 16} ${b.x - 4} ${y}" fill="none" stroke="${col}" stroke-width="1.6"/>`;
        s += `<text x="${(a.x + b.x) / 2}" y="${y + 28}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" fill="${col}">${lab}</text>`;
      }
    }
    s += `</svg>`;
    let holder = $('.kb-holder', el);
    if (!holder) { holder = h('div', { class: 'kb-holder' }); el.prepend(holder); }
    holder.innerHTML = s;
    holder.firstChild.addEventListener('click', (e) => {
      const k = e.target.closest('.kb-key');
      if (!k) return;
      const m = +k.dataset.midi;
      G.play(m - 12); // registro de guitarra
      const r = k.querySelector('rect');
      const old = r.getAttribute('fill');
      r.setAttribute('fill', '#D4A155');
      setTimeout(() => r.setAttribute('fill', old), 220);
      const ro = $('.readout', el);
      if (ro) ro.innerHTML = `<span class="big">${G.pcName(m % 12)}</span><span class="mono">${G.pcBoth(m % 12)}</span>${isWhite(m % 12) ? '' : '<span class="muted small">Tecla negra: nota alterada</span>'}`;
    });
  }

  /* ------------------------------------------------------------------
     DIAGRAMAS DE ACORDES   data-chord="Em"
     frets: de 6ª a 1ª cuerda. -1 = no se toca, 0 = al aire
     ------------------------------------------------------------------ */
  const CHORDS = {
    Em: { name: 'Mi menor', frets: [0, 2, 2, 0, 0, 0], fingers: ['', '2', '3', '', '', ''] },
    Am: { name: 'La menor', frets: [-1, 0, 2, 2, 1, 0], fingers: ['', '', '2', '3', '1', ''] },
  };
  G.CHORDS = CHORDS;
  G.chordMidis = (k) => CHORDS[k].frets.map((f, i) => (f < 0 ? null : STR[6 - i] + f)).filter((x) => x !== null);
  G.chordDiagram = (el) => {
    const key = el.dataset.chord, c = CHORDS[key];
    const xs = [22, 44, 66, 88, 110, 132], y0 = 40, fh = 34;
    let s = `<svg viewBox="0 0 154 214" role="img" aria-label="Diagrama del acorde ${c.name}">`;
    c.frets.forEach((f, i) => {
      if (f === 0) s += `<circle cx="${xs[i]}" cy="26" r="5.5" fill="none" stroke="#3A2E22" stroke-width="1.8"/>`;
      if (f < 0) s += `<text x="${xs[i]}" y="31" text-anchor="middle" font-size="15" font-weight="700" fill="#A3401D">×</text>`;
    });
    s += `<rect x="20" y="${y0 - 5}" width="114" height="6" rx="1" fill="#1A1410"/>`;
    for (let k = 1; k <= 4; k++) s += `<line x1="22" y1="${y0 + k * fh}" x2="132" y2="${y0 + k * fh}" stroke="#6B5A47" stroke-width="1.3"/>`;
    xs.forEach((x, i) => (s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + 4 * fh}" stroke="#3A2E22" stroke-width="${2.2 - i * 0.25}"/>`));
    c.frets.forEach((f, i) => {
      if (f > 0) {
        const y = y0 + (f - 0.5) * fh;
        s += `<circle cx="${xs[i]}" cy="${y}" r="10.5" fill="#C4502A"/><text x="${xs[i]}" y="${y + 4.5}" text-anchor="middle" font-family="Geist, sans-serif" font-size="12.5" font-weight="700" fill="#fff">${c.fingers[i]}</text>`;
      }
    });
    ['6ª', '5ª', '4ª', '3ª', '2ª', '1ª'].forEach((t, i) => (s += `<text x="${xs[i]}" y="${y0 + 4 * fh + 20}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#6B5A47">${t}</text>`));
    s += `</svg>`;
    el.classList.add('chord-box');
    el.innerHTML = `<div class="chord-name">${key}<small>${c.name}</small></div>${s}
      <button class="btn btn-sm btn-ghost" type="button">▶ Escuchar ${key}</button>`;
    const strum = () => G.strum(G.chordMidis(key), { spread: 0.035 });
    el.querySelector('svg').addEventListener('click', strum);
    el.querySelector('button').addEventListener('click', strum);
  };

  /* ------------------------------------------------------------------
     BOTONES DE SONIDO   data-play="E2 A2" data-how="melodic|harmonic|both|strum" data-gap="0.55"
     ------------------------------------------------------------------ */
  function bindPlay(btn) {
    btn.addEventListener('click', () => {
      const notes = btn.dataset.play.split(/\s+/).map(parseNote).filter((x) => x !== null);
      const how = btn.dataset.how || 'melodic';
      const gap = +(btn.dataset.gap || 0.55);
      if (how === 'harmonic') G.together(notes);
      else if (how === 'strum') G.strum(notes);
      else if (how === 'both') { G.seq(notes, gap); G.together(notes, { when: notes.length * gap + 0.25 }); }
      else G.seq(notes, gap);
      btn.classList.add('is-playing');
      setTimeout(() => btn.classList.remove('is-playing'), notes.length * gap * 1000 + 300);
    });
  }

  /* ------------------------------------------------------------------
     LAS 7 NOTAS   data-note-row
     ------------------------------------------------------------------ */
  G.noteRow = (el) => {
    const hints = { C: '', D: '4ª al aire', E: '6ª y 1ª al aire', F: '', G: '3ª al aire', A: '5ª al aire', B: '2ª al aire' };
    const base = { C: 48, D: 50, E: 52, F: 53, G: 55, A: 57, B: 59 };
    el.classList.add('note-row');
    el.innerHTML = LETTERS.map((L) => `<button class="note-btn" type="button" data-l="${L}">
        <span class="es">${LETTER_ES[L]}</span><span class="en">${L}</span><span class="hint">${hints[L]}</span></button>`).join('');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.note-btn'); if (!b) return;
      G.play(base[b.dataset.l]);
      $$('.note-btn', el).forEach((x) => x.classList.toggle('on', x === b));
    });
  };

  /* ------------------------------------------------------------------
     AUTOEVALUACIÓN   data-quiz  (con <script type="application/json"> adentro)
     [{ "q": "...", "opts": ["a","b"], "a": 0, "why": "..." }]
     ------------------------------------------------------------------ */
  G.quiz = (el) => {
    const data = JSON.parse($('script', el).textContent);
    let done = 0, ok = 0;
    const score = h('div', { class: 'game-score mt-2' }, `0 de ${data.length} respondidas`);
    data.forEach((item, qi) => {
      const q = h('div', { class: 'quiz-q' });
      q.innerHTML = `<h3 class="h4"><span>${String(qi + 1).padStart(2, '0')}</span>${item.q}</h3>
        <div class="answers">${item.opts.map((o, i) => `<button class="answer" type="button" data-i="${i}">${o}</button>`).join('')}</div>
        <div class="feedback"></div>`;
      q.addEventListener('click', (e) => {
        const b = e.target.closest('.answer'); if (!b || q.dataset.done) return;
        q.dataset.done = 1; done++;
        const right = +b.dataset.i === item.a;
        if (right) ok++;
        $$('.answer', q).forEach((x) => { x.disabled = true; if (+x.dataset.i === item.a) x.classList.add('right'); });
        if (!right) b.classList.add('wrong');
        const fb = $('.feedback', q);
        fb.className = 'feedback ' + (right ? 'right' : 'wrong');
        fb.innerHTML = (right ? 'Correcto. ' : 'Incorrecto. ') + (item.why || '');
        score.textContent = `${done} de ${data.length} respondidas · ${ok} correctas` + (done === data.length && ok < data.length ? ' · Repasá las que fallaste' : '');
      });
      el.append(q);
    });
    el.append(score);
  };

  /* ------------------------------------------------------------------
     JUEGO: ¿Tono o semitono?   data-game="tono-semitono"
     ------------------------------------------------------------------ */
  function gameToneSemi(el) {
    let cur = null, ok = 0, total = 0;
    el.innerHTML = `<div class="row"><button class="btn" data-a="new">▶ Nueva pregunta</button><button class="btn btn-ghost" data-a="rep">↻ Repetir</button>
      <span class="game-score">Aciertos: 0 / 0</span></div>
      <div class="answers"><button class="answer" data-v="1">Semitono (1 traste)</button><button class="answer" data-v="2">Tono (2 trastes)</button></div>
      <div class="feedback muted">Escuchá dos notas seguidas y decidí si están a un semitono o a un tono.</div>`;
    const fb = $('.feedback', el), sc = $('.game-score', el);
    const playCur = () => G.seq([cur.a, cur.a + cur.st], 0.7);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'new') {
        cur = { a: 45 + Math.floor(Math.random() * 18), st: Math.random() < 0.5 ? 1 : 2, answered: false };
        $$('.answer', el).forEach((x) => { x.className = 'answer'; x.disabled = false; });
        fb.className = 'feedback muted'; fb.textContent = '¿Tono o semitono?';
        playCur();
      } else if (b.dataset.a === 'rep') { if (cur) playCur(); }
      else if (b.dataset.v) {
        if (!cur) { fb.textContent = 'Primero tocá “Nueva pregunta”.'; return; }
        if (cur.answered) return;
        cur.answered = true; total++;
        const right = +b.dataset.v === cur.st;
        if (right) ok++;
        $$('.answer', el).forEach((x) => { x.disabled = true; if (+x.dataset.v === cur.st) x.classList.add('right'); });
        if (!right) b.classList.add('wrong');
        fb.className = 'feedback ' + (right ? 'right' : 'wrong');
        fb.innerHTML = `${right ? 'Correcto.' : 'Incorrecto.'} Era ${cur.st === 1 ? 'un <b>semitono</b>' : 'un <b>tono</b>'}: ${G.pcName(cur.a % 12)} → ${G.pcName((cur.a + cur.st) % 12)}.`;
        sc.textContent = `Aciertos: ${ok} / ${total}`;
      }
    });
  }

  /* ------------------------------------------------------------------
     JUEGO: Encontrá la nota   data-game="encontra-nota" data-strings="6,5" data-frets="12"
     ------------------------------------------------------------------ */
  function gameFindNote(el) {
    const strings = (el.dataset.strings || '6,5').split(',').map(Number);
    const frets = +(el.dataset.frets || 12);
    el.innerHTML = `<div class="row" style="justify-content:space-between">
        <div class="row"><span class="muted">Buscá todas las</span><span class="target"></span><span class="game-score"></span></div>
        <button class="btn btn-sm" data-a="new">Otra nota →</button></div>
      <div class="fb-host mt-1" data-readout="off"></div><div class="feedback muted"></div>`;
    const host = $('.fb-host', el), fb = $('.feedback', el), tg = $('.target', el), sc = $('.game-score', el);
    host.dataset.strings = strings.join(','); host.dataset.frets = frets;
    const fbo = G.fretboard(host, { readout: false });
    let target = null, need = 0, found = 0, prev = null;
    const newTarget = () => {
      let pc;
      do pc = MAJOR[Math.floor(Math.random() * 7)]; while (pc === prev);
      prev = target = pc; found = 0; need = 0;
      strings.forEach((s) => { for (let f = 0; f <= frets; f++) if ((STR[s] + f) % 12 === pc) need++; });
      fbo.extra = []; fbo.redraw();
      tg.textContent = G.pcName(pc);
      sc.textContent = `0 / ${need}`;
      fb.className = 'feedback muted'; fb.textContent = `Hay ${need} en ${strings.length === 1 ? 'esta cuerda' : 'estas cuerdas'} (trastes 0 a ${frets}).`;
    };
    fbo.onPick = (s, f, midi, pc) => {
      if (fbo.extra.some((e) => e.s === s && e.f === f && e.cls === 'good')) return;
      if (pc === target) {
        found++;
        fbo.extra.push({ s, f, cls: 'good' });
        sc.textContent = `${found} / ${need}`;
        fb.className = 'feedback right';
        fb.textContent = found === need ? 'Están todas. Pasá a otra nota.' : `Correcto: ${s}ª cuerda, ${f === 0 ? 'al aire' : 'traste ' + f}.`;
      } else {
        const mark = { s, f, cls: 'bad' };
        fbo.extra.push(mark);
        fb.className = 'feedback wrong';
        fb.textContent = `Esa es ${G.pcName(pc)}. Contá los trastes desde la cuerda al aire.`;
        setTimeout(() => { fbo.extra = fbo.extra.filter((e) => e !== mark); fbo.redraw(); }, 1100);
      }
      fbo.redraw();
    };
    el.addEventListener('click', (e) => { if (e.target.closest('[data-a="new"]')) newTarget(); });
    document.addEventListener('g:names', () => { tg.textContent = G.pcName(target); });
    newTarget();
  }

  /* ------------------------------------------------------------------
     JUEGO: Reconocé el intervalo   data-game="intervalos" data-set="2M,3M,4J,5J,8J"
     El alumno puede elegir qué intervalos entran y la dirección; la elección se recuerda.
     ------------------------------------------------------------------ */
  const INTERVALS = {
    '2m': ['2ª menor', 1], '2M': ['2ª mayor', 2], '3m': ['3ª menor', 3], '3M': ['3ª mayor', 4],
    '4J': ['4ª justa', 5], '4A': ['Tritono', 6], '5J': ['5ª justa', 7], '6m': ['6ª menor', 8], '6M': ['6ª mayor', 9],
    '7m': ['7ª menor', 10], '7M': ['7ª mayor', 11], '8J': ['8ª justa', 12],
  };
  G.INTERVALS = INTERVALS;
  const pickRandom = (a) => a[Math.floor(Math.random() * a.length)];
  function gameIntervals(el) {
    const store = 'g-juego-int:' + (el.dataset.set || '');
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(store)); } catch (e) { /* sin preferencia guardada */ }
    let set = (saved && saved.set) || (el.dataset.set || '2M,3M,4J,5J,8J').split(',');
    let dir = (saved && saved.dir) || 'up';
    let cur = null, ok = 0, total = 0;
    el.innerHTML = `<details class="game-config"><summary>Elegir intervalos y dirección</summary>
        <div class="row mt-1"><div class="seg chips-iv multi" role="group" aria-label="Intervalos del juego">${Object.keys(INTERVALS).map((k) => `<button type="button" data-iv="${k}">${INTERVALS[k][0]}</button>`).join('')}</div></div>
        <div class="row mt-1"><span class="widget-title">Dirección</span><div class="seg" role="group" aria-label="Dirección">
          <button type="button" data-dir="up">Ascendente</button><button type="button" data-dir="down">Descendente</button><button type="button" data-dir="mix">Al azar</button></div></div>
      </details>
      <div class="row mt-1"><button class="btn" data-a="new">▶ Nueva pregunta</button><button class="btn btn-ghost" data-a="rep">↻ Repetir</button>
      <span class="game-score">Aciertos: 0 / 0</span></div>
      <div class="answers"></div>
      <div class="feedback muted">Suenan dos notas separadas y después juntas. ¿Qué intervalo es?</div>`;
    const fb = $('.feedback', el), sc = $('.game-score', el), ans = $('.answers', el);
    const order = Object.keys(INTERVALS);
    const paint = () => {
      set = order.filter((k) => set.includes(k));
      $$('[data-iv]', el).forEach((b) => b.setAttribute('aria-pressed', set.includes(b.dataset.iv)));
      $$('[data-dir]', el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.dir === dir));
      ans.innerHTML = set.map((k) => `<button class="answer" data-k="${k}">${INTERVALS[k][0]}</button>`).join('');
      localStorage.setItem(store, JSON.stringify({ set, dir }));
      cur = null;
    };
    const notes = () => { const st = INTERVALS[cur.k][1]; return cur.down ? [cur.r + st, cur.r] : [cur.r, cur.r + st]; };
    const playCur = () => { const n = notes(); G.seq(n, 0.75); G.together(n, { when: 1.7 }); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.iv) {
        const k = b.dataset.iv;
        if (set.includes(k)) { if (set.length > 2) set = set.filter((x) => x !== k); else { fb.className = 'feedback muted'; fb.textContent = 'Dejá al menos dos intervalos.'; return; } }
        else set = [...set, k];
        return paint();
      }
      if (b.dataset.dir) { dir = b.dataset.dir; return paint(); }
      if (b.dataset.a === 'new') {
        cur = { r: 45 + Math.floor(Math.random() * 10), k: pickRandom(set), down: dir === 'down' || (dir === 'mix' && Math.random() < 0.5), answered: false };
        $$('.answer', el).forEach((x) => { x.className = 'answer'; x.disabled = false; });
        fb.className = 'feedback muted'; fb.textContent = cur.down ? 'Escuchá… (descendente)' : 'Escuchá…';
        playCur();
      } else if (b.dataset.a === 'rep') { if (cur) playCur(); }
      else if (b.dataset.k) {
        if (!cur) { fb.textContent = 'Primero tocá “Nueva pregunta”.'; return; }
        if (cur.answered) return;
        cur.answered = true; total++;
        const right = b.dataset.k === cur.k;
        if (right) ok++;
        $$('.answer', el).forEach((x) => { x.disabled = true; if (x.dataset.k === cur.k) x.classList.add('right'); });
        if (!right) b.classList.add('wrong');
        const st = INTERVALS[cur.k][1], [a, z] = notes();
        fb.className = 'feedback ' + (right ? 'right' : 'wrong');
        fb.innerHTML = `${right ? 'Correcto.' : 'Incorrecto.'} Era: <b>${INTERVALS[cur.k][0]}</b> (${st} semitonos), ${cur.down ? 'descendente' : 'ascendente'}: ${G.pcName(a % 12)} → ${G.pcName(z % 12)}.`;
        sc.textContent = `Aciertos: ${ok} / ${total}`;
      }
    });
    paint();
  }

  /* ------------------------------------------------------------------
     JUEGO: ¿Qué acorde es?   data-game="acordes" data-set="maj,min"
     ------------------------------------------------------------------ */
  const TRIADS = { maj: ['Mayor', [0, 4, 7]], min: ['Menor', [0, 3, 7]], dim: ['Disminuido', [0, 3, 6]], aug: ['Aumentado', [0, 4, 8]] };
  function gameChords(el) {
    const store = 'g-juego-acordes';
    let set = (localStorage.getItem(store) || el.dataset.set || 'maj,min').split(',');
    let cur = null, ok = 0, total = 0;
    el.innerHTML = `<div class="row"><span class="widget-title">Tipos</span><div class="seg" role="group" aria-label="Tipos de acorde">${Object.keys(TRIADS).map((k) => `<button type="button" data-q="${k}">${TRIADS[k][0]}</button>`).join('')}</div></div>
      <div class="row mt-1"><button class="btn" data-a="new">▶ Nuevo acorde</button><button class="btn btn-ghost" data-a="rep">↻ Repetir</button>
      <span class="game-score">Aciertos: 0 / 0</span></div>
      <div class="answers"></div>
      <div class="feedback muted">Suena el acorde nota por nota y después junto. ¿De qué tipo es?</div>`;
    const fb = $('.feedback', el), sc = $('.game-score', el), ans = $('.answers', el);
    const paint = () => {
      set = Object.keys(TRIADS).filter((k) => set.includes(k));
      $$('[data-q]', el).forEach((b) => b.setAttribute('aria-pressed', set.includes(b.dataset.q)));
      ans.innerHTML = set.map((k) => `<button class="answer" data-k="${k}">${TRIADS[k][0]}</button>`).join('');
      localStorage.setItem(store, set.join(','));
      cur = null;
    };
    const mids = () => TRIADS[cur.k][1].map((x) => cur.r + x);
    const playCur = () => { const m = mids(); G.seq(m, 0.45); G.strum(m, { when: 1.5, spread: 0.03 }); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.q) {
        const k = b.dataset.q;
        if (set.includes(k)) { if (set.length > 2) set = set.filter((x) => x !== k); else { fb.className = 'feedback muted'; fb.textContent = 'Dejá al menos dos tipos.'; return; } }
        else set = [...set, k];
        return paint();
      }
      if (b.dataset.a === 'new') {
        cur = { r: 45 + Math.floor(Math.random() * 12), k: pickRandom(set), answered: false };
        $$('.answer', el).forEach((x) => { x.className = 'answer'; x.disabled = false; });
        fb.className = 'feedback muted'; fb.textContent = 'Escuchá…';
        playCur();
      } else if (b.dataset.a === 'rep') { if (cur) playCur(); }
      else if (b.dataset.k) {
        if (!cur) { fb.textContent = 'Primero tocá “Nuevo acorde”.'; return; }
        if (cur.answered) return;
        cur.answered = true; total++;
        const right = b.dataset.k === cur.k;
        if (right) ok++;
        $$('.answer', el).forEach((x) => { x.disabled = true; if (x.dataset.k === cur.k) x.classList.add('right'); });
        if (!right) b.classList.add('wrong');
        fb.className = 'feedback ' + (right ? 'right' : 'wrong');
        fb.innerHTML = `${right ? 'Correcto.' : 'Incorrecto.'} Era un acorde <b>${TRIADS[cur.k][0].toLowerCase()}</b>: ${mids().map((m) => G.pcName(m % 12)).join(' – ')}.`;
        sc.textContent = `Aciertos: ${ok} / ${total}`;
      }
    });
    paint();
  }

  /* ------------------------------------------------------------------
     JUEGO: Tocá la nota (con micrófono)   data-game="toca-nota"
     ------------------------------------------------------------------ */
  function gamePlayNote(el) {
    let target = null, ok = 0, hits = 0, onlyNatural = true, wait = false;
    el.innerHTML = `<div class="row" style="justify-content:space-between">
        <div class="row"><button class="btn" data-a="mic" type="button">Activar micrófono</button>
        <div class="seg" role="group" aria-label="Notas"><button type="button" data-n="nat" aria-pressed="true">Naturales</button><button type="button" data-n="all" aria-pressed="false">Las 12</button></div></div>
        <span class="game-score">Aciertos: 0</span></div>
      <div class="play-target mt-2"><span class="muted small">Tocá en tu guitarra:</span><b class="pt-note">—</b><span class="pt-heard small muted"></span></div>
      <div class="feedback muted">Activá el micrófono. Va a aparecer una nota: tocala en cualquier cuerda y traste.</div>`;
    const fb = $('.feedback', el), sc = $('.game-score', el), note = $('.pt-note', el), heard = $('.pt-heard', el), mic = $('[data-a="mic"]', el);
    const NAT = [0, 2, 4, 5, 7, 9, 11];
    const next = () => {
      let pc;
      do pc = onlyNatural ? pickRandom(NAT) : Math.floor(Math.random() * 12); while (pc === target);
      target = pc; hits = 0; wait = false;
      note.textContent = G.pcName(pc);
      fb.className = 'feedback muted'; fb.textContent = 'Escuchando…';
    };
    const onPitch = (r) => {
      if (!r || wait) { if (!r) heard.textContent = ''; return; }
      const pc = r.midi % 12;
      heard.textContent = `Escucho: ${G.pcName(pc)}`;
      if (pc === target && Math.abs(r.cents) < 35) {
        if (++hits >= 6) {
          wait = true; ok++;
          sc.textContent = `Aciertos: ${ok}`;
          fb.className = 'feedback right'; fb.textContent = `Correcto: ${G.pcName(target)}.`;
          setTimeout(next, 1100);
        }
      } else hits = 0;
    };
    el.addEventListener('click', async (e) => {
      const n = e.target.closest('[data-n]');
      if (n) { onlyNatural = n.dataset.n === 'nat'; $$('[data-n]', el).forEach((b) => b.setAttribute('aria-pressed', b === n)); if (G.mic.running) next(); return; }
      if (!e.target.closest('[data-a="mic"]')) return;
      if (G.mic.running) { G.mic.stop(); mic.textContent = 'Activar micrófono'; note.textContent = '—'; heard.textContent = ''; fb.className = 'feedback muted'; fb.textContent = 'Micrófono apagado.'; return; }
      try { await G.mic.start(onPitch); mic.textContent = 'Apagar micrófono'; next(); }
      catch (err) { fb.className = 'feedback wrong'; fb.textContent = 'No se pudo usar el micrófono. Revisá que el navegador tenga permiso para usarlo.'; }
    });
    document.addEventListener('g:names', () => { if (target !== null && G.mic.running) note.textContent = G.pcName(target); });
  }

  /* ------------------------------------------------------------------
     CONSTRUCTOR DE ESCALA MAYOR   data-scale-builder data-roots="C,G,D,A,E,F"
     ------------------------------------------------------------------ */
  G.scaleBuilder = (el) => {
    const roots = (el.dataset.roots || 'C,G,D,A,E,F').split(',');
    let root = roots[0], showDeg = false;
    el.innerHTML = `<div class="widget-head"><div class="row"><span class="widget-title">Tónica</span><div class="seg roots"></div></div>
        <div class="widget-controls"><div class="seg lab"><button data-l="n" aria-pressed="true">Notas</button><button data-l="d">Grados</button></div>
        <button class="btn btn-sm" data-a="play">▶ Subir y bajar</button></div></div>
      <div class="steps-row"></div>
      <p class="formula muted small mt-1"></p>
      <div class="fb-host mt-2" data-frets="12"></div>`;
    const rootsEl = $('.roots', el), row = $('.steps-row', el), host = $('.fb-host', el), formula = $('.formula', el);
    const fbo = G.fretboard(host);
    const draw = () => {
      rootsEl.innerHTML = roots.map((r) => `<button data-r="${r}" aria-pressed="${r === root}">${G.spelled(r[0], r.length > 1 ? (r[1] === 'b' ? -1 : 1) : 0)}</button>`).join('');
      const sc = G.majorScale(root);
      const notes = [...sc, { ...sc[0], degree: 8 }];
      const gaps = ['T', 'T', 'S', 'T', 'T', 'T', 'S'];
      row.innerHTML = notes.map((n, i) => `${i ? `<span class="step-gap ${gaps[i - 1]}">${gaps[i - 1]}</span>` : ''}
        <div class="step-note ${i === 0 || i === 7 ? 'root' : ''}" data-i="${i}"><b>${showDeg ? n.degree : G.spelled(n.letter, n.acc)}</b><small>${showDeg ? G.spelled(n.letter, n.acc) : 'grado ' + n.degree}</small></div>`).join('');
      const alts = sc.filter((n) => n.acc !== 0);
      formula.innerHTML = alts.length
        ? `Para que se cumpla la fórmula, esta escala necesita <b>${alts.map((n) => G.spelled(n.letter, n.acc)).join(', ')}</b>.`
        : 'Esta escala no necesita ninguna alteración: son todas notas naturales (las teclas blancas del piano).';
      fbo.notes = sc.map((n) => n.pc);
      fbo.root = sc[0].pc;
      fbo.label = showDeg ? 'degree' : 'name';
      fbo.redraw();
    };
    const midis = () => {
      const sc = G.majorScale(root);
      let base = 48 + sc[0].pc; if (base > 55) base -= 12;
      const up = [0, 2, 4, 5, 7, 9, 11, 12].map((x) => base + x);
      return up;
    };
    el.addEventListener('click', (e) => {
      const r = e.target.closest('[data-r]'), l = e.target.closest('[data-l]'), p = e.target.closest('[data-a="play"]'), sn = e.target.closest('.step-note');
      if (r) { root = r.dataset.r; draw(); G.play(midis()[0]); }
      if (l) { showDeg = l.dataset.l === 'd'; $$('[data-l]', el).forEach((b) => b.setAttribute('aria-pressed', b === l)); draw(); }
      if (sn) G.play(midis()[+sn.dataset.i]);
      if (p) {
        const up = midis(), seq = [...up, ...up.slice(0, 7).reverse()];
        const idx = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0];
        const gap = 0.42;
        G.seq(seq, gap);
        idx.forEach((i, k) => setTimeout(() => {
          $$('.step-note', row).forEach((x) => x.classList.toggle('lit', +x.dataset.i === i));
          if (k === idx.length - 1) setTimeout(() => $$('.step-note', row).forEach((x) => x.classList.remove('lit')), 500);
        }, k * gap * 1000));
      }
    });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* ------------------------------------------------------------------
     EJERCICIO 1-2-3-4 ("la araña")   data-spider
     ------------------------------------------------------------------ */
  G.spider = (el) => {
    el.innerHTML = `<div class="widget-head"><span class="widget-title">Ejercicio 1-2-3-4 · un dedo por traste</span>
      <div class="widget-controls"><label class="bpm">BPM <input type="range" min="40" max="140" value="60"><output>60</output></label>
      <label class="small row" style="gap:6px"><input type="checkbox" class="back" checked> ida y vuelta</label>
      <button class="btn btn-sm" data-a="go">▶ Empezar</button></div></div>
      <div class="fb-host" data-frets="5" data-readout="off"></div>
      <div class="readout"><span class="big">—</span><span class="where muted">Apretá Empezar y seguí el punto naranja.</span><span class="rh mono"></span></div>`;
    const host = $('.fb-host', el), big = $('.big', el), where = $('.where', el), rh = $('.rh', el);
    const fbo = G.fretboard(host, { readout: false, quiet: true });
    const build = () => {
      const seq = [];
      [6, 5, 4, 3, 2, 1].forEach((s) => [1, 2, 3, 4].forEach((f) => seq.push({ s, f })));
      if ($('.back', el).checked) [1, 2, 3, 4, 5, 6].forEach((s) => [4, 3, 2, 1].forEach((f) => seq.push({ s, f })));
      return seq;
    };
    let seq = build();
    const range = $('input[type=range]', el), out = $('output', el), go = $('[data-a="go"]', el);
    const loop = G.loop({
      bpm: 60, steps: 1e9,
      onStep(i, when, ms) {
        const p = seq[i % seq.length];
        G.play(STR[p.s] + p.f, { when, dur: 60 / loop.bpm * 0.95, vel: 0.85 });
        G.click(i % 4 === 0, when);
        setTimeout(() => {
          if (!loop.running) return;
          fbo.current = { s: p.s, f: p.f, label: String(p.f) };
          fbo.extra = [];
          fbo.redraw();
          big.textContent = `Dedo ${p.f}`;
          where.textContent = `${p.s}ª cuerda · traste ${p.f}`;
          const alt = i % 2 === 0;
          rh.textContent = alt ? 'dedos: i · púa: ↓' : 'dedos: m · púa: ↑';
        }, ms);
      },
      onStop() { fbo.current = null; fbo.redraw(); big.textContent = '—'; where.textContent = 'Pausado.'; rh.textContent = ''; },
    });
    range.addEventListener('input', () => { out.textContent = range.value; loop.setBpm(+range.value); });
    $('.back', el).addEventListener('change', () => { seq = build(); });
    go.addEventListener('click', () => {
      if (loop.running) { loop.stop(); go.textContent = '▶ Empezar'; }
      else { seq = build(); loop.setBpm(+range.value); loop.start(); go.textContent = '■ Parar'; }
    });
  };

  /* ------------------------------------------------------------------
     RASGUEO CON PROGRESIÓN   data-strum="Em,Am"
     ------------------------------------------------------------------ */
  const PATTERN = [
    { b: '1', d: '↓' }, { b: 'y', d: '' }, { b: '2', d: '↓' }, { b: 'y', d: '↑' },
    { b: '3', d: '' }, { b: 'y', d: '↑' }, { b: '4', d: '↓' }, { b: 'y', d: '' },
  ];
  G.strumPlayer = (el) => {
    const chords = (el.dataset.strum || 'Em,Am').split(',');
    el.innerHTML = `<div class="two-col" style="align-items:center;gap:28px">
        <div class="row" style="gap:22px"><div class="chord-now">${chords[0]}<small>${CHORDS[chords[0]].name}</small></div>
        <div class="muted small next">Después: ${chords[1] || chords[0]}</div></div>
        <div class="widget-controls" style="justify-content:flex-end"><label class="bpm">BPM <input type="range" min="50" max="120" value="70"><output>70</output></label>
        <label class="small row" style="gap:6px"><input type="checkbox" class="clk" checked> metrónomo</label>
        <button class="btn" data-a="go">▶ Tocar ${chords.join(' → ')}</button></div></div>
      <div class="beat-grid mt-2">${PATTERN.map((p, i) => `<div class="beat ${p.d ? '' : 'rest'}" data-i="${i}"><span class="n">${p.b}</span><span class="d">${p.d || '·'}</span></div>`).join('')}</div>
      <p class="small muted mt-1">Contá en voz alta “1 y 2 y 3 y 4 y”. La mano derecha baja y sube <b>siempre</b>, como un péndulo: en los puntos (·) pasa por el aire sin tocar las cuerdas.</p>`;
    const now = $('.chord-now', el), next = $('.next', el), range = $('input[type=range]', el), out = $('output', el), go = $('[data-a="go"]', el);
    const loop = G.loop({
      bpm: 70, subdiv: 2, steps: 8 * chords.length,
      onStep(i, when, ms) {
        const ci = Math.floor(i / 8), k = i % 8, c = chords[ci], p = PATTERN[k];
        if (p.d) G.strum(G.chordMidis(c), { when, dir: p.d === '↑' ? 'up' : 'down', vel: k === 0 ? 0.9 : 0.72, spread: 0.022 });
        if ($('.clk', el).checked && k % 2 === 0) G.click(k === 0, when);
        setTimeout(() => {
          if (!loop.running) return;
          $$('.beat', el).forEach((b) => b.classList.toggle('now', +b.dataset.i === k));
          now.innerHTML = `${c}<small>${CHORDS[c].name}</small>`;
          next.textContent = `Después: ${chords[(ci + 1) % chords.length]}`;
        }, ms);
      },
      onStop() { $$('.beat', el).forEach((b) => b.classList.remove('now')); },
    });
    range.addEventListener('input', () => { out.textContent = range.value; loop.setBpm(+range.value); });
    go.addEventListener('click', () => {
      if (loop.running) { loop.stop(); go.textContent = `▶ Tocar ${chords.join(' → ')}`; }
      else { loop.setBpm(+range.value); loop.start(); go.textContent = '■ Parar'; }
    });
  };

  /* ------------------------------------------------------------------
     METRÓNOMO   data-metronome
     ------------------------------------------------------------------ */
  G.metronome = (el) => {
    el.innerHTML = `<div class="row" style="justify-content:space-between">
      <div class="lights"></div>
      <div class="widget-controls"><label class="bpm">BPM <input type="range" min="40" max="200" value="80"><output>80</output></label>
      <div class="seg beats"><button data-b="2">2/4</button><button data-b="3">3/4</button><button data-b="4" aria-pressed="true">4/4</button></div>
      <button class="btn" data-a="go">▶ Empezar</button></div></div>`;
    let beats = 4;
    const lights = $('.lights', el), range = $('input[type=range]', el), out = $('output', el), go = $('[data-a="go"]', el);
    const drawLights = () => (lights.innerHTML = Array.from({ length: beats }, (_, i) => `<span class="light ${i === 0 ? 'accent' : ''}"></span>`).join(''));
    drawLights();
    const loop = G.loop({
      bpm: 80, steps: 1e9,
      onStep(i, when, ms) {
        const k = i % beats;
        G.click(k === 0, when);
        setTimeout(() => $$('.light', el).forEach((l, j) => l.classList.toggle('on', j === k)), ms);
      },
      onStop() { $$('.light', el).forEach((l) => l.classList.remove('on')); },
    });
    range.addEventListener('input', () => { out.textContent = range.value; loop.setBpm(+range.value); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-b]');
      if (b) { beats = +b.dataset.b; $$('[data-b]', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); drawLights(); }
    });
    go.addEventListener('click', () => {
      if (loop.running) { loop.stop(); go.textContent = '▶ Empezar'; }
      else { loop.setBpm(+range.value); loop.start(); go.textContent = '■ Parar'; }
    });
  };

  /* ------------------------------------------------------------------
     AFINADOR (micrófono + notas de referencia)   data-tuner
     ------------------------------------------------------------------ */
  /* Detección de altura con el micrófono (YIN simplificado).
     G.mic.start(cb) llama a cb({ freq, midi, cents }) o cb(null) en silencio; G.mic.stop() corta.
     El audio se analiza en el dispositivo: no se graba ni se envía. */
  G.mic = (() => {
    let ctx = null, stream = null, an = null, raf = 0, buf = null, cb = null, hist = [];
    const detect = (b, sr) => {
      let rms = 0;
      for (let i = 0; i < b.length; i++) rms += b[i] * b[i];
      if (Math.sqrt(rms / b.length) < 0.008) return -1;
      const minT = Math.floor(sr / 1000), maxT = Math.floor(sr / 60), W = b.length - maxT;
      const d = new Float32Array(maxT + 1);
      for (let t = minT; t <= maxT; t++) {
        let s = 0;
        for (let i = 0; i < W; i++) { const x = b[i] - b[i + t]; s += x * x; }
        d[t] = s;
      }
      // diferencia normalizada acumulada
      let run = 0, best = -1;
      const n = new Float32Array(maxT + 1);
      for (let t = minT; t <= maxT; t++) { run += d[t]; n[t] = run ? (d[t] * (t - minT + 1)) / run : 1; }
      for (let t = minT + 1; t < maxT; t++) {
        if (n[t] < 0.15) { while (t + 1 < maxT && n[t + 1] < n[t]) t++; best = t; break; }
      }
      if (best < 0) return -1;
      const a = n[best - 1], c = n[best], e = n[best + 1];
      const shift = (a - e) / (2 * (a - 2 * c + e)) || 0;
      return sr / (best + (Math.abs(shift) < 1 ? shift : 0));
    };
    let tick = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (tick++ % 2) return; // ~30 lecturas por segundo alcanzan y cuidan la batería
      an.getFloatTimeDomainData(buf);
      const f = detect(buf, ctx.sampleRate);
      if (f <= 0 || f > 1200) { hist = []; cb && cb(null); return; }
      hist.push(f); if (hist.length > 5) hist.shift();
      const med = [...hist].sort((x, y) => x - y)[Math.floor(hist.length / 2)];
      const midi = Math.round(69 + 12 * Math.log2(med / 440));
      cb && cb({ freq: med, midi, cents: 1200 * Math.log2(med / (440 * Math.pow(2, (midi - 69) / 12))) });
    };
    return {
      async start(fn) {
        cb = fn;
        if (raf) return;
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        an = ctx.createAnalyser(); an.fftSize = 2048;
        buf = new Float32Array(an.fftSize);
        ctx.createMediaStreamSource(stream).connect(an);
        loop();
      },
      stop() {
        cancelAnimationFrame(raf); raf = 0; hist = [];
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (ctx) ctx.close();
        stream = ctx = an = null;
      },
      get running() { return !!raf; },
      detect, // expuesto para pruebas y para futuros juegos que escuchen lo que toca el alumno
    };
  })();

  G.tuner = (el) => {
    const list = [6, 5, 4, 3, 2, 1];
    el.innerHTML = `<div class="tuner-mic">
        <div class="widget-head"><span class="widget-title">Afinador con micrófono</span><button class="btn btn-sm" data-a="mic" type="button">Activar micrófono</button></div>
        <div class="tm-body">
          <svg class="tm-gauge" viewBox="0 -4 240 136" aria-hidden="true">
            <path d="M 24 120 A 96 96 0 0 1 216 120" fill="none" stroke="rgba(58,46,34,.18)" stroke-width="12" stroke-linecap="round"/>
            <path class="tm-ok" d="M 110 24.5 A 96 96 0 0 1 130 24.5" fill="none" stroke="#557039" stroke-width="12"/>
            ${[-50, -25, 0, 25, 50].map((c) => { const a = (c / 50) * 70 * Math.PI / 180; return `<text x="${120 + 117 * Math.sin(a)}" y="${124 - 117 * Math.cos(a)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="#6B5A47">${c > 0 ? '+' + c : c}</text>`; }).join('')}
            <line class="tm-needle" x1="120" y1="120" x2="120" y2="36" stroke="#1A1410" stroke-width="3" stroke-linecap="round" style="transform-origin:120px 120px"/>
            <circle cx="120" cy="120" r="7" fill="#1A1410"/>
          </svg>
          <div class="tm-read">
            <div class="tm-note">—</div>
            <div class="tm-hint small">Activá el micrófono y tocá una cuerda al aire.</div>
            <div class="tm-hz small mono muted"></div>
          </div>
        </div>
        <p class="small muted mt-1">Afiná en un lugar silencioso y tocá una cuerda por vez.</p>
      </div>
      <div class="widget-title mt-3">Notas de referencia</div>
      <div class="note-row mt-1" style="grid-template-columns:repeat(6,minmax(0,1fr))">${list.map((s) => `<button class="note-btn" data-s="${s}">
        <span class="es">${s}ª cuerda</span><span class="en" data-pc="${STR[s] % 12}"></span><span class="hint">${s === 6 ? 'la más gruesa' : s === 1 ? 'la más fina' : ''}</span></button>`).join('')}</div>
      <div class="row mt-2"><label class="small row" style="gap:6px"><input type="checkbox" class="rep"> Repetir la nota (para afinar de oído)</label>
      <button class="btn btn-sm btn-ghost" data-a="strum">Rasguear al aire</button></div>`;
    const micBtn = $('[data-a="mic"]', el), needle = $('.tm-needle', el), noteEl = $('.tm-note', el), hint = $('.tm-hint', el), hz = $('.tm-hz', el);
    const show = (r) => {
      if (!r) { el.classList.remove('tm-in'); return; }
      // cuerda al aire más cercana
      let best = 6;
      for (let s = 1; s <= 6; s++) if (Math.abs(r.freq - G.midiToFreq(STR[s])) < Math.abs(r.freq - G.midiToFreq(STR[best]))) best = s;
      const c = Math.max(-50, Math.min(50, r.cents));
      needle.style.transform = `rotate(${(c / 50) * 70}deg)`;
      noteEl.textContent = G.pcName(r.midi % 12) + (Math.floor(r.midi / 12) - 1);
      const ok = Math.abs(r.cents) < 5;
      el.classList.toggle('tm-in', ok);
      const target = STR[best] === r.midi ? `${best}ª cuerda` : `más cerca de la ${best}ª cuerda (${G.pcName(STR[best] % 12)})`;
      hint.textContent = ok ? `Afinada · ${target}` : r.cents < 0 ? `Baja ${Math.round(-r.cents)} cents: tensá un poco la cuerda · ${target}` : `Alta ${Math.round(r.cents)} cents: aflojá un poco la cuerda · ${target}`;
      hz.textContent = `${r.freq.toFixed(1)} Hz`;
    };
    micBtn.addEventListener('click', async () => {
      if (G.mic.running) { G.mic.stop(); micBtn.textContent = 'Activar micrófono'; noteEl.textContent = '—'; hint.textContent = 'Micrófono apagado.'; hz.textContent = ''; needle.style.transform = ''; return; }
      try {
        await G.mic.start(show);
        micBtn.textContent = 'Apagar micrófono';
        hint.textContent = 'Escuchando… tocá una cuerda al aire.';
      } catch (err) {
        hint.textContent = 'No se pudo usar el micrófono. Revisá que el navegador tenga permiso para usarlo.';
      }
    });
    const names = () => $$('[data-pc]', el).forEach((x) => (x.textContent = G.pcName(+x.dataset.pc)));
    names(); document.addEventListener('g:names', names);
    let timer = null, active = null;
    const stop = () => { clearInterval(timer); timer = null; active = null; $$('.note-btn', el).forEach((b) => b.classList.remove('on')); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.note-btn');
      if (e.target.closest('[data-a="strum"]')) { stop(); G.strum([40, 45, 50, 55, 59, 64], { spread: 0.06 }); return; }
      if (!b) return;
      const s = +b.dataset.s;
      if (active === s) { stop(); return; }
      stop();
      G.play(STR[s]);
      if ($('.rep', el).checked) {
        active = s; b.classList.add('on');
        timer = setInterval(() => G.play(STR[s]), 2200);
      } else { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 400); }
    });
  };

  /* ------------------------------------------------------------------
     PARTES DE LA GUITARRA   data-anatomy  (criolla / eléctrica: cambia el gráfico)
     ------------------------------------------------------------------ */
  const ANATOMY = {
    criolla: {
      label: 'Guitarra criolla',
      parts: [
        { n: 'Clavijero y clavijas', x: 150, y: 40, d: 'Cabeza abierta con rodillos donde se enrollan las cuerdas. Girando cada clavija se sube o se baja la tensión para afinar.' },
        { n: 'Cejuela', x: 194, y: 73, d: 'Pieza ranurada al principio del diapasón que guía y separa las cuerdas. Desde acá se cuentan los trastes.' },
        { n: 'Mástil, diapasón y trastes', x: 150, y: 190, d: 'Diapasón ancho y plano. Las barritas de metal dividen los trastes: cada traste es un semitono.' },
        { n: 'Boca y roseta', x: 150, y: 352, d: 'Abertura por donde sale el sonido de la caja. La roseta decora y refuerza el borde.' },
        { n: 'Caja de resonancia', x: 88, y: 472, d: 'Caja hueca de madera (tapa, aros y fondo) que amplifica la vibración de las cuerdas sin electricidad.' },
        { n: 'Puente', x: 150, y: 470, d: 'Pieza pegada a la tapa donde se atan las cuerdas. Sobre él apoya el hueso (cejilla) que transmite la vibración a la caja.' },
      ],
    },
    electrica: {
      label: 'Guitarra eléctrica',
      parts: [
        { n: 'Clavijero', x: 168, y: 36, d: 'Las seis clavijas en línea. Mantienen las cuerdas de acero tensas y afinadas.' },
        { n: 'Cejuela', x: 190, y: 73, d: 'Pieza ranurada al principio del diapasón que guía las cuerdas. Desde acá se cuentan los trastes.' },
        { n: 'Mástil y diapasón con marcas', x: 150, y: 196, d: 'Más angosto que el de la criolla. Tiene marcas en los trastes 3, 5, 7, 9 y 12 para ubicarse.' },
        { n: 'Pastillas (micrófonos)', x: 150, y: 392, d: 'Imanes con bobinas debajo de las cuerdas: convierten la vibración en señal eléctrica.' },
        { n: 'Selector y perillas', x: 212, y: 470, d: 'El selector elige qué pastilla suena; las perillas controlan volumen y tono.' },
        { n: 'Puente', x: 150, y: 492, d: 'Sostiene las cuerdas sobre el cuerpo y permite ajustar la altura y la afinación de cada una.' },
        { n: 'Cuerpo sólido', x: 88, y: 470, d: 'Madera maciza, sin caja hueca: sin amplificador casi no suena. Los recortes (cutaways) dejan llegar a los trastes agudos.' },
        { n: 'Entrada del cable (jack)', x: 236, y: 518, d: 'Donde se conecta el cable que va al amplificador.' },
      ],
    },
  };
  function fretYs(nut, bridge, n) {
    const L = bridge - nut; const ys = [];
    for (let k = 1; k <= n; k++) ys.push(nut + L * (1 - Math.pow(2, -k / 12)));
    return ys;
  }
  function svgCriolla() {
    const nut = 74, bridge = 470;
    let s = `<svg viewBox="0 0 300 560" class="anat-svg" role="img" aria-label="Guitarra criolla">`;
    s += `<path d="M150 262 C 95 262 70 287 72 322 C 74 352 92 364 90 387 C 88 407 55 422 52 467 C 50 517 95 547 150 547 C 205 547 250 517 248 467 C 245 422 212 407 210 387 C 208 364 226 352 228 322 C 230 287 205 262 150 262 Z" fill="#D9A35F" stroke="#1A1410" stroke-width="3"/>`;
    s += `<circle cx="150" cy="352" r="34" fill="none" stroke="#8E5A2B" stroke-width="5"/><circle cx="150" cy="352" r="27" fill="#2D1B0F"/>`;
    s += `<path d="M128 72 L 123 14 Q 150 2 177 14 L 172 72 Z" fill="#3B2618" stroke="#1A1410" stroke-width="2.5"/>`;
    s += `<rect x="136" y="20" width="9" height="42" rx="4" fill="#1A1410"/><rect x="155" y="20" width="9" height="42" rx="4" fill="#1A1410"/>`;
    [26, 40, 54].forEach((y) => { s += `<rect x="111" y="${y - 3}" width="12" height="6" rx="2" fill="#E9DCC0" stroke="#1A1410"/><rect x="177" y="${y - 3}" width="12" height="6" rx="2" fill="#E9DCC0" stroke="#1A1410"/>`; });
    s += `<rect x="133" y="${nut}" width="34" height="${272 - nut}" fill="#2D1B0F" stroke="#1A1410" stroke-width="2"/>`;
    fretYs(nut, bridge, 12).forEach((y) => (s += `<line x1="133" y1="${y}" x2="167" y2="${y}" stroke="#B9A88C" stroke-width="1.6"/>`));
    s += `<rect x="131" y="${nut - 5}" width="38" height="6" rx="1.5" fill="#F4EBD9" stroke="#1A1410" stroke-width="1"/>`;
    s += `<rect x="110" y="${bridge - 8}" width="80" height="16" rx="4" fill="#3B2618"/><line x1="122" y1="${bridge - 3}" x2="178" y2="${bridge - 3}" stroke="#F4EBD9" stroke-width="2.5"/>`;
    for (let i = 0; i < 6; i++) s += `<line x1="${137 + i * 5.2}" y1="${nut}" x2="${126 + i * 9.6}" y2="${bridge}" stroke="#F4EBD9" stroke-width="${0.6 + (5 - i) * 0.16}" opacity=".9"/>`;
    return s;
  }
  function svgElectrica() {
    const nut = 74, bridge = 492;
    let s = `<svg viewBox="0 0 300 560" class="anat-svg" role="img" aria-label="Guitarra eléctrica">`;
    s += `<path d="M118 300 C 100 266 70 262 66 300 C 62 335 82 352 76 382 C 68 412 48 440 54 482 C 62 532 110 550 150 550 C 190 550 238 532 246 482 C 252 440 232 412 224 382 C 218 352 240 330 238 296 C 234 262 205 258 182 290 Z" fill="#C4502A" stroke="#1A1410" stroke-width="3"/>`;
    s += `<path d="M112 360 C 104 400 100 450 112 500 L 196 512 C 214 470 206 400 192 360 Z" fill="#F4EBD9" stroke="#1A1410" stroke-width="1.5"/>`;
    s += `<path d="M137 72 L 134 18 Q 140 4 162 8 L 192 22 Q 198 36 182 42 L 164 72 Z" fill="#E8C68A" stroke="#1A1410" stroke-width="2.5"/>`;
    [0, 1, 2, 3, 4, 5].forEach((i) => (s += `<circle cx="${143 + i * 7.5}" cy="${17 + i * 4}" r="3" fill="#E9DCC0" stroke="#1A1410"/>`));
    s += `<rect x="136" y="${nut}" width="28" height="${330 - nut}" fill="#E8C68A" stroke="#1A1410" stroke-width="2"/>`;
    const fy = fretYs(nut, bridge, 21).filter((y) => y < 330);
    fy.forEach((y) => (s += `<line x1="136" y1="${y}" x2="164" y2="${y}" stroke="#8A7558" stroke-width="1.4"/>`));
    const mid = (k) => (k === 1 ? (nut + fy[0]) / 2 : (fy[k - 2] + fy[k - 1]) / 2);
    [3, 5, 7, 9, 15].forEach((k) => { if (fy[k - 1]) s += `<circle cx="150" cy="${mid(k)}" r="2.6" fill="#1A1410"/>`; });
    if (fy[11]) s += `<circle cx="145" cy="${mid(12)}" r="2.4" fill="#1A1410"/><circle cx="155" cy="${mid(12)}" r="2.4" fill="#1A1410"/>`;
    s += `<rect x="134" y="${nut - 5}" width="32" height="6" rx="1.5" fill="#F4EBD9" stroke="#1A1410" stroke-width="1"/>`;
    [385, 445].forEach((y) => {
      s += `<rect x="124" y="${y - 8}" width="52" height="16" rx="4" fill="#1A1410"/>`;
      for (let i = 0; i < 6; i++) s += `<circle cx="${132 + i * 7.2}" cy="${y}" r="1.8" fill="#B9A88C"/>`;
    });
    s += `<rect x="118" y="${bridge - 10}" width="64" height="20" rx="3" fill="#B9A88C" stroke="#1A1410" stroke-width="1.5"/>`;
    s += `<line x1="198" y1="412" x2="206" y2="430" stroke="#1A1410" stroke-width="3" stroke-linecap="round"/>`;
    s += `<circle cx="204" cy="470" r="8" fill="#1A1410"/><circle cx="214" cy="497" r="8" fill="#1A1410"/>`;
    s += `<circle cx="236" cy="518" r="6" fill="#B9A88C" stroke="#1A1410" stroke-width="1.5"/>`;
    for (let i = 0; i < 6; i++) s += `<line x1="${139 + i * 4.4}" y1="${nut}" x2="${128 + i * 8.8}" y2="${bridge}" stroke="#3A2E22" stroke-width="${0.5 + (5 - i) * 0.14}" opacity=".85"/>`;
    return s;
  }
  G.anatomy = (el) => {
    let type = 'criolla', sel = 0;
    el.innerHTML = `<div class="widget-head"><span class="widget-title">Partes de la guitarra</span>
        <div class="seg" role="group" aria-label="Tipo de guitarra"><button data-t="criolla">Criolla</button><button data-t="electrica">Eléctrica</button></div></div>
      <div class="anat"><div class="anat-fig"></div><div class="anat-info"><ol class="anat-list"></ol><div class="anat-desc"></div></div></div>`;
    const fig = $('.anat-fig', el), list = $('.anat-list', el), desc = $('.anat-desc', el);
    const draw = () => {
      const a = ANATOMY[type];
      if (sel >= a.parts.length) sel = 0;
      let s = type === 'criolla' ? svgCriolla() : svgElectrica();
      a.parts.forEach((p, i) => {
        s += `<g class="anat-dot" data-i="${i}" tabindex="0"><circle cx="${p.x}" cy="${p.y}" r="12" fill="${i === sel ? '#1A1410' : '#FAF4E6'}" stroke="#1A1410" stroke-width="2"/>
          <text x="${p.x}" y="${p.y + 4.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" fill="${i === sel ? '#FAF4E6' : '#1A1410'}">${i + 1}</text></g>`;
      });
      fig.innerHTML = s + '</svg>';
      list.innerHTML = a.parts.map((p, i) => `<li><button class="${i === sel ? 'on' : ''}" data-i="${i}"><span>${i + 1}</span>${p.n}</button></li>`).join('');
      desc.innerHTML = `<b>${sel + 1}. ${a.parts[sel].n}</b><p>${a.parts[sel].d}</p>`;
      $$('[data-t]', el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === type));
    };
    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]'), p = e.target.closest('[data-i]');
      if (t) { type = t.dataset.t; sel = 0; draw(); }
      if (p) { sel = +p.dataset.i; draw(); }
    });
    el.addEventListener('keydown', (e) => { const p = e.target.closest('.anat-dot'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = +p.dataset.i; draw(); } });
    draw();
  };

  /* ------------------------------------------------------------------
     Tarea: las casillas se recuerdan en este dispositivo
     ------------------------------------------------------------------ */
  function persistChecklists() {
    $$('.checklist').forEach((list, li) => {
      $$('input[type=checkbox]', list).forEach((cb, i) => {
        const key = `g-check:${location.pathname.split('/').slice(-2).join('/')}:${li}:${i}`;
        cb.checked = localStorage.getItem(key) === '1';
        cb.addEventListener('change', () => localStorage.setItem(key, cb.checked ? '1' : '0'));
      });
    });
  }

  /* ------------------------------------------------------------------
     MARCAR COMO VISTO: cada alumno marca clases, temas y análisis.
     Se guarda en el navegador de cada uno (localStorage), no se comparte.
     ------------------------------------------------------------------ */
  const DONE = 'g-visto:';
  const BASE = new URL(ROOT || './', location.href).pathname;
  const pageKey = (path) => decodeURIComponent(path).replace(BASE, '');
  G.isDone = (k) => localStorage.getItem(DONE + k) === '1';
  const isMarkable = (k) => /^(clases\/clase-[^/]+|teoria\/(?!index)[^/]+|guitarristas\/(?!index)[^/]+)\.html$/.test(k);
  function doneControls() {
    const here = pageKey(location.pathname);
    if (isMarkable(here)) {
      const word = here.startsWith('clases/') ? 'vista' : 'visto';
      const what = here.startsWith('clases/') ? 'esta clase' : here.startsWith('teoria/') ? 'este tema' : 'este análisis';
      const btns = [];
      const paint = () => btns.forEach((b) => {
        const on = G.isDone(here);
        b.setAttribute('aria-pressed', on);
        b.textContent = on ? `✓ Marcado como ${word}` : `Marcar ${what} como ${word}`;
      });
      const make = () => {
        const b = h('button', { class: 'btn btn-sm done-btn', type: 'button' });
        b.addEventListener('click', () => {
          if (G.isDone(here)) localStorage.removeItem(DONE + here); else localStorage.setItem(DONE + here, '1');
          paint();
        });
        btns.push(b);
        return b;
      };
      const meta = $('.page-hero .meta-row');
      if (meta) meta.append(make());
      const pagerSec = $('.pager') && $('.pager').closest('section');
      const end = h('div', { class: 'wrap done-end' });
      end.innerHTML = `<p class="muted small">¿Terminaste ${what}? Marcalo para ver tu avance en el índice.</p>`;
      end.append(make());
      if (pagerSec) pagerSec.before(end); else ($('main') || document.body).append(end);
      paint();
    }
    // avance en los índices y tarjetas
    let total = 0, done = 0;
    $$('a.card[href], .table td a[href]').forEach((a) => {
      const k = pageKey(new URL(a.getAttribute('href'), location.href).pathname);
      if (!isMarkable(k)) return;
      if (a.classList.contains('card')) total++;
      if (!G.isDone(k)) return;
      if (a.classList.contains('card')) {
        done++;
        a.classList.add('is-done');
        const body = $('.card-body', a);
        if (body && !$('.done-badge', body)) body.prepend(h('span', { class: 'done-badge' }, '✓ ' + (k.startsWith('clases/') ? 'Vista' : 'Visto')));
      } else {
        const row = a.closest('tr');
        if (row && !row.querySelector('.done-tick')) a.append(h('span', { class: 'done-tick', 'aria-label': 'vista' }, ' ✓'));
      }
    });
    const hero = $('.page-hero .wrap');
    if (hero && total >= 2 && /index\.html$|\/$/.test(location.pathname)) {
      const p = h('p', { class: 'progress-note small' });
      p.textContent = done ? `Marcaste ${done} de ${total} como ${SECTION === 'clases' ? 'vistas' : 'vistos'}.` : 'Al terminar cada página, marcala como vista al final: acá vas a ver tu avance.';
      hero.append(p);
    }
  }

  /* Botón para volver arriba en páginas largas */
  function backToTop() {
    const b = h('a', { class: 'to-top', href: '#top', 'aria-label': 'Volver arriba' }, '↑ Arriba');
    document.body.id = document.body.id || 'top';
    b.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.append(b);
    const check = () => b.classList.toggle('show', window.scrollY > window.innerHeight * 1.5 && document.documentElement.scrollHeight > window.innerHeight * 3);
    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  /* ------------------------------------------------------------------
     En pantallas chicas, los grupos de 5 o más opciones se muestran como
     lista desplegable (el CSS decide cuál se ve). La lista maneja los mismos botones.
     ------------------------------------------------------------------ */
  function syncSelects() {
    $$('main .seg').forEach((seg) => {
      const btns = $$('button', seg);
      if (btns.length < 5 || seg.classList.contains('multi') || !btns.every((b) => b.dataset.v !== undefined)) return;
      seg.classList.add('has-select');
      let sel = seg.nextElementSibling;
      if (!sel || !sel.classList.contains('seg-select')) {
        sel = h('select', { class: 'seg-select' });
        const lab = seg.closest('.row, .widget-head, .widget-controls');
        const t = lab && $('.widget-title', lab);
        sel.setAttribute('aria-label', t ? t.textContent : 'Opción');
        sel.addEventListener('change', () => { const b = btns.find((x) => x.dataset.v === sel.value) || $$('button', seg).find((x) => x.dataset.v === sel.value); if (b) b.click(); });
        seg.after(sel);
      }
      const opts = btns.map((b) => `<option value="${b.dataset.v}">${b.textContent}</option>`).join('');
      if (sel._opts !== opts) { sel.innerHTML = opts; sel._opts = opts; }
      const on = btns.find((b) => b.getAttribute('aria-pressed') === 'true');
      sel.value = on ? on.dataset.v : '';
    });
  }
  let selTimer = 0;
  const watchSelects = () => {
    syncSelects();
    new MutationObserver(() => { clearTimeout(selTimer); selTimer = setTimeout(syncSelects, 30); })
      .observe(document.querySelector('main') || document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed'] });
  };

  /* ------------------------------------------------------------------
     Arranque
     ------------------------------------------------------------------ */
  function init() {
    buildShell();
    $$('[data-fretboard]').forEach((el) => G.fretboard(el));
    $$('[data-keyboard]').forEach((el) => G.keyboard(el));
    $$('[data-chord]').forEach((el) => G.chordDiagram(el));
    $$('[data-play]').forEach(bindPlay);
    $$('[data-note-row]').forEach((el) => G.noteRow(el));
    $$('[data-quiz]').forEach((el) => G.quiz(el));
    $$('[data-game="tono-semitono"]').forEach(gameToneSemi);
    $$('[data-game="encontra-nota"]').forEach(gameFindNote);
    $$('[data-game="intervalos"]').forEach(gameIntervals);
    $$('[data-game="acordes"]').forEach(gameChords);
    $$('[data-game="toca-nota"]').forEach(gamePlayNote);
    $$('[data-scale-builder]').forEach((el) => G.scaleBuilder(el));
    $$('[data-spider]').forEach((el) => G.spider(el));
    $$('[data-strum]').forEach((el) => G.strumPlayer(el));
    $$('[data-metronome]').forEach((el) => G.metronome(el));
    $$('[data-tuner]').forEach((el) => G.tuner(el));
    $$('[data-anatomy]').forEach((el) => G.anatomy(el));
    persistChecklists();
    document.addEventListener('g:names', () => {
      $$('.fb').forEach((el) => el._fb && el._fb.redraw());
      $$('[data-keyboard]').forEach((el) => el._kb && el._kb.redraw());
      $$('[data-name-pc]').forEach((x) => (x.textContent = G.pcName(+x.dataset.namePc)));
    });
    $$('[data-name-pc]').forEach((x) => (x.textContent = G.pcName(+x.dataset.namePc)));
    watchSelects();
    doneControls();
    backToTop();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
