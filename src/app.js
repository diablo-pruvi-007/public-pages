import { createJar } from './gl.js';

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const LS = { seen: 'loveJarSeen', fav: 'loveJarFav', dates: 'loveJarDates', ms: 'loveJarMS', letter: 'loveJarLetter' };
const ld = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
const MS = { 10: 'Just the beginning, baby.', 25: 'A quarter of my little reasons.', 50: 'Halfway through, still falling for you.', 75: 'Almost there, my love.', 99: 'One last little secret.' };
const PAL = ['#DDA6B5', '#F5E6D2', '#F3C5AD', '#D9C9E9', '#D1DFCA', '#F6E5AD'];
const FINAL = "I wrote 100 reasons, baby, and i still feel i have only started. How do u count the way u laugh, the way u hold my hand, the way my whole day becomes soft when i hear ur voice? Reasons can end. My love for u cannot. So keep this jar, shake it anytime u want, and remember: 100 was never enough, it was only the beginning. i love you, loml. Today, tomorrow, and for all my life.";
const HEART = '<svg class="mh" viewBox="0 0 24 22" width="1em" height="1em"><path d="M12 21C-4 9 4 -3 12 5C20 -3 28 9 12 21Z" fill="#b3202f"/></svg>';
const SEAL = '<svg viewBox="0 0 60 60" width="100%" height="100%"><path d="M30 3c6 0 9 4 14 5 5 2 11 2 13 8 2 6-2 10-3 15-1 5 3 10 0 16-3 5-9 5-13 8-5 3-8 9-14 9s-9-6-14-9c-5-3-11-3-13-8-3-6 1-11 0-16-1-5-5-9-3-15 2-6 8-6 13-8 5-1 8-5 14-5z" fill="#9c1626"/><circle cx="30" cy="30" r="22" fill="#b3202f" stroke="#7d111e" stroke-width="1.6"/><path d="M30 44C18 35 14 29 14 24c0-4 3-7 7-7 4 0 7 2 9 5 2-3 5-5 9-5 4 0 7 3 7 7 0 5-4 11-16 20z" fill="#cf3744" stroke="#8a1523" stroke-width="1.2"/></svg>';

