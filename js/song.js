/* ==========================================================================
   Tablatura sincronizada con un video de YouTube      data-song
   Los datos van en <script type="application/json"> dentro del elemento:
   { "video": "ID", "title": "...", "parts": [ { "title", "text", "end": seg,
       "bars": [ { "n": 1, "t": seg, "beats": 4, "from": 0, "chord": "0:E7♯9 2:G", "ev": "0 6:6; 1 4:8" } ] } ] }
   t = segundo del video en que empieza el compás. from = pulso en que arranca (anacrusas).
   ev = "pulso cuerda:traste…" separados por ;   ~2 = la nota sigue sonando 2 pulsos.
   Traste: /9 (llega con slide) · (5) nota suave · x apagada. Después del traste:
   h ligado ascendente · p ligado descendente · s slide a la nota siguiente · b bend de un tono
   q bend de ¼ de tono · r bend y vuelta · v vibrato · o sale con slide · g adorno rápido
   Parte con "grid": true = cifrado: compases con "chord" y sin "ev". Un "0:— " es silencio. "gridText" = texto del grupo.
   "spb" en un compás = segundos por pulso, si no es parejo (por ejemplo, un final que frena).
   Con ?ajuste en la dirección aparece un control para corregir la sincronía ("offset").
   ========================================================================== */
