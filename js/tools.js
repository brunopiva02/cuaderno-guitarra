/* ==========================================================================
   Cuaderno de guitarra — herramientas de teoría (escalas, intervalos,
   tríadas, acordes de la escala, CAGED, buscador de notas, diagramas).
   Se carga después de site.js y usa G.fretboard, G.play, G.spelled, etc.
   ========================================================================== */
(function () {
  const G = window.G;
  if (!G || !G.fretboard) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const STR = [null, 64, 59, 55, 50, 45, 40];
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LPC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const MAJ = [0, 2, 4, 5, 7, 9, 11];
  const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const mod = (n, m = 12) => ((n % m) + m) % m;
  const nm = (n) => G.spelled(n.letter, n.acc);
  const keyOf = (s) => {
    const acc = s.length > 1 ? (s[1] === '#' ? 1 : -1) : 0;
    return { letter: s[0], acc, pc: mod(LPC[s[0]] + acc) };
  };
  /** Nota a `steps` letras y `semis` semitonos de `root` (bien escrita) */
  const spellStep = (root, semis, steps) => {
    const L = LETTERS[mod(LETTERS.indexOf(root.letter) + steps, 7)];
    const pc = mod(root.pc + semis);
    return { letter: L, acc: mod(pc - LPC[L] + 6) - 6, pc };
  };
  const parsePc = (s) => keyOf(String(s).replace('♯', '#').replace('♭', 'b').trim()).pc;
  const seg = (name, items, cur) =>
    `<div class="seg" data-seg="${name}">${items.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('')}</div>`;
  const setSeg = (el, name, v) => $$(`[data-seg="${name}"] button`, el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
  /** Selector de largo del diapasón (hasta el 15 o hasta el 22, como una eléctrica estándar) */
  const fretSeg = (cur, def = 15) => `<span class="widget-title">Trastes</span>${seg('fr', [[def, 'Hasta el ' + def], [22, 'Hasta el 22']], cur)}`;
  const rootSeg = (cur) => `<div class="seg roots" data-seg="root">${[...Array(12).keys()].map((pc) => `<button type="button" data-v="${pc}" aria-pressed="${pc === cur}">${G.pcName(pc)}</button>`).join('')}</div>`;
  /** Secuencia que se puede cortar */
  const runner = () => {
    let timers = [];
    return {
      stop() { timers.forEach(clearTimeout); timers = []; G.stopAll && G.stopAll(); },
      at(ms, fn) { timers.push(setTimeout(fn, ms)); },
    };
  };

  /* ------------------------------------------------------------------
     ESCALAS
     seq: [semitonos desde la tónica, pasos de letra]
     ------------------------------------------------------------------ */
  const SCALES = {
    major: { name: 'Mayor', seq: [[0, 0], [2, 1], [4, 2], [5, 3], [7, 4], [9, 5], [11, 6]], q: 'maj', rel: 'minor' },
    minor: { name: 'Menor natural', seq: [[0, 0], [2, 1], [3, 2], [5, 3], [7, 4], [8, 5], [10, 6]], q: 'min', rel: 'major' },
    harmonic: { name: 'Menor armónica', seq: [[0, 0], [2, 1], [3, 2], [5, 3], [7, 4], [8, 5], [11, 6]], q: 'min' },
    pentaMaj: { name: 'Pentatónica mayor', seq: [[0, 0], [2, 1], [4, 2], [7, 4], [9, 5]], q: 'maj', rel: 'pentaMin' },
    pentaMin: { name: 'Pentatónica menor', seq: [[0, 0], [3, 2], [5, 3], [7, 4], [10, 6]], q: 'min', rel: 'pentaMaj' },
    bluesMaj: { name: 'Blues mayor', seq: [[0, 0], [2, 1], [3, 2], [4, 2], [7, 4], [9, 5]], q: 'maj', base: 'pentaMaj', blue: 3, rel: 'bluesMin' },
    bluesMin: { name: 'Blues menor', seq: [[0, 0], [3, 2], [5, 3], [6, 4], [7, 4], [10, 6]], q: 'min', base: 'pentaMin', blue: 6, rel: 'bluesMaj' },
  };
  G.SCALES = SCALES;
  const degLabel = (semis, steps) => {
    const d = semis - MAJ[steps];
    return (d < 0 ? '♭'.repeat(-d) : '♯'.repeat(d)) + (steps + 1);
  };
  /** Escribe la escala como en la notación habitual: la grafía con menos alteraciones
      (sin dobles). Si las dos tienen la misma cantidad (Fa♯/Sol♭), decide la preferencia ♯/♭. */
  G.spellScale = (key, rootPc) => {
    const sc = SCALES[key];
    const ref = SCALES[sc.base || (sc.seq.length === 5 ? (sc.q === 'maj' ? 'major' : 'minor') : key)];
    const tryRoot = (name, s = sc) => {
      const root = keyOf(name);
      return s.seq.map(([x, st]) => {
        let n = spellStep(root, x, st);
        // nota blue con doble alteración (ej. Si♭♭ en Mi♭ blues): se escribe con la letra anterior (La)
        if (s.blue === x && Math.abs(n.acc) > 1) n = spellStep(root, x, st - 1);
        return { ...n, semis: x, deg: degLabel(x, st), blue: s.blue === x };
      });
    };
    const cost = (name) => tryRoot(name, ref).reduce((a, n) => a + (Math.abs(n.acc) > 1 ? 10 : Math.abs(n.acc)), 0);
    const pref = G.acc() === 'flat' ? [FLAT, SHARP] : [SHARP, FLAT];
    const [a, b] = pref.map((arr) => arr[rootPc]);
    return tryRoot(cost(b) < cost(a) ? b : a);
  };
  const roleOf = (semis, q) => {
    if (semis === 0) return 'root';
    if (semis === 3 || semis === 4) return q === 'maj' ? (semis === 4 ? 'third' : 'blue') : (semis === 3 ? 'third' : 'n');
    if (semis === 7) return 'fifth';
    return 'n';
  };

  /* Formas abiertas del CAGED (de 6ª a 1ª cuerda, -1 = no se toca) */
  const CAGED = {
    maj: {
      C: { pc: 0, f: [-1, 3, 2, 0, 1, 0] }, A: { pc: 9, f: [-1, 0, 2, 2, 2, 0] }, G: { pc: 7, f: [3, 2, 0, 0, 0, 3] },
      E: { pc: 4, f: [0, 2, 2, 1, 0, 0] }, D: { pc: 2, f: [-1, -1, 0, 2, 3, 2] },
    },
    min: {
      C: { pc: 0, f: [-1, 3, 1, 0, 1, 3] }, A: { pc: 9, f: [-1, 0, 2, 2, 1, 0] }, G: { pc: 7, f: [3, 1, 0, 0, 3, 3] },
      E: { pc: 4, f: [0, 2, 2, 0, 0, 0] }, D: { pc: 2, f: [-1, -1, 0, 2, 3, 1] },
    },
  };
  G.CAGED = CAGED;
  /** Forma CAGED trasladada a una tónica: lista de {s,f} (puede haber una copia una octava arriba) */
  const cagedAt = (q, letter, rootPc, maxF = 15) => {
    const sh = CAGED[q][letter];
    const shift = mod(rootPc - sh.pc);
    const copies = [];
    [shift, shift + 12, shift - 12].forEach((off) => {
      const notes = sh.f.map((f, i) => (f < 0 ? null : { s: 6 - i, f: f + off })).filter(Boolean);
      if (notes.every((n) => n.f >= 0 && n.f <= maxF)) copies.push({ off, notes });
    });
    return copies;
  };
  G.cagedAt = cagedAt;

  /** Posiciones: 3 notas por cuerda (escalas de 7) o 2 por cuerda (pentatónicas); blues = pentatónica + nota blue */
  G.scalePositions = (key, rootPc) => {
    const sc = SCALES[key];
    const base = sc.base ? SCALES[sc.base] : sc;
    const semis = base.seq.map((x) => x[0]);
    const pcs = semis.map((s) => mod(rootPc + s));
    const nps = semis.length === 5 ? 2 : 3;
    const out = semis.map((s, k) => {
      const list = [];
      let q = 40 + mod(pcs[k] - 4);
      while (list.length < nps * 6) { if (pcs.includes(mod(q))) list.push(q); q++; }
      let notes = [];
      [6, 5, 4, 3, 2, 1].forEach((st, i) => {
        for (let j = 0; j < nps; j++) { const m = list[i * nps + j]; notes.push({ s: st, f: m - STR[st], m }); }
      });
      if (notes.some((n) => n.f < 0)) notes = notes.map((n) => ({ ...n, f: n.f + 12, m: n.m + 12 }));
      return { k, startDeg: degLabel(s, base.seq[k][1]), notes };
    });
    out.forEach((p) => {
      const fs = p.notes.map((n) => n.f);
      p.lo = Math.min(...fs); p.hi = Math.max(...fs);
      if (sc.blue !== undefined) {
        const bpc = mod(rootPc + sc.blue);
        for (let st = 1; st <= 6; st++) for (let f = p.lo; f <= p.hi; f++) if (mod(STR[st] + f) === bpc) p.notes.push({ s: st, f, m: STR[st] + f, blue: true });
      }
      if (nps === 2) {
        const q = sc.q;
        p.caged = Object.keys(CAGED[q]).find((L) => cagedAt(q, L, rootPc).length && [-12, 0, 12].some((d) => {
          const sh = CAGED[q][L], off = mod(rootPc - sh.pc) + d;
          return sh.f.every((f, i) => f < 0 || p.notes.some((n) => n.s === 6 - i && n.f === f + off));
        }));
      }
    });
    // Posición 1 = la que empieza en la tónica sobre la 6ª cuerda; después, subiendo por el mástil
    out.forEach((p, i) => (p.num = i + 1));
    return out;
  };

  /* ------------------------------------------------------------------
     EXPLORADOR DE ESCALAS
     data-scale-explorer data-scales="major,minor,..." data-root="C" data-scale="major"
     ------------------------------------------------------------------ */
  G.scaleExplorer = (el) => {
    const keys = (el.dataset.scales || 'major,minor,harmonic,pentaMaj,pentaMin,bluesMaj,bluesMin').split(',');
    let key = el.dataset.scale && keys.includes(el.dataset.scale) ? el.dataset.scale : keys[0];
    let rootPc = el.dataset.root ? parsePc(el.dataset.root) : 0;
    let view = 'name', pos = null, reveal = null, maxF = 15;
    const run = runner();
    el.classList.add('scx');
    el.innerHTML = `<div class="widget-head"><div class="row"><span class="widget-title">Tónica</span><span class="root-host"></span></div></div>
      ${keys.length > 1 ? `<div class="row mt-1"><span class="widget-title">Escala</span>${seg('scale', keys.map((k) => [k, SCALES[k].name]), key)}</div>` : ''}
      <div class="steps-row mt-2"></div>
      <p class="formula small muted mt-1"></p>
      <div class="rel-host"></div>
      <div class="row mt-2 scx-view" style="justify-content:space-between">
        <div class="row"><span class="widget-title">Ver</span>${seg('view', [['name', 'Notas'], ['deg', 'Grados'], ['practice', 'Práctica']], view)}</div>
        <button class="btn btn-sm" type="button" data-a="play">▶ Subir y bajar</button>
      </div>
      <div class="row mt-1 pos-row"><span class="widget-title">Posición</span><div class="seg" data-seg="pos"></div>${fretSeg(15)}</div>
      <div class="fb-host mt-1" data-frets="15"></div>
      <div class="legend small"></div>
      <p class="pos-note small muted mt-1"></p>`;
    const host = $('.fb-host', el), row = $('.steps-row', el), formula = $('.formula', el), posSeg = $('[data-seg="pos"]', el);
    const fbo = G.fretboard(host);
    let positions = [];
    const draw = () => {
      const sc = SCALES[key];
      const notes = G.spellScale(key, rootPc);
      $('.root-host', el).innerHTML = rootSeg(rootPc);
      // fila de notas con distancias
      const all = [...notes, { ...notes[0], semis: 12, deg: '8' }];
      row.innerHTML = all.map((n, i) => {
        let gap = '';
        if (i) {
          const d = n.semis - all[i - 1].semis;
          gap = `<span class="step-gap ${d === 1 ? 'S' : 'T'}">${d === 1 ? 'S' : d === 2 ? 'T' : d === 3 ? '1½T' : d + 'st'}</span>`;
        }
        const cls = i === 0 || i === all.length - 1 ? 'root' : n.blue ? 'blue' : '';
        return `${gap}<div class="step-note ${cls}" data-i="${i}"><b>${view === 'deg' ? n.deg : nm(n)}</b><small>${view === 'deg' ? nm(n) : n.blue ? 'blue' : 'grado ' + n.deg}</small></div>`;
      }).join('');
      formula.innerHTML = `${sc.name} de <b>${nm(notes[0])}</b>: ${notes.map(nm).join(' · ')}. Fórmula en grados: ${notes.map((n) => n.deg).join(' ')}.`;
      // relativa
      const rk = sc.rel;
      const rel = $('.rel-host', el);
      if (rk && keys.includes(rk)) {
        const rpc = sc.q === 'maj' ? mod(rootPc + 9) : mod(rootPc + 3);
        const rn = G.spellScale(rk, rpc)[0];
        rel.innerHTML = `<div class="note mt-1"><b>Escala relativa</b>${sc.name} de ${nm(notes[0])} tiene las mismas notas que ${SCALES[rk].name.toLowerCase()} de ${nm(rn)}, empezando desde otro lugar. <button class="btn btn-sm btn-ghost" type="button" data-rel="${rk}" data-rpc="${rpc}">Ver ${SCALES[rk].name.toLowerCase()} de ${nm(rn)}</button></div>`;
      } else rel.innerHTML = '';
      // posiciones
      positions = G.scalePositions(key, rootPc);
      if (pos !== null && pos >= positions.length) pos = null;
      posSeg.innerHTML = [['all', 'Todo el diapasón'], ...positions.map((p) => [p.num, p.caged ? `${p.num} · forma ${p.caged}` : String(p.num)])]
        .map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${(pos === null && v === 'all') || pos === v}">${l}</button>`).join('');
      // diapasón
      const labelOf = (n) => (view === 'practice' ? '' : view === 'deg' ? n.deg : nm(n));
      const mark = (st, f, n) => ({ s: st, f, cls: n.blue ? 'blue' : roleOf(n.semis, sc.q), label: reveal && reveal.s === st && reveal.f === f ? nm(n) : labelOf(n) });
      const bySemi = (pc) => notes.find((n) => n.pc === pc);
      fbo.extra = [];
      fbo.box = null;
      fbo.start = 0; fbo.frets = maxF;
      if (pos === null) {
        for (let st = 1; st <= 6; st++) for (let f = 0; f <= maxF; f++) {
          const n = bySemi(mod(STR[st] + f));
          if (n) fbo.extra.push(mark(st, f, n));
        }
        $('.pos-note', el).textContent = positions.length === 5
          ? 'Elegí una posición para ver una sola caja. La 1 empieza en la tónica sobre la 6ª cuerda y las siguientes suben por el mástil; la última nota de cada caja es la primera de la siguiente.'
          : 'Elegí una posición para ver la escala con 3 notas por cuerda. La 1 empieza en la tónica sobre la 6ª cuerda; cada una de las siguientes empieza en el grado que sigue.';
      } else {
        // se ve todo el mástil: la posición elegida resaltada y enmarcada, el resto atenuado
        const p = positions[pos - 1];
        fbo.frets = Math.max(maxF, p.hi);
        fbo.box = { lo: p.lo, hi: p.hi };
        const inPos = new Set(p.notes.map((x) => x.s + ':' + x.f));
        if (p.hi + 12 <= maxF) p.notes.forEach((x) => inPos.add(x.s + ':' + (x.f + 12)));
        for (let st = 1; st <= 6; st++) for (let f = 0; f <= fbo.frets; f++) {
          const n = bySemi(mod(STR[st] + f));
          if (!n) continue;
          if (inPos.has(st + ':' + f)) fbo.extra.push(mark(st, f, n));
          else fbo.extra.push({ s: st, f, cls: 'dim', label: view === 'practice' ? '' : labelOf(n) });
        }
        $('.pos-note', el).innerHTML = `Posición ${p.num}: trastes ${p.lo} a ${p.hi}. Empieza en el grado <b>${p.startDeg}</b> sobre la 6ª cuerda` +
          (p.caged ? `. Contiene la forma de <b>${nm(notes[0])}${sc.q === 'min' ? ' menor' : ''}</b> que en el sistema CAGED se llama <b>forma ${p.caged}</b>.` : '.');
      }
      fbo.root = null; fbo.notes = null; fbo.positions = null;
      fbo.redraw();
      const thirdName = sc.q === 'maj' ? '3ª mayor' : '3ª menor';
      $('.legend', el).innerHTML = `<span><i class="dot root"></i>Tónica (1)</span><span><i class="dot third"></i>${thirdName}</span><span><i class="dot fifth"></i>5ª justa</span>${sc.blue !== undefined ? '<span><i class="dot blue"></i>Nota blue</span>' : ''}<span><i class="dot n"></i>Otras notas</span>${pos !== null ? '<span><i class="dot dim"></i>Fuera de la posición</span>' : ''}`;
    };
    fbo.onPick = (st, f) => {
      if (view !== 'practice') return;
      reveal = { s: st, f }; draw();
      setTimeout(() => { reveal = null; draw(); }, 1300);
    };
    const play = () => {
      run.stop();
      const sc = SCALES[key];
      let seq;
      if (pos === null) {
        let base = 48 + rootPc; if (base > 54) base -= 12;
        const up = [...sc.seq.map((x) => base + x[0]), base + 12];
        seq = [...up, ...up.slice(0, -1).reverse()].map((m, i, a) => ({ m, i: i < up.length ? i : a.length - 1 - i }));
        const gap = 0.4;
        G.seq(seq.map((x) => x.m), gap);
        seq.forEach((x, k) => run.at(k * gap * 1000, () => $$('.step-note', row).forEach((n) => n.classList.toggle('lit', +n.dataset.i === x.i))));
        run.at(seq.length * gap * 1000, () => $$('.step-note', row).forEach((n) => n.classList.remove('lit')));
      } else {
        const p = positions[pos - 1];
        const up = [...p.notes].sort((a, b) => a.m - b.m || b.s - a.s);
        seq = [...up, ...up.slice(0, -1).reverse()];
        const gap = 0.32;
        G.seq(seq.map((x) => x.m), gap);
        seq.forEach((x, k) => run.at(k * gap * 1000, () => { fbo.current = { s: x.s, f: x.f, label: '' }; fbo.redraw(); }));
        run.at(seq.length * gap * 1000, () => { fbo.current = null; fbo.redraw(); });
      }
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-seg] button');
      const rel = e.target.closest('[data-rel]');
      if (rel) { key = rel.dataset.rel; rootPc = +rel.dataset.rpc; pos = null; setSeg(el, 'scale', key); draw(); return; }
      if (e.target.closest('[data-a="play"]')) { play(); return; }
      const sn = e.target.closest('.step-note');
      if (sn) { let base = 48 + rootPc; if (base > 54) base -= 12; const sc = SCALES[key]; const i = +sn.dataset.i; G.play(base + (i < sc.seq.length ? sc.seq[i][0] : 12)); return; }
      if (!b) return;
      const name = b.parentElement.dataset.seg, v = b.dataset.v;
      run.stop(); fbo.current = null;
      if (name === 'root') { rootPc = +v; pos = null; G.play(48 + rootPc > 54 ? 36 + rootPc : 48 + rootPc); }
      if (name === 'scale') { key = v; pos = null; setSeg(el, 'scale', v); }
      if (name === 'view') { view = v; setSeg(el, 'view', v); }
      if (name === 'pos') pos = v === 'all' ? null : +v;
      if (name === 'fr') { maxF = +v; setSeg(el, 'fr', v); }
      draw();
    });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* ------------------------------------------------------------------
     CALCULADORA DE INTERVALOS   data-interval-calc
     ------------------------------------------------------------------ */
  // yt: video oficial (o el más difundido) · t: segundo donde aparece el intervalo
  const IV = [
    { st: 1, num: 2, name: '2ª menor', sh: '2m', cat: ['menores', 'disonantes'], ratio: '16:15', ref: 'Tema de “Tiburón” (John Williams)', yt: 'U3-FZHYnS3k', t: 0 },
    { st: 2, num: 2, name: '2ª mayor', sh: '2M', cat: ['mayores', 'disonantes'], ratio: '9:8', ref: '“Cumpleaños feliz” (2ª y 3ª nota)', yt: 'iyklpbfVdmc', t: 0 },
    { st: 3, num: 3, name: '3ª menor', sh: '3m', cat: ['menores'], ratio: '6:5', ref: '“Canción de cuna” de Brahms (2ª y 3ª nota)' },
    { st: 4, num: 3, name: '3ª mayor', sh: '3M', cat: ['mayores'], ratio: '5:4', ref: '“When the Saints Go Marching In”' },
    { st: 5, num: 4, name: '4ª justa', sh: '4J', cat: ['justos'], ratio: '4:3', ref: 'Marcha nupcial (Wagner)' },
    { st: 6, num: 4, name: 'Tritono (4ª aumentada)', sh: '4A / 5d', cat: ['disonantes'], ratio: '45:32', ref: 'Tema de “Los Simpson” (“The Simp-sons”)' },
    { st: 7, num: 5, name: '5ª justa', sh: '5J', cat: ['justos'], ratio: '3:2', ref: 'Tema principal de “Star Wars”', yt: 'e9lapdvLSGw', t: 0 },
    { st: 8, num: 6, name: '6ª menor', sh: '6m', cat: ['menores'], ratio: '8:5', ref: '“In My Life”, The Beatles (introducción)' },
    { st: 9, num: 6, name: '6ª mayor', sh: '6M', cat: ['mayores'], ratio: '5:3', ref: '“My Bonnie Lies over the Ocean”' },
    { st: 10, num: 7, name: '7ª menor', sh: '7m', cat: ['menores', 'disonantes'], ratio: '16:9', ref: '“Somewhere” (West Side Story): “There’s a place”', yt: '_SQ4ogstDVE', t: 34 },
    { st: 11, num: 7, name: '7ª mayor', sh: '7M', cat: ['mayores', 'disonantes'], ratio: '15:8', ref: '“Take On Me”, a-ha (estribillo: “Take on me”)', yt: 'djV11Xbc914', t: 53 },
    { st: 12, num: 8, name: '8ª justa', sh: '8J', cat: ['justos'], ratio: '2:1', ref: '“Over the Rainbow” (“Some-where”)', yt: 'PSZxmZmBfnU', t: 0 },
  ];
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  /** Link a la grabación, en el segundo donde está el intervalo */
  const ytLink = (x) => !x.yt ? '' : `<a class="yt-link" href="https://www.youtube.com/watch?v=${x.yt}${x.t ? '&t=' + x.t + 's' : ''}" target="_blank" rel="noopener" title="Abrir en YouTube">▶ ${x.t ? 'en ' + mmss(x.t) : 'desde el inicio'}</a>`;
  G.IV = IV;
  const ivPositions = (rootPc, semis, dir, only) => {
    const list = [];
    for (let s1 = 1; s1 <= 6; s1++) {
      if (only && s1 !== only) continue;
      for (let f1 = 0; f1 <= 12; f1++) {
        const p1 = STR[s1] + f1;
        if (mod(p1) !== rootPc) continue;
        const p2 = dir === 'up' ? p1 + semis : p1 - semis;
        for (let s2 = 1; s2 <= 6; s2++) {
          if (Math.abs(s1 - s2) > 3) continue;
          const f2 = p2 - STR[s2];
          if (f2 < 0 || f2 > 12 || (s1 === s2 && f1 === f2)) continue;
          const fretted = [f1, f2].filter((f) => f > 0);
          const span = fretted.length === 2 ? Math.abs(f1 - f2) : 0;
          if (span > 4 || (f1 === 0 && f2 > 5) || (f2 === 0 && f1 > 5)) continue;
          list.push({ a: { s: s1, f: f1, m: p1 }, b: { s: s2, f: f2, m: p2 }, span, avg: (f1 + f2) / 2 });
        }
      }
    }
    return list.sort((x, y) => x.span - y.span || x.avg - y.avg);
  };
  G.intervalCalc = (el) => {
    let a = 0, b = 4, dir = 'up', how = 'mel', unit = 'st', only = 0, pi = 0;
    el.innerHTML = `<div class="icalc-notes">
        <div class="row"><span class="widget-title">1ª nota</span><span class="a-host"></span></div>
        <div class="row mt-1"><span class="widget-title">2ª nota</span><span class="b-host"></span></div>
      </div>
      <div class="row mt-2">${seg('dir', [['up', 'Ascendente ↑'], ['down', 'Descendente ↓']], dir)}${seg('how', [['mel', 'Melódico'], ['arm', 'Armónico']], how)}${seg('unit', [['st', 'Semitonos'], ['t', 'Tonos']], unit)}</div>
      <div class="icalc-result panel soft mt-2"></div>
      <div class="widget-head mt-2"><span class="widget-title">En la guitarra</span>
        <div class="widget-controls"><span class="small muted">Cuerda de la 1ª nota</span>${seg('only', [[0, 'Todas'], [6, '6ª'], [5, '5ª'], [4, '4ª'], [3, '3ª'], [2, '2ª'], [1, '1ª']], only)}
        <span class="pos-count small mono"></span><button class="btn btn-sm btn-ghost" data-a="prev" type="button">←</button><button class="btn btn-sm btn-ghost" data-a="next" type="button">→</button></div></div>
      <div class="fb-host" data-frets="12" data-readout="off"></div>
      <p class="pos-where small mt-1"></p>`;
    const fbo = G.fretboard($('.fb-host', el), { readout: false });
    const semis = () => { const d = dir === 'up' ? mod(b - a) : mod(a - b); return d === 0 ? 12 : d; };
    const dist = (s) => unit === 'st' ? `${s} ${s === 1 ? 'semitono' : 'semitonos'}` : `${s / 2} ${s === 2 ? 'tono' : 'tonos'}`.replace('.5', '½').replace('0½', '½');
    const notesFor = () => {
      const iv = IV.find((x) => x.st === semis());
      const rn = keyOf((G.acc() === 'flat' ? FLAT : SHARP)[a]);
      const steps = (iv.num - 1) * (dir === 'up' ? 1 : -1);
      const tn = spellStep(rn, dir === 'up' ? iv.st : -iv.st, steps);
      return { iv, rn, tn: Math.abs(tn.acc) > 1 ? null : tn };
    };
    const playIt = () => {
      const s = semis();
      let p1 = 48 + a; if (dir === 'down') p1 += 12; if (p1 > 60) p1 -= 12;
      const p2 = dir === 'up' ? p1 + s : p1 - s;
      if (how === 'arm') G.together([p1, p2]); else G.seq([p1, p2], 0.75);
    };
    const draw = () => {
      $('.a-host', el).innerHTML = rootSeg(a).replace('data-seg="root"', 'data-seg="a"');
      $('.b-host', el).innerHTML = rootSeg(b).replace('data-seg="root"', 'data-seg="b"');
      const { iv, rn, tn } = notesFor();
      $('.icalc-result', el).innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-start">
          <div><span class="eyebrow" style="margin:0">Intervalo</span><h3 class="mt-1">${iv.name} <span class="muted">(${iv.sh})</span></h3>
          <p class="mt-1">${nm(rn)} → ${tn ? nm(tn) : G.pcName(b)} · <b>${dist(iv.st)}</b> · ${dir === 'up' ? 'ascendente' : 'descendente'}</p></div>
          <button class="btn" type="button" data-a="play">▶ Escuchar</button></div>
        <p class="small muted mt-1">Proporción de frecuencias en afinación justa: ${iv.ratio}. ${dir === 'up' ? 'Referencia: ' + iv.ref + ' ' + ytLink(iv) : 'Las referencias de canciones son para el intervalo ascendente.'}${a === b ? ' Elegiste la misma nota: se toma como octava.' : ''}</p>`;
      const pos = ivPositions(a, iv.st, dir, only);
      if (pi >= pos.length) pi = 0;
      const p = pos[pi];
      fbo.extra = p ? [{ s: p.a.s, f: p.a.f, cls: 'root', label: '1' }, { s: p.b.s, f: p.b.f, cls: 'third', label: iv.sh.split(' ')[0] }] : [];
      // las demás apariciones de las dos notas, atenuadas
      const bpc = dir === 'up' ? mod(a + iv.st) : mod(a - iv.st);
      for (let st = 1; st <= 6; st++) for (let f = 0; f <= 12; f++) {
        const pc = mod(STR[st] + f);
        if ((pc === a || pc === bpc) && !(p && ((p.a.s === st && p.a.f === f) || (p.b.s === st && p.b.f === f))))
          fbo.extra.push({ s: st, f, cls: 'dim', label: pc === a ? '1' : iv.sh.split(' ')[0] });
      }
      fbo.redraw();
      $('.pos-count', el).textContent = pos.length ? `${pi + 1} de ${pos.length}` : 'sin posiciones';
      $('.pos-where', el).innerHTML = p
        ? `1ª nota: ${p.a.s}ª cuerda, ${p.a.f === 0 ? 'al aire' : 'traste ' + p.a.f}. 2ª nota: ${p.b.s}ª cuerda, ${p.b.f === 0 ? 'al aire' : 'traste ' + p.b.f}. Separación: ${p.span} ${p.span === 1 ? 'traste' : 'trastes'}.`
        : 'No hay posiciones cómodas (hasta 4 trastes de separación) con ese filtro. Probá con otra cuerda.';
    };
    el.addEventListener('click', (e) => {
      if (e.target.closest('a.yt-link')) return; // el link abre YouTube sin tocar la fila
      if (e.target.closest('[data-a="play"]')) return playIt();
      if (e.target.closest('[data-a="prev"]')) { pi = Math.max(0, pi - 1); return draw(); }
      if (e.target.closest('[data-a="next"]')) { pi += 1; const n = ivPositions(a, semis(), dir, only).length; if (pi >= n) pi = 0; return draw(); }
      const btn = e.target.closest('[data-seg] button');
      if (!btn) return;
      const name = btn.parentElement.dataset.seg, v = btn.dataset.v;
      if (name === 'a') { a = +v; pi = 0; }
      if (name === 'b') { b = +v; pi = 0; }
      if (name === 'dir') dir = v;
      if (name === 'how') how = v;
      if (name === 'unit') unit = v;
      if (name === 'only') { only = +v; pi = 0; }
      ['dir', 'how', 'unit', 'only'].forEach((n) => setSeg(el, n, { dir, how, unit, only }[n]));
      draw();
      if (name === 'a' || name === 'b' || name === 'dir') playIt();
    });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* ------------------------------------------------------------------
     TABLA DE INTERVALOS   data-interval-table
     Elegís la tónica y muestra los 12 intervalos desde esa nota
     ------------------------------------------------------------------ */
  G.intervalTable = (el) => {
    let a = 0, sel = 0, unit = 'st', filter = 'todos';
    el.innerHTML = `<div class="row"><span class="widget-title">Tónica</span><span class="t-host"></span></div>
      <div class="widget-head mt-2"><span class="widget-title">Los 12 intervalos</span>
        <div class="widget-controls">${seg('cat', [['todos', 'Todos'], ['mayores', 'Mayores'], ['menores', 'Menores'], ['justos', 'Justos'], ['disonantes', 'Disonantes']], filter)}${seg('unit', [['st', 'Semitonos'], ['t', 'Tonos']], unit)}</div></div>
      <div class="table-wrap"><table class="table iv-table"><thead><tr><th>Distancia</th><th>Intervalo</th><th>Cifrado</th><th class="to-h"></th><th>Proporción</th><th>Referencia (ascendente)</th><th></th></tr></thead><tbody></tbody></table></div>
      <p class="small muted mt-1">Tocá una fila para escuchar el intervalo: primero las dos notas separadas y después juntas.</p>`;
    const rootKey = () => keyOf((G.acc() === 'flat' ? FLAT : SHARP)[a]);
    const spell = (x) => {
      const tn = spellStep(rootKey(), x.st, x.num - 1);
      return Math.abs(tn.acc) > 1 ? G.pcName(mod(a + x.st)) : nm(tn);
    };
    const dist = (st) => unit === 'st' ? `${st} ${st === 1 ? 'semitono' : 'semitonos'}` : `${st / 2} ${st === 2 ? 'tono' : 'tonos'}`.replace('.5', '½').replace('0½', '½');
    const play = (st) => { const p1 = 48 + a, p2 = p1 + st; G.seq([p1, p2], 0.6); G.together([p1, p2], { when: 1.45 }); };
    const draw = () => {
      $('.t-host', el).innerHTML = rootSeg(a);
      $('.to-h', el).textContent = `De ${nm(rootKey())} a…`;
      $('tbody', el).innerHTML = IV.map((x) =>
        `<tr class="${x.st === sel ? 'on' : ''} ${filter !== 'todos' && !x.cat.includes(filter) ? 'dim' : ''}" data-st="${x.st}"><td class="mono">${dist(x.st)}</td><td>${x.name}</td><td class="mono">${x.sh}</td><td><b>${spell(x)}</b></td><td class="mono">${x.ratio}</td><td>${x.ref} ${ytLink(x)}</td><td><button class="btn btn-sm btn-ghost" type="button" aria-label="Escuchar ${x.name}">▶</button></td></tr>`).join('');
    };
    el.addEventListener('click', (e) => {
      if (e.target.closest('a.yt-link')) return;
      const tr = e.target.closest('tr[data-st]');
      if (tr) { sel = +tr.dataset.st; draw(); return play(sel); }
      const btn = e.target.closest('[data-seg] button');
      if (!btn) return;
      const name = btn.parentElement.dataset.seg, v = btn.dataset.v;
      if (name === 'root') { a = +v; G.play(48 + a); }
      if (name === 'cat') filter = v;
      if (name === 'unit') unit = v;
      setSeg(el, 'cat', filter); setSeg(el, 'unit', unit);
      draw();
    });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* ------------------------------------------------------------------
     ACORDES: calidad, cifrado, tríadas por grupos de cuerdas
     ------------------------------------------------------------------ */
  const QUAL = {
    '4,7': ['', 'Mayor'], '3,7': ['m', 'Menor'], '3,6': ['°', 'Disminuido'], '4,8': ['+', 'Aumentado'],
    '4,7,11': ['maj7', 'Séptima mayor'], '4,7,10': ['7', 'Dominante (séptima)'], '3,7,10': ['m7', 'Menor séptima'],
    '3,6,10': ['m7♭5', 'Semidisminuido'], '3,6,9': ['°7', 'Disminuido séptima'], '3,7,11': ['m(maj7)', 'Menor con 7ª mayor'],
    '4,8,11': ['maj7♯5', 'Aumentado con 7ª mayor'],
  };
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const romanOf = (k, iv) => {
    const minor = iv[0] === 3;
    let r = minor ? ROMAN[k].toLowerCase() : ROMAN[k];
    const key = iv.join(',');
    if (key === '3,6') r += '°';
    if (key === '4,8') r += '+';
    if (iv.length === 3) r += { '4,7,11': 'maj7', '4,7,10': '7', '3,7,10': '7', '3,6,10': 'ø7', '3,6,9': '°7', '3,7,11': '(maj7)', '4,8,11': 'maj7♯5' }[key] || '';
    return r;
  };
  G.diatonic = (el) => {
    const keys = (el.dataset.scales || 'major,minor,harmonic').split(',');
    let key = keys[0], rootPc = el.dataset.root ? parsePc(el.dataset.root) : 0, sev = false, how = 'block';
    el.innerHTML = `<div class="widget-head"><div class="row"><span class="widget-title">Tónica</span><span class="root-host"></span></div></div>
      <div class="row mt-1">${keys.length > 1 ? seg('scale', keys.map((k) => [k, SCALES[k].name]), key) : ''}${seg('sev', [['0', 'Tríadas'], ['1', 'Con séptima']], '0')}${seg('how', [['block', 'Juntas'], ['arp', 'Arpegio']], how)}
      <button class="btn btn-sm" type="button" data-a="scale">▶ Escala</button></div>
      <div class="chord-grid mt-2"></div>
      <p class="small muted mt-1 dia-note"></p>`;
    const chords = () => {
      const notes = G.spellScale(key, rootPc);
      const n = notes.length;
      return notes.map((root, k) => {
        const idx = sev ? [0, 2, 4, 6] : [0, 2, 4];
        const tones = idx.map((d) => notes[(k + d) % n]);
        const semis = idx.map((d) => SCALES[key].seq[(k + d) % n][0] + (k + d >= n ? 12 : 0) - SCALES[key].seq[k][0]);
        const iv = semis.slice(1);
        const q = QUAL[iv.join(',')] || ['?', ''];
        let base = 48 + root.pc; if (base > 55) base -= 12;
        return { k, root, tones, iv, sym: nm(root) + q[0], qname: q[1], roman: romanOf(k, iv), midis: semis.map((s) => base + s) };
      });
    };
    const draw = () => {
      $('.root-host', el).innerHTML = rootSeg(rootPc);
      const cs = chords();
      $('.chord-grid', el).innerHTML = cs.map((c) => `<button class="chord-card" type="button" data-k="${c.k}">
        <span class="roman">${c.roman}</span><b>${c.sym}</b><span class="tones">${c.tones.map(nm).join(' · ')}</span><small>${c.qname}</small></button>`).join('');
      const sc = SCALES[key];
      $('.dia-note', el).innerHTML = `Cada acorde se arma tomando una nota de la escala y sumándole las notas de a una por medio (1, 3, 5${sev ? ', 7' : ''}). ` +
        `Mayúscula = acorde con 3ª mayor; minúscula = con 3ª menor. ${sc.name} de ${nm(G.spellScale(key, rootPc)[0])}.`;
    };
    el.addEventListener('click', (e) => {
      const card = e.target.closest('.chord-card');
      if (card) {
        const c = chords()[+card.dataset.k];
        if (how === 'block') G.strum(c.midis, { spread: 0.03 }); else G.seq([...c.midis, c.midis[0] + 12], 0.3);
        $$('.chord-card', el).forEach((x) => x.classList.toggle('on', x === card));
        return;
      }
      if (e.target.closest('[data-a="scale"]')) {
        let base = 48 + rootPc; if (base > 55) base -= 12;
        G.seq([...SCALES[key].seq.map((x) => base + x[0]), base + 12], 0.38); return;
      }
      const b = e.target.closest('[data-seg] button'); if (!b) return;
      const name = b.parentElement.dataset.seg, v = b.dataset.v;
      if (name === 'root') rootPc = +v;
      if (name === 'scale') { key = v; setSeg(el, 'scale', v); }
      if (name === 'sev') { sev = v === '1'; setSeg(el, 'sev', v); }
      if (name === 'how') { how = v; setSeg(el, 'how', v); }
      draw();
    });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* Tríadas en grupos de 3 cuerdas   data-triads */
  const TQ = { maj: [4, 7, 'Mayor', ''], min: [3, 7, 'Menor', 'm'], dim: [3, 6, 'Disminuida', '°'], aug: [4, 8, 'Aumentada', '+'] };
  const INV = { 0: ['Fundamental', ['R', '3', '5']], 1: ['1ª inversión', ['3', '5', 'R']], 2: ['2ª inversión', ['5', 'R', '3']] };
  G.triadPositions = (rootPc, q, group, inv, maxF = 15) => {
    const [t3, t5] = TQ[q];
    const role = { R: 0, 3: t3, 5: t5 };
    const order = INV[inv][1];
    const out = [];
    const [s0, s1, s2] = group;
    for (let f0 = 0; f0 <= maxF; f0++) for (let f1 = 0; f1 <= maxF; f1++) for (let f2 = 0; f2 <= maxF; f2++) {
      const fs = [f0, f1, f2], ss = [s0, s1, s2];
      const ps = fs.map((f, i) => STR[ss[i]] + f);
      if (!order.every((r, i) => mod(ps[i] - rootPc) === role[r])) continue;
      if (!(ps[0] < ps[1] && ps[1] < ps[2]) || ps[2] - ps[0] >= 12) continue;
      const fr = fs.filter((f) => f > 0);
      if (fr.length && Math.max(...fr) - Math.min(...fr) > 4) continue;
      out.push(ss.map((s, i) => ({ s, f: fs[i], m: ps[i], r: order[i] })));
    }
    return out.sort((a, b) => Math.min(...a.map((x) => x.f)) - Math.min(...b.map((x) => x.f)));
  };
  G.triads = (el) => {
    let rootPc = el.dataset.root ? parsePc(el.dataset.root) : 0, q = 'maj', g = '3,2,1', inv = 0, pi = 0, lab = 'deg', how = 'strum', maxF = 15;
    el.innerHTML = `<div class="widget-head"><div class="row"><span class="widget-title">Tónica</span><span class="root-host"></span></div></div>
      <div class="row mt-1"><span class="widget-title">Tipo</span>${seg('q', Object.entries(TQ).map(([k, v]) => [k, v[2]]), q)}</div>
      <div class="row mt-1"><span class="widget-title">Cuerdas</span>${seg('g', [['6,5,4', '6-5-4'], ['5,4,3', '5-4-3'], ['4,3,2', '4-3-2'], ['3,2,1', '3-2-1']], g)}
        <span class="widget-title">Inversión</span>${seg('inv', Object.entries(INV).map(([k, v]) => [k, v[0]]), inv)}</div>
      <div class="row mt-1" style="justify-content:space-between"><div class="row">${seg('lab', [['deg', 'Función'], ['name', 'Notas']], lab)}${seg('how', [['strum', 'Juntas'], ['arp', 'Arpegio']], how)}${fretSeg(15)}</div>
        <div class="row"><span class="pos-count small mono"></span><button class="btn btn-sm btn-ghost" data-a="prev" type="button">←</button><button class="btn btn-sm btn-ghost" data-a="next" type="button">→</button><button class="btn btn-sm" data-a="play" type="button">▶ Escuchar</button></div></div>
      <div class="triad-info mt-1"></div>
      <div class="fb-host mt-1" data-frets="15" data-readout="off"></div>
      <div class="legend small"><span><i class="dot root"></i>Fundamental (R)</span><span><i class="dot third"></i>3ª</span><span><i class="dot fifth"></i>5ª</span><span><i class="dot dim"></i>Otras notas del acorde</span></div>`;
    const fbo = G.fretboard($('.fb-host', el), { readout: false });
    const cur = () => G.triadPositions(rootPc, q, g.split(',').map(Number), inv, maxF);
    const names = () => {
      const r = keyOf((G.acc() === 'flat' ? FLAT : SHARP)[rootPc]);
      return { R: r, 3: spellStep(r, TQ[q][0], 2), 5: spellStep(r, TQ[q][1], 4) };
    };
    const draw = () => {
      $('.root-host', el).innerHTML = rootSeg(rootPc);
      const list = cur(); if (pi >= list.length) pi = 0;
      const p = list[pi], N = names();
      const fn = { R: 'R', 3: TQ[q][0] === 3 ? '♭3' : '3', 5: TQ[q][1] === 6 ? '♭5' : TQ[q][1] === 8 ? '♯5' : '5' };
      fbo.extra = p ? p.map((x) => ({ s: x.s, f: x.f, cls: x.r === 'R' ? 'root' : x.r === '3' ? 'third' : 'fifth', label: lab === 'deg' ? fn[x.r] : nm(N[x.r]) })) : [];
      // el resto de las notas del acorde en todo el mástil, atenuadas
      const rel = { 0: 'R', [TQ[q][0]]: '3', [TQ[q][1]]: '5' };
      fbo.frets = maxF;
      for (let st = 1; st <= 6; st++) for (let f = 0; f <= maxF; f++) {
        const r = rel[mod(STR[st] + f - rootPc)];
        if (r && !(p && p.some((x) => x.s === st && x.f === f))) fbo.extra.push({ s: st, f, cls: 'dim', label: lab === 'deg' ? fn[r] : nm(N[r]) });
      }
      fbo.redraw();
      $('.pos-count', el).textContent = list.length ? `${pi + 1} de ${list.length}` : '';
      $('.triad-info', el).innerHTML = `<b>${nm(N.R)}${TQ[q][3]}</b> · ${TQ[q][2].toLowerCase()} · ${INV[inv][0].toLowerCase()}: de grave a agudo ${INV[inv][1].map((r) => `${nm(N[r])} (${r})`).join(' – ')}` +
        (p ? ` · ${p.map((x) => `${x.s}ª ${x.f === 0 ? 'al aire' : 'traste ' + x.f}`).join(', ')}` : ' · no hay posición dentro de los ' + maxF + ' trastes');
    };
    const play = () => { const p = cur()[pi]; if (!p) return; const m = p.map((x) => x.m); if (how === 'strum') G.strum(m, { spread: 0.04 }); else G.seq(m, 0.35); };
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-a="play"]')) return play();
      if (e.target.closest('[data-a="prev"]')) { const n = cur().length; pi = n ? mod(pi - 1, n) : 0; draw(); return play(); }
      if (e.target.closest('[data-a="next"]')) { const n = cur().length; pi = n ? mod(pi + 1, n) : 0; draw(); return play(); }
      const b = e.target.closest('[data-seg] button'); if (!b) return;
      const name = b.parentElement.dataset.seg, v = b.dataset.v;
      if (name === 'root') { rootPc = +v; pi = 0; }
      if (name === 'q') { q = v; pi = 0; }
      if (name === 'g') { g = v; pi = 0; }
      if (name === 'inv') { inv = +v; pi = 0; }
      if (name === 'lab') lab = v;
      if (name === 'how') how = v;
      if (name === 'fr') { maxF = +v; setSeg(el, 'fr', v); }
      ['q', 'g', 'inv', 'lab', 'how'].forEach((n) => setSeg(el, n, { q, g, inv, lab, how }[n]));
      draw();
      if (['root', 'q', 'g', 'inv'].includes(name)) play();
    });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* ------------------------------------------------------------------
     DIAGRAMA DE ACORDE en cualquier traste
     data-shape="x,7,6,7,8,x" data-name="E7♯9" data-sub="..." data-fingers="x,2,1,3,4,x" data-labels="..."
     ------------------------------------------------------------------ */
  /** Cejilla: mismo dedo en el mismo traste en 2 o más cuerdas → {fret, a, b} (índices 0 = 6ª … 5 = 1ª) */
  const findBarre = (frets, fingers) => {
    if (!fingers) return null;
    for (const fg of new Set(fingers)) {
      if (!fg || fg === 'P') continue;
      const idx = fingers.map((x, i) => (x === fg && frets[i] > 0 ? i : -1)).filter((i) => i >= 0);
      if (idx.length >= 2 && idx.every((i) => frets[i] === frets[idx[0]])) return { fret: frets[idx[0]], a: idx[0], b: idx[idx.length - 1], label: fg };
    }
    return null;
  };
  const shapeSvg = (frets, fingers, title, barre = null) => {
    const xs = [22, 44, 66, 88, 110, 132], y0 = 40, fh = 32;
    const fr = frets.filter((f) => f > 0);
    const max = fr.length ? Math.max(...fr) : 0, min = fr.length ? Math.min(...fr) : 0;
    const base = max <= 4 ? 1 : min;
    const rows = Math.max(4, max - base + 1);
    let s = `<svg viewBox="${base === 1 ? -4 : -8} 0 162 ${y0 + rows * fh + 30}" role="img" aria-label="${title}">`;
    frets.forEach((f, i) => {
      if (f === 0) s += `<circle cx="${xs[i]}" cy="26" r="5.5" fill="none" stroke="#3A2E22" stroke-width="1.8"/>`;
      if (f < 0) s += `<text x="${xs[i]}" y="31" text-anchor="middle" font-size="15" font-weight="700" fill="#A3401D">×</text>`;
    });
    if (base === 1) s += `<rect x="20" y="${y0 - 5}" width="114" height="6" rx="1" fill="#1A1410"/>`;
    else s += `<line x1="22" y1="${y0}" x2="132" y2="${y0}" stroke="#6B5A47" stroke-width="1.3"/><text class="fret-num" x="6" y="${y0 + fh / 2 + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" fill="#6B5A47">${base}</text>`;
    for (let k = 1; k <= rows; k++) s += `<line x1="22" y1="${y0 + k * fh}" x2="132" y2="${y0 + k * fh}" stroke="#6B5A47" stroke-width="1.3"/>`;
    xs.forEach((x, i) => (s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + rows * fh}" stroke="#3A2E22" stroke-width="${2.2 - i * 0.25}"/>`));
    if (barre) {
      // cejilla: línea fina que une las cuerdas que pisa el mismo dedo, con un punto chico (sin número) en cada cuerda que suena en ese traste
      const y = y0 + (barre.fret - base + 0.5) * fh;
      s += `<line class="barre" x1="${xs[barre.a]}" y1="${y}" x2="${xs[barre.b]}" y2="${y}" stroke="#C4502A" stroke-width="2.6" stroke-linecap="round"/>`;
      for (let i = barre.a; i <= barre.b; i++) if (frets[i] === barre.fret) s += `<circle cx="${xs[i]}" cy="${y}" r="5" fill="#C4502A"/>`;
    }
    frets.forEach((f, i) => {
      if (f > 0) {
        if (barre && f === barre.fret && i >= barre.a && i <= barre.b) return;
        const y = y0 + (f - base + 0.5) * fh;
        const t = fingers ? fingers[i] : '';
        s += `<circle cx="${xs[i]}" cy="${y}" r="10.5" fill="${t === 'P' ? '#3D4A2A' : '#C4502A'}"/><text x="${xs[i]}" y="${y + 4.5}" text-anchor="middle" font-family="Geist, sans-serif" font-size="${t.length > 2 ? 9 : 11.5}" font-weight="700" fill="#fff">${t}</text>`;
      }
    });
    ['6ª', '5ª', '4ª', '3ª', '2ª', '1ª'].forEach((t, i) => (s += `<text x="${xs[i]}" y="${y0 + rows * fh + 20}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#6B5A47">${t}</text>`));
    return s + '</svg>';
  };
  const shapeMidis = (frets) => frets.map((f, i) => (f < 0 ? null : STR[6 - i] + f)).filter((x) => x !== null);
  G.shape = (el) => {
    const frets = el.dataset.shape.split(',').map((x) => (x === 'x' ? -1 : +x));
    const fingers = el.dataset.fingers ? el.dataset.fingers.split(',').map((x) => (x === 'x' ? '' : x)) : null;
    const labels = el.dataset.labels ? el.dataset.labels.split(',').map((x) => (x === 'x' ? '' : x)) : null;
    let showLab = false;
    const render = () => {
      el.classList.add('chord-box');
      const barre = findBarre(frets, fingers);
      el.innerHTML = `<div class="chord-name">${el.dataset.name || ''}<small>${el.dataset.sub || ''}</small></div>${shapeSvg(frets, showLab && labels ? labels : fingers, el.dataset.name || 'Acorde', barre)}
        <div class="row" style="justify-content:center"><button class="btn btn-sm btn-ghost" type="button" data-a="play">▶ Escuchar</button>${labels ? `<button class="btn btn-sm btn-ghost" type="button" data-a="lab">${showLab ? 'Ver dedos' : 'Ver función'}</button>` : ''}</div>`;
    };
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-a="lab"]')) { showLab = !showLab; render(); return; }
      if (e.target.closest('[data-a="play"]') || e.target.closest('svg')) G.strum(shapeMidis(frets), { spread: 0.035 });
    });
    render();
  };

  /* ------------------------------------------------------------------
     SISTEMA CAGED   data-caged
     ------------------------------------------------------------------ */
  G.caged = (el) => {
    let rootPc = el.dataset.root ? parsePc(el.dataset.root) : 0, q = 'maj', only = 'all', lab = 'deg', penta = false, maxF = 15;
    el.innerHTML = `<div class="widget-head"><div class="row"><span class="widget-title">Tónica</span><span class="root-host"></span></div></div>
      <div class="row mt-1">${seg('q', [['maj', 'Mayor'], ['min', 'Menor']], q)}${seg('lab', [['deg', 'Función'], ['name', 'Notas']], lab)}
        <label class="small row" style="gap:6px"><input type="checkbox" class="penta"> Mostrar la pentatónica</label></div>
      <div class="row mt-1"><span class="widget-title">Forma</span>${seg('only', [['all', 'Las cinco'], ['C', 'C'], ['A', 'A'], ['G', 'G'], ['E', 'E'], ['D', 'D']], only)}${fretSeg(15)}</div>
      <div class="fb-host mt-1" data-frets="15"></div>
      <div class="legend small"><span><i class="dot root"></i>Fundamental</span><span><i class="dot third"></i>3ª</span><span><i class="dot fifth"></i>5ª</span><span class="penta-leg" hidden><i class="dot n"></i>Resto de la pentatónica</span><span><i class="dot dim"></i>Otras formas</span></div>
      <p class="caged-note small muted mt-1"></p>
      <div class="shape-grid mt-2"></div>`;
    const fbo = G.fretboard($('.fb-host', el));
    const draw = () => {
      $('.root-host', el).innerHTML = rootSeg(rootPc);
      const t3 = q === 'maj' ? 4 : 3;
      const r = keyOf((G.acc() === 'flat' ? FLAT : SHARP)[rootPc]);
      const N = { 0: r, [t3]: spellStep(r, t3, 2), 7: spellStep(r, 7, 4) };
      const roleCls = { 0: 'root', [t3]: 'third', 7: 'fifth' };
      const roleLab = { 0: 'R', [t3]: q === 'min' ? '♭3' : '3', 7: '5' };
      const marks = new Map();
      const order = ['C', 'A', 'G', 'E', 'D'];
      const inShape = new Set();
      fbo.frets = maxF;
      order.forEach((L) => cagedAt(q, L, rootPc, maxF).forEach((c) => c.notes.forEach((n) => {
        const k = n.s + ':' + n.f, rel = mod(STR[n.s] + n.f - rootPc);
        const active = only === 'all' || only === L;
        if (active) inShape.add(k);
        const prev = marks.get(k);
        const label = lab === 'deg' ? roleLab[rel] : nm(N[rel]);
        if (!prev || active) marks.set(k, { s: n.s, f: n.f, cls: active ? roleCls[rel] : 'dim', label });
      })));
      fbo.box = null;
      if (only !== 'all') {
        const c = cagedAt(q, only, rootPc)[0];
        if (c) { const fs = c.notes.map((n) => n.f); fbo.box = { lo: Math.min(...fs), hi: Math.max(...fs) }; }
      }
      if (penta) {
        const key = q === 'maj' ? 'pentaMaj' : 'pentaMin';
        const notes = G.spellScale(key, rootPc);
        G.scalePositions(key, rootPc).forEach((p) => {
          const act = only === 'all' || p.caged === only;
          [p.notes, p.notes.map((n) => ({ ...n, f: n.f + 12, m: n.m + 12 })), p.notes.map((n) => ({ ...n, f: n.f - 12, m: n.m - 12 }))].forEach((list) => list.forEach((n) => {
            if (n.f < 0 || n.f > maxF) return;
            const k = n.s + ':' + n.f;
            if (inShape.has(k) || (marks.has(k) && marks.get(k).cls !== 'dim')) return;
            const sp = notes.find((x) => x.pc === mod(n.m)), rel = mod(n.m - rootPc);
            if (act && roleCls[rel]) marks.set(k, { s: n.s, f: n.f, cls: roleCls[rel], label: lab === 'deg' ? roleLab[rel] : nm(N[rel]) });
            else if (!marks.has(k)) marks.set(k, { s: n.s, f: n.f, cls: act ? 'n' : 'dim', label: lab === 'deg' ? sp.deg : nm(sp) });
          }));
        });
      }
      $('.penta-leg', el).hidden = !penta;
      fbo.extra = [...marks.values()];
      fbo.redraw();
      $('.caged-note', el).innerHTML = only === 'all'
        ? `Las cinco formas del acorde de <b>${nm(r)}${q === 'min' ? 'm' : ''}</b> a lo largo del mástil, en el orden C → A → G → E → D. Cada forma comparte notas con la siguiente.`
        : `Forma <b>${only}</b>: es el acorde abierto de ${only}${q === 'min' ? 'm' : ''} trasladado para que su fundamental sea ${nm(r)}.` + (penta ? ' Las notas claras completan la caja de la pentatónica que rodea a esta forma.' : '');
      // diagramas de las cinco formas en esta tónica
      $('.shape-grid', el).innerHTML = order.map((L) => {
        const sh = CAGED[q][L];
        let off = mod(rootPc - sh.pc);
        const frets = sh.f.map((f) => (f < 0 ? -1 : f + off));
        const fingersLab = sh.f.map((f, i) => { if (f < 0) return ''; const rel = mod(STR[6 - i] + f + off - rootPc); return lab === 'deg' ? roleLab[rel] : nm(N[rel]); });
        // al trasladar la forma, las cuerdas que eran al aire pasan a la cejilla
        const open = sh.f.map((f, i) => (f === 0 ? i : -1)).filter((i) => i >= 0);
        const barre = off > 0 && open.length >= 2 ? { fret: off, a: open[0], b: open[open.length - 1] } : null;
        return `<div class="chord-box mini ${only === L ? 'on' : ''}" data-shape-letter="${L}"><div class="chord-name">Forma ${L}<small>${nm(r)}${q === 'min' ? 'm' : ''}</small></div>${shapeSvg(frets, fingersLab, 'Forma ' + L, barre)}</div>`;
      }).join('');
    };
    el.addEventListener('click', (e) => {
      const box = e.target.closest('[data-shape-letter]');
      if (box) {
        const L = box.dataset.shapeLetter, sh = CAGED[q][L], off = mod(rootPc - sh.pc);
        G.strum(shapeMidis(sh.f.map((f) => (f < 0 ? -1 : f + off))), { spread: 0.035 });
        only = L; setSeg(el, 'only', L); draw(); return;
      }
      const b = e.target.closest('[data-seg] button'); if (!b) return;
      const name = b.parentElement.dataset.seg, v = b.dataset.v;
      if (name === 'root') rootPc = +v;
      if (name === 'q') q = v;
      if (name === 'only') only = v;
      if (name === 'lab') lab = v;
      if (name === 'fr') { maxF = +v; setSeg(el, 'fr', v); }
      ['q', 'only', 'lab'].forEach((n) => setSeg(el, n, { q, only, lab }[n]));
      draw();
    });
    $('.penta', el).addEventListener('change', (e) => { penta = e.target.checked; draw(); });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* ------------------------------------------------------------------
     BUSCADOR DE NOTAS   data-note-finder
     ------------------------------------------------------------------ */
  G.noteFinder = (el) => {
    let pc = null, maxF = 12;
    el.innerHTML = `<div class="widget-head"><div class="row"><span class="widget-title">Nota</span><span class="root-host"></span></div>
      <div class="widget-controls">${fretSeg(12, 12)}<span class="nf-count small mono"></span><button class="btn btn-sm btn-ghost" data-a="clear" type="button">Ver todas</button></div></div>
      <div class="fb-host mt-1" data-frets="12" data-show="all"></div>`;
    const fbo = G.fretboard($('.fb-host', el));
    const draw = () => {
      $('.root-host', el).innerHTML = rootSeg(pc === null ? -1 : pc);
      fbo.notes = pc === null ? null : [pc]; fbo.root = pc; fbo.frets = maxF;
      fbo.redraw();
      let n = 0; if (pc !== null) for (let s = 1; s <= 6; s++) for (let f = 0; f <= maxF; f++) if (mod(STR[s] + f) === pc) n++;
      $('.nf-count', el).textContent = pc === null ? 'Todas las notas, trastes 0 a ' + maxF : `${G.pcName(pc)}: ${n} lugares entre el aire y el traste ${maxF}`;
    };
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-a="clear"]')) { pc = null; return draw(); }
      const fb = e.target.closest('[data-seg="fr"] button');
      if (fb) { maxF = +fb.dataset.v; setSeg(el, 'fr', fb.dataset.v); return draw(); }
      const b = e.target.closest('[data-seg="root"] button'); if (!b) return;
      pc = +b.dataset.v; G.play(48 + pc > 54 ? 36 + pc : 48 + pc); draw();
    });
    document.addEventListener('g:names', draw);
    draw();
  };

  /* ------------------------------------------------------------------ */
  function init() {
    $$('[data-scale-explorer]').forEach((el) => G.scaleExplorer(el));
    $$('[data-interval-calc]').forEach((el) => G.intervalCalc(el));
    $$('[data-interval-table]').forEach((el) => G.intervalTable(el));
    $$('[data-diatonic]').forEach((el) => G.diatonic(el));
    $$('[data-triads]').forEach((el) => G.triads(el));
    $$('[data-shape]').forEach((el) => G.shape(el));
    $$('[data-caged]').forEach((el) => G.caged(el));
    $$('[data-note-finder]').forEach((el) => G.noteFinder(el));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