function init() {
  const R = window.REASONS, N = R.length, host = $('jar3d'); if (!host || !R) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = ld(LS.seen, []).filter(i => Number.isInteger(i) && i >= 0 && i < N); seen = [...new Set(seen)];
  let fav = ld(LS.fav, []), dates = ld(LS.dates, {}), msShown = ld(LS.ms, []);
  let busy = false, soundOn = false, actx = null, tab = 'all';
  const colorOf = i => PAL[(i * 5 + 3) % PAL.length];

  // ----- sound (optional, quiet paper rustle) -----
  function rustle() { if (!soundOn) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const sr = actx.sampleRate, dur = .55, buf = actx.createBuffer(1, sr * dur, sr), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) { const e = Math.exp(-i / sr * 5) * (.5 + .5 * Math.sin(i / sr * 38)); d[i] = (Math.random() * 2 - 1) * e }
    const src = actx.createBufferSource(); src.buffer = buf; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3600; f.Q.value = .6; const g = actx.createGain(); g.gain.value = .22; src.connect(f); f.connect(g); g.connect(actx.destination); src.start() } catch (e) { } }

  // ----- 3D jar (falls back to a still illustration) -----
  const gl = createJar(host, { reduce, onShake: rustle });
  if (!gl) host.classList.add('nogl'); else gl.setRemaining(N - seen.length, reduce);
  host.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gl && gl.shake(1) } });
  if (!gl) host.addEventListener('click', () => { host.classList.remove('wob'); void host.offsetWidth; host.classList.add('wob') });

  // ----- progress / counts -----
  const heartClip = $('jprogclip'); const sr = $('jsr');
  function refresh() {
    const n = seen.length; $('jnum').textContent = n; if (heartClip) { const h = 22, y = h - h * n / N; heartClip.setAttribute('y', y.toFixed(2)); heartClip.setAttribute('height', (h - y + .5).toFixed(2)) }
    $('jcount').textContent = n < N ? `${N - n} little notes still waiting in the jar` : 'all 100 found, baby. my reasons never really end though.';
    $('jpick').textContent = n < N ? 'Pick a love note' : 'Fill the jar again';
    sr.innerHTML = seen.map(i => `<li>Little reason number ${i + 1}: ${R[i]}</li>`).join('');
    $('jletter').style.display = ld(LS.letter, false) ? '' : 'none'; renderGrid();
  }

  // ----- paper (the letter itself is the interface) -----
  const layer = $('paperlayer'); let pp = null, curIdx = -1;
  function dims(kind) { const W = Math.min(innerWidth * .88, 400, innerHeight * .72 / (kind === 'final' ? 1.9 : 1.3)); return kind === 'final' ? { W, h: [.26 * W, 1.18 * W, .26 * W] } : { W, h: [.34 * W, .62 * W, .34 * W] } }
  function buildPaper(o) {
    const { W, h } = dims(o.kind), H = h[0] + h[1] + h[2];
    const text = o.kind === 'final' ? FINAL : R[o.idx], no = o.kind === 'final' ? 'A letter for u' : `Little reason #${o.idx + 1}`;
    const fs = o.kind === 'final' ? W * .054 : (text.length > 95 ? W * .066 : text.length > 60 ? W * .076 : W * .088);
    const sheet = `<div class="sheet" style="width:${W}px;height:${H}px"><div class="s-top" style="height:${h[0]}px"><div class="seal">${SEAL}</div><div class="s-no hw" style="font-size:${W * .068}px">${no}</div></div>
      <div class="s-mid" style="height:${h[1]}px"><p class="s-txt hw" style="font-size:${fs}px;line-height:${o.kind === 'final' ? 1.2 : 1.17}">${text}</p></div>
      <div class="s-bot" style="height:${h[2]}px"><div class="s-sign hw" style="font-size:${W * .074}px">Yours, always ${HEART}</div></div></div>`;
    const pn = (cls, top, ht, off) => `<div class="pn ${cls}" style="top:${top}px;height:${ht}px"><div class="fr"><div class="sh" style="top:${-off}px;width:${W}px;height:${H}px" ${cls === 'pm' ? '' : 'aria-hidden="true"'}>${sheet}</div></div><div class="bk" style="background-color:${o.color}"></div></div>`;
    const el = document.createElement('div'); el.className = 'pp'; el.style.cssText = `width:${W}px;height:${H}px;margin:${-H / 2}px 0 0 ${-W / 2}px`;
    el.innerHTML = pn('pt', 0, h[0], 0) + pn('pm', h[0], h[1], h[0]) + pn('pb', h[0] + h[1], h[2], h[0] + h[1]); return { el, W, H };
  }
  async function showPaper(o) { // o: {idx, kind, color, from, view}
    curIdx = o.idx; layer.innerHTML = ''; const { el, W } = buildPaper(o); pp = el; const act = document.createElement('div'); act.className = 'pp-act';
    act.innerHTML = (o.kind === 'final' ? '' : `<button class="pa fv" aria-pressed="${fav.includes(o.idx)}">${fav.includes(o.idx) ? '&#9829; kept' : '&#9825; Keep this memory'}</button>`) + '<button class="pa bk2">Back to my jar</button>';
    layer.append(el, act); layer.classList.add('show'); layer.setAttribute('aria-hidden', 'false');
    const f = o.from; el.style.transition = 'none';
    if (f) el.style.transform = `translate(${f.x - innerWidth / 2}px,${f.y - innerHeight / 2}px) scale(${f.w / W}) rotate(${-8}deg)`; else el.style.transform = 'scale(.55)', el.style.opacity = 0;
    void el.offsetWidth; el.style.transition = 'transform 1s cubic-bezier(.3,1.15,.5,1), opacity .5s'; el.style.transform = 'none'; el.style.opacity = 1;
    await wait(reduce ? 50 : (f ? 950 : 500)); el.classList.add('open'); await wait(reduce ? 50 : 1500); act.classList.add('on');
    const fb = act.querySelector('.fv'); if (fb) fb.onclick = () => { toggleFav(o.idx); const on = fav.includes(o.idx); fb.innerHTML = on ? '&#9829; kept' : '&#9825; Keep this memory'; fb.setAttribute('aria-pressed', on) };
    return new Promise(res => { act.querySelector('.bk2').onclick = async () => { act.classList.remove('on'); el.classList.remove('open'); await wait(reduce ? 50 : 1300);
      if (o.fly) { const r = $('jcollbtn').getBoundingClientRect(); el.style.transition = 'transform .9s cubic-bezier(.5,0,.8,.4), opacity .9s'; el.style.transform = `translate(${r.left + r.width / 2 - innerWidth / 2}px,${r.top + r.height / 2 - innerHeight / 2}px) scale(.1) rotate(25deg)`; el.style.opacity = 0; await wait(reduce ? 50 : 900) } else { el.style.transition = 'transform .5s, opacity .5s'; el.style.transform = 'scale(.6)'; el.style.opacity = 0; await wait(reduce ? 50 : 450) }
      layer.classList.remove('show'); layer.setAttribute('aria-hidden', 'true'); layer.innerHTML = ''; res() } });
  }
  function toggleFav(i) { const k = fav.indexOf(i); k >= 0 ? fav.splice(k, 1) : fav.push(i); sv(LS.fav, fav); renderGrid() }
  async function banner(t) { const b = $('msbanner'); b.textContent = t; b.classList.add('show'); await wait(reduce ? 900 : 2800); b.classList.remove('show'); await wait(500) }

  // ----- pick flow -----
  $('jpick').onclick = async () => {
    if (busy) return;
    if (seen.length >= N) { seen = []; dates = {}; sv(LS.seen, seen); sv(LS.dates, dates); msShown = msShown.filter(m => m > 99); sv(LS.ms, msShown); gl && gl.reset(); refresh(); gl && gl.shake(.6); return }
    busy = true; $('jpick').disabled = true;
    const left = []; for (let i = 0; i < N; i++) if (!seen.includes(i)) left.push(i); const idx = left[Math.floor(Math.random() * left.length)];
    let h = null; if (gl) h = await gl.pick();
    seen.push(idx); dates[idx] = new Date().toISOString().slice(0, 10); sv(LS.seen, seen); sv(LS.dates, dates); refresh();
    await showPaper({ idx, color: (h && h.color) || colorOf(idx), from: h && h.screen, fly: true });
    if (gl) await gl.finishPick();
    const n = seen.length; if (MS[n] && !msShown.includes(n)) { msShown.push(n); sv(LS.ms, msShown); await banner(MS[n]) }
    if (n === N) { sv(LS.letter, true); refresh(); await banner('One hundred. And it still is not enough.'); await showPaper({ kind: 'final', idx: -1, color: '#DDA6B5' }) }
    busy = false; $('jpick').disabled = false;
  };
  $('jletter').onclick = async () => { if (busy) return; busy = true; await showPaper({ kind: 'final', idx: -1, color: '#DDA6B5' }); busy = false };

  // ----- scrapbook -----
  function renderGrid() {
    const g = $('jgrid'); const ids = tab === 'fav' ? seen.filter(i => fav.includes(i)).reverse() : seen.slice().reverse();
    g.innerHTML = ids.length ? ids.map(i => { const d = dates[i]; const ds = d ? new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''; return `<div class="sb-item" data-i="${i}" role="button" tabindex="0" aria-label="Reopen little reason ${i + 1}" style="--c:${colorOf(i)};--r:${(i * 37) % 7 - 3}deg"><div class="env"><i></i></div><span class="sn hw">#${i + 1}</span><span class="sd">${ds}</span><button class="sf" data-f="${i}" aria-label="favourite">${fav.includes(i) ? '&#9829;' : '&#9825;'}</button></div>` }).join('')
      : `<div class="sb-empty hw">${tab === 'fav' ? 'tap the heart on a note u love' : 'pick a note and it will wait here for u'}</div>`;
    g.querySelectorAll('.sb-item').forEach(el => { const open = async e => { if (e.target.closest('.sf') || busy) return; busy = true; await showPaper({ idx: +el.dataset.i, color: colorOf(+el.dataset.i) }); busy = false }; el.onclick = open; el.onkeydown = e => { if (e.key === 'Enter') open(e) } });
    g.querySelectorAll('.sf').forEach(b => b.onclick = e => { e.stopPropagation(); toggleFav(+b.dataset.f) });
  }
  $('jcollbtn').onclick = () => { $('jcoll').classList.toggle('show') };
  document.querySelectorAll('.jr-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; document.querySelectorAll('.jr-tabs button').forEach(x => x.classList.toggle('on', x === b)); renderGrid() });
  $('jsound').onclick = e => { soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', soundOn); e.currentTarget.textContent = soundOn ? 'sound on' : 'sound off'; if (soundOn) rustle() };
  addEventListener('keydown', e => { if (e.key === 'Escape' && layer.classList.contains('show')) { const b = layer.querySelector('.bk2'); b && b.click() } });
  refresh();
  window.__jarApp = { gl, get seen() { return seen }, showPaper };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
window.JarGL = { createJar };