(function () {
  'use strict';
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const $ = (s, r = document) => r.querySelector(s);
  const BEAT = 60, GAP = 16, TOP = 42, PADL = 20, PADR = 8;
  const yOf = (str) => TOP + (str - 1) * GAP; // 1ª cuerda arriba

  const parseBar = (bar) => bar.ev.split(';').map((x) => x.trim()).filter(Boolean).map((x) => {
    const tk = x.split(/\s+/);
    const e = { beat: +tk.shift(), notes: [], hold: 0 };
    tk.forEach((k) => {
      if (k[0] === '~') { e.hold = +k.slice(1); return; }
      const m = /^([1-6]):(\/)?(\()?(\d+|x)(\))?([a-z]*)$/.exec(k);
      if (!m) throw new Error('Nota mal escrita en la tablatura: ' + k);
      e.notes.push({ str: +m[1], into: !!m[2], soft: !!m[3], fret: m[4], fl: m[6] });
    });
    return e;
  });

  const drawBar = (bar, first) => {
    const from = bar.from || 0, beats = bar.beats || 4;
    const H = yOf(6) + 40, ev = parseBar(bar);
    // Espacio proporcional al tiempo, con un mínimo para que los adornos rápidos no se encimen
    const half = (e, side) => Math.max(...e.notes.map((n) => (n.fret.length + (n.soft ? 2 : 0)) * 4.1 + (side ? (n.fl.includes('o') ? 9 : 0) : (n.into ? 9 : 0))));
    const pts = [{ b: from, x: PADL }];
    ev.forEach((e, i) => {
      const a = pts[pts.length - 1];
      if (e.beat === a.b) return;
      const need = i ? half(ev[i - 1], 1) + half(e, 0) + 4 : 0;
      pts.push({ b: e.beat, x: a.x + Math.max((e.beat - a.b) * BEAT, need) });
    });
    const z = pts[pts.length - 1];
    pts.push({ b: beats, x: z.x + Math.max((beats - z.b) * BEAT, half(ev[ev.length - 1], 1) + 2) });
    const x = (b) => {
      const k = Math.min(pts.length - 1, Math.max(1, pts.findIndex((q) => q.b >= b)));
      const a = pts[k - 1], c = pts[k];
      return a.x + (b - a.b) / (c.b - a.b) * (c.x - a.x);
    };
    const W = Math.ceil(pts[pts.length - 1].x + PADR);
    const mono = 'font-family="JetBrains Mono, monospace"';
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Compás ${bar.n || 'de entrada'}">`;
    s += `<rect class="st-cur" x="-11" y="${yOf(1) - 12}" width="22" height="${GAP * 5 + 24}" rx="9" fill="#E07B3A" opacity="0"/>`;
    for (let i = 1; i <= 6; i++) s += `<line x1="0" y1="${yOf(i)}" x2="${W}" y2="${yOf(i)}" stroke="#3A2E22" stroke-opacity=".38"/>`;
    s += `<line x1=".8" y1="${yOf(1)}" x2=".8" y2="${yOf(6)}" stroke="#1A1410" stroke-width="${first ? 2.4 : 1.2}"/><line x1="${W - 0.6}" y1="${yOf(1)}" x2="${W - 0.6}" y2="${yOf(6)}" stroke="#1A1410" stroke-width="1.2"/>`;
    if (bar.n) s += `<text x="3" y="12" ${mono} font-size="10" fill="#6B5A47">${bar.n}</text>`;
    (bar.chord || '').split(/\s+/).filter(Boolean).forEach((c) => {
      const k = c.indexOf(':');
      s += `<text x="${x(+c.slice(0, k)) - 6}" y="14" font-family="Fraunces, serif" font-size="15" fill="#A3401D">${c.slice(k + 1)}</text>`;
    });
    // cuenta debajo de la tablatura
    for (let b = from; b < beats; b += 0.5) {
      const on = Number.isInteger(b);
      s += `<text x="${x(b)}" y="${H - 8}" text-anchor="middle" ${mono} font-size="${on ? 11 : 10}" fill="${on ? '#3A2E22' : '#6B5A47'}">${on ? b + 1 : 'y'}</text>`;
    }
    const lab = (cx, t) => `<text x="${cx}" y="${yOf(1) - 14}" text-anchor="middle" ${mono} font-size="9.5" fill="#A3401D">${t}</text>`;
    let notes = '';
    ev.forEach((e, i) => {
      const cx = x(e.beat);
      if (e.hold) e.notes.forEach((n) => { s += `<line x1="${cx + 9}" y1="${yOf(n.str)}" x2="${Math.min(x(e.beat + e.hold) - 8, W - 4)}" y2="${yOf(n.str)}" stroke="#C4502A" stroke-width="2.4" stroke-opacity=".45"/>`; });
      e.notes.forEach((n) => {
        const cy = yOf(n.str), fs = n.fl.includes('g') ? 9.5 : 13;
        const t = n.fret === 'x' ? '×' : n.soft ? `(${n.fret})` : n.fret;
        const w = t.length * fs * 0.62 + 3;
        notes += `<text x="${cx}" y="${cy + fs * 0.35}" text-anchor="middle" ${mono} font-size="${fs}" font-weight="700" fill="${n.soft || n.fret === 'x' ? '#6B5A47' : '#1A1410'}" stroke="#FAF4E6" stroke-width="4" paint-order="stroke">${t}</text>`;
        if (n.into) notes += `<line x1="${cx - w / 2 - 8}" y1="${cy + 4}" x2="${cx - w / 2 - 1}" y2="${cy - 4}" stroke="#A3401D" stroke-width="1.6"/>`;
        if (n.fl.includes('o')) {
          const ox = e.hold ? Math.min(x(e.beat + e.hold) - 7, W - 10) : cx + w / 2 + 1; // al final de la nota
          notes += `<line x1="${ox}" y1="${cy - 1}" x2="${ox + 7}" y2="${cy + 7}" stroke="#A3401D" stroke-width="1.6"/>`;
        }
        const nx = ev.slice(i + 1).find((q) => q.notes.some((m) => m.str === n.str));
        if (nx && /[hps]/.test(n.fl)) {
          const x2 = x(nx.beat), a = cx + 2, b = x2 - 2;
          notes += n.fl.includes('s')
            ? `<line x1="${a}" y1="${cy - 8}" x2="${b}" y2="${cy - 13}" stroke="#A3401D" stroke-width="1.6"/>`
            : `<path d="M${a} ${cy - 8} Q${(a + b) / 2} ${cy - 16} ${b} ${cy - 8}" fill="none" stroke="#A3401D" stroke-width="1.4"/>`;
        }
        if (n.fl.includes('b')) notes += lab(cx, '↑1');
        if (n.fl.includes('q')) notes += lab(cx, '↑¼');
        if (n.fl.includes('r')) notes += lab(cx, '1↓');
        if (n.fl.includes('v')) notes += `<text x="${cx + 11}" y="${yOf(1) - 13}" ${mono} font-size="12" fill="#A3401D">~~</text>`;
      });
    });
    return { svg: s + notes + '</svg>', ev, x };
  };

  // Cifrado: un casillero por compás, cada acorde ocupa el ancho de lo que dura
  const parseChords = (bar) => bar.chord.split(/\s+/).filter(Boolean).map((c) => {
    const k = c.indexOf(':');
    return { beat: +c.slice(0, k), name: c.slice(k + 1) };
  });
  const drawCell = (bar) => {
    const ev = parseChords(bar), beats = bar.beats || 4;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'song-cell';
    b.setAttribute('aria-label', `Compás ${bar.n || 'de entrada'}: ${ev.map((e) => e.name).join(', ')}`);
    b.innerHTML = `<small>${bar.n || 'entrada'}</small><span class="song-chords">${ev.map((e, i) => `<b style="flex-grow:${(ev[i + 1] ? ev[i + 1].beat : beats) - e.beat}">${e.name}</b>`).join('')}</span>`;
    ev.forEach((e, i) => (e.el = $$('b', b)[i]));
    return { el: b, ev };
  };

  let api = null;
  const ytApi = () => api || (api = new Promise((ok, bad) => {
    if (window.YT && window.YT.Player) { ok(window.YT); return; }
    const old = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (old) old(); ok(window.YT); };
    const sc = document.createElement('script');
    sc.src = 'https://www.youtube.com/iframe_api';
    sc.onerror = bad;
    document.head.append(sc);
  }));

  const song = (el) => {
    const d = JSON.parse($('script[type="application/json"]', el).textContent);
    const url = 'https://www.youtube.com/watch?v=' + d.video;
    let offset = +d.offset || 0, active = null, loop = false, rate = 1, player = null, ready = false;
    let lastT = -1, lastAt = 0, on = null, onChord = null;
    el.classList.add('song');
    el.innerHTML = `<div class="song-side"><div class="song-video"><div class="song-yt"></div></div>
      <div class="row song-ctl"><div class="seg song-rate" role="group" aria-label="Velocidad">${[0.5, 0.75, 1].map((r) => `<button type="button" data-r="${r}" aria-pressed="${r === 1}">${r * 100}%</button>`).join('')}</div>
      <button type="button" class="btn btn-sm btn-ghost song-loop" aria-pressed="false">Repetir</button></div>
      <p class="small muted song-msg" aria-live="polite">Al tocar una parte, se marca en la tablatura lo que está sonando. Un clic en la tablatura o en un compás lleva el video a ese momento.</p></div>
      <div class="song-parts">${d.parts.map((p, i) => `${p.grid && !(d.parts[i - 1] || {}).grid ? `<div class="song-group" id="cifrado"><h3>Acordes del tema completo</h3><p class="small mt-1">${d.gridText || ''}</p></div>` : ''}<section class="panel song-part"><div class="song-head"><${p.grid ? 'h4' : 'h3'}>${p.title}</${p.grid ? 'h4' : 'h3'}><button type="button" class="btn btn-sm song-play" data-i="${i}" disabled>▶ Tocar</button></div>${p.text ? `<p class="small mt-1">${p.text}</p>` : ''}<div class="${p.grid ? 'song-bars song-grid' : 'song-bars'}"></div></section>`).join('')}</div>`;
    const msg = $('.song-msg', el);

    const start = (i, t) => {
      active = i;
      lastT = -1;
      player.seekTo(Math.max(0, t + offset), true);
      player.playVideo();
    };
    d.parts.forEach((p, i) => {
      const box = $$('.song-bars', el)[i];
      p.start = p.bars[0].t;
      p.bars.forEach((b, j) => {
        const r = p.grid ? drawCell(b) : drawBar(b, j === 0), div = r.el || document.createElement('div');
        if (!p.grid) {
          div.className = 'song-bar';
          div.innerHTML = r.svg;
        }
        box.append(div);
        b.from = b.from || 0;
        b.end = j + 1 < p.bars.length ? p.bars[j + 1].t : p.end;
        b.spb = b.spb || (b.end - b.t) / ((b.beats || 4) - b.from); // segundos por pulso en este compás
        b.list = r.ev;
        b.x = r.x;
        b.cur = $('.st-cur', div);
        div.addEventListener('click', (e) => {
          if (!ready) return;
          if (p.grid) { start(i, b.t); return; }
          const sv = $('svg', div), q = sv.getBoundingClientRect();
          const px = (e.clientX - q.left) * sv.viewBox.baseVal.width / q.width;
          const near = r.ev.reduce((a, c) => (Math.abs(r.x(c.beat) - px) < Math.abs(r.x(a.beat) - px) ? c : a));
          start(i, b.t + (near.beat - b.from) * b.spb);
        });
      });
    });

    const paint = () => $$('.song-play', el).forEach((b, i) => {
      const playing = active === i && player.getPlayerState() === 1;
      b.textContent = playing ? '❚❚ Pausar' : '▶ Tocar';
      b.classList.toggle('is-playing', playing);
    });
    const clear = () => { if (on) { on.setAttribute('opacity', 0); on = null; } };
    const mark = (c) => { // acorde que está sonando
      if (c === onChord) return;
      if (onChord) onChord.classList.remove('is-on');
      onChord = c;
      if (c) c.classList.add('is-on');
    };
    // YouTube informa la posición cada tanto: entre avisos se completa con el reloj
    const now = () => {
      const v = player.getCurrentTime(), n = performance.now();
      if (v !== lastT) { lastT = v; lastAt = n; return v; }
      return v + Math.min(0.5, (n - lastAt) / 1000 * rate);
    };
    const tick = () => {
      requestAnimationFrame(tick);
      if (player.getPlayerState() !== 1) return;
      const t = now() - offset;
      if (active !== null) {
        const p = d.parts[active];
        if (t >= p.end && t < p.end + 1.5) {
          if (loop) start(active, p.start);
          else { player.pauseVideo(); active = null; clear(); mark(null); }
          return;
        }
        if (t < p.start - 2 || t > p.end + 1.5) { active = null; paint(); } // se movió a mano dentro del video
      }
      let hit = null, cell = null;
      d.parts.forEach((p) => p.bars.forEach((b) => { if (t >= b.t && t < b.end) { if (p.grid) cell = b; else hit = b; } }));
      const at = (b) => b && b.list.filter((q) => q.beat <= b.from + (t - b.t) / b.spb + 0.02).pop();
      const c = at(cell), e = at(hit);
      mark(c ? c.el : null);
      if (!e) { clear(); return; }
      if (on !== hit.cur) { clear(); on = hit.cur; }
      on.setAttribute('transform', `translate(${hit.x(e.beat)} 0)`);
      on.setAttribute('opacity', 0.42);
    };
    const fail = () => {
      $$('.song-play', el).forEach((b) => (b.disabled = true));
      msg.classList.add('is-error');
      msg.innerHTML = `El video no se puede ver acá. Abrilo en <a href="${url}" target="_blank" rel="noopener">YouTube</a> y seguí la tablatura.`;
    };

    el.addEventListener('click', (e) => {
      const p = e.target.closest('.song-play');
      if (p && ready) {
        const i = +p.dataset.i, st = player.getPlayerState();
        if (active === i && st === 1) player.pauseVideo();
        else if (active === i && st === 2) player.playVideo();
        else start(i, d.parts[i].start);
        return;
      }
      const r = e.target.closest('.song-rate button');
      if (r) {
        rate = +r.dataset.r;
        $$('.song-rate button', el).forEach((b) => b.setAttribute('aria-pressed', b === r));
        if (ready) player.setPlaybackRate(rate);
        return;
      }
      const l = e.target.closest('.song-loop');
      if (l) { loop = !loop; l.setAttribute('aria-pressed', loop); }
    });

    if (/[?&]ajuste\b/.test(location.search)) {
      const a = document.createElement('div');
      a.className = 'row song-ctl';
      a.innerHTML = '<button type="button" class="btn btn-sm btn-ghost">−0,05</button><span class="mono small"></span><button type="button" class="btn btn-sm btn-ghost">+0,05</button>';
      const show = () => ($('span', a).textContent = 'offset ' + offset.toFixed(2));
      $$('button', a).forEach((b, i) => b.addEventListener('click', () => { offset += i ? 0.05 : -0.05; show(); }));
      show();
      msg.after(a);
    }

    if (location.protocol === 'file:') { fail(); return; } // YouTube no acepta páginas abiertas con doble clic
    ytApi().then((YT) => {
      player = new YT.Player($('.song-yt', el), {
        videoId: d.video, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => {
            ready = true;
            player.getIframe().title = 'Video de YouTube: ' + d.title;
            player.setPlaybackRate(rate);
            $$('.song-play', el).forEach((b) => (b.disabled = false));
            tick();
          },
          onStateChange: () => ready && paint(),
          onError: fail,
        },
      });
      el._song = { player, data: d };
    }).catch(fail);
  };

  const init = () => $$('[data-song]').forEach(song);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
