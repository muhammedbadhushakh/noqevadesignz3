'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { PROJECTS, SHAPES } from '../data/projects';

const ROWS = 11;      // extra rows so the wall has room to travel while the page scrolls
const SCROLL_S = 2.2; // rows of vertical travel across the pinned scroll (in row pitches, each way)
const MAX_PLAYING = 16; // every visible video tile plays together; this is just a safety cap (nearest to centre first)
const PLAY_RANGE = 70;  // tiles further than this from the centre hold their poster frame

function geom(vw) {
  // phones: smaller cards + tighter perspective so several columns and the curve of the wall show, like desktop
  const phone = vw < 700;
  const P = phone ? 520 : Math.max(650, Math.min(1150, vw * 0.62));
  const R = P * 1.8;
  const S = phone ? Math.max(0.5, Math.min(0.62, vw / 640)) : Math.max(0.85, Math.min(1.25, vw / 1450));
  const k = 180 / Math.PI;
  const C = Math.max(14, Math.round(360 / (((346 * S) / R) * k)));
  return { P, R, S, C, step: 360 / C, pitchV: ((316 * S) / R) * k };
}

const Wall = forwardRef(function Wall({ vis, paused, onOpen }, ref) {
  const wallRef = useRef(null);
  const [g, setG] = useState(null);
  const st = useRef({
    g: null, tiles: [], panX: 0, panY: 0, vx: -0.35, vy: 0,
    dragging: false, lastTouch: 0, paused, vis, init: false, sy: 0, prog: 0,
  });
  const cb = useRef({ onOpen });
  cb.current = { onOpen };

  useImperativeHandle(ref, () => ({
    setScroll(p) { st.current.prog = Math.max(0, Math.min(1, p)); },
    nudge(dvx, dvy = 0) {
      st.current.vx += dvx;
      st.current.vy += dvy;
      st.current.lastTouch = performance.now();
    },
  }));

  // geometry follows the viewport
  useEffect(() => {
    let t;
    const run = () => setG(geom(window.innerWidth));
    run();
    const onResize = () => { clearTimeout(t); t = setTimeout(run, 160); };
    window.addEventListener('resize', onResize);
    return () => { clearTimeout(t); window.removeEventListener('resize', onResize); };
  }, []);

  useEffect(() => {
    const s = st.current;
    s.paused = paused;
    if (paused) s.tiles.forEach((t) => { if (t.vid && !t.vid.paused) t.vid.pause(); });
  }, [paused]);

  // collect tile elements after each render of the grid
  useEffect(() => {
    const s = st.current;
    if (!g || !wallRef.current) return;
    s.g = g;
    s.vis = vis;
    if (!s.init) { s.panY = 0; s.sy = g.pitchV * SCROLL_S * (1 - 2 * s.prog); s.init = true; }
    s.tiles = Array.from(wallRef.current.children).map((el) => {
      el.style.visibility = '';
      return { el, c: +el.dataset.c, r: +el.dataset.r, off: false, vid: el.querySelector('video'), vtry: 0, tf: '', op: '', ab: 0 };
    });
    clampY(s);
    update(s);
  }, [g, vis]);

  // animation loop + input
  useEffect(() => {
    const s = st.current;
    const wall = wallRef.current;
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    s.rm = RM;
    let raf;
    const frame = () => {
      if (!s.paused && s.g) {
        const tgt = s.g.pitchV * SCROLL_S * (1 - 2 * s.prog);
        s.sy += (tgt - s.sy) * (RM ? 1 : 0.14);
        if (!s.dragging) {
          s.panX += s.vx; s.panY += s.vy;
          const fr = RM ? 0.8 : 0.945;
          s.vx *= fr; s.vy *= fr;
          if (Math.abs(s.vx) < 0.004 && !RM && performance.now() - s.lastTouch > 2500) s.panX -= 0.016;
          if (Math.abs(s.vy) < 0.002) s.vy = 0;
          clampY(s);
        }
        update(s);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const K = () => (s.g ? 180 / Math.PI / s.g.R : 0);
    let downTile = null, moved = 0, lx = 0, ly = 0, lt = 0;
    const openFrom = (tile) => {
      const idx = s.vis.indexOf(+tile.dataset.i);
      cb.current.onOpen(Math.max(0, idx), tile);
    };
    const down = (e) => {
      if (e.button > 0) return;
      s.dragging = true; moved = 0;
      downTile = e.target.closest('.tile');
      lx = e.clientX; ly = e.clientY; lt = performance.now();
      s.vx = s.vy = 0; s.lastTouch = lt;
      try { wall.setPointerCapture(e.pointerId); } catch (_) {}
      wall.classList.add('drag');
    };
    const move = (e) => {
      if (!s.dragging) return;
      const now = performance.now(), dx = e.clientX - lx, dy = e.clientY - ly, k = K();
      const dt = Math.max(8, now - lt);
      moved += Math.abs(dx) + Math.abs(dy);
      s.panX += dx * k; s.panY += dy * k; clampY(s);
      const fx = (dx * k) / (dt / 16.7), fy = (dy * k) / (dt / 16.7);
      s.vx = Math.max(-6, Math.min(6, s.vx * 0.6 + fx * 0.4));
      s.vy = Math.max(-3, Math.min(3, s.vy * 0.6 + fy * 0.4));
      lx = e.clientX; ly = e.clientY; lt = now; s.lastTouch = now;
    };
    const end = (e) => {
      if (!s.dragging) return;
      s.dragging = false; wall.classList.remove('drag');
      if (performance.now() - lt > 90) { s.vx = s.vy = 0; }
      if (e && e.type === 'pointerup' && moved < 7 && downTile) openFrom(downTile);
      downTile = null;
    };
    const click = (e) => {
      const t = e.target.closest('.tile');
      if (t && e.detail === 0) openFrom(t); // keyboard activation
    };
    const wheel = (e) => {
      if (s.paused) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical scroll belongs to the page
      e.preventDefault();
      const k = K() * 0.9;
      s.panX -= e.deltaX * k; s.panY -= e.deltaY * k; clampY(s);
      s.lastTouch = performance.now();
    };
    wall.addEventListener('pointerdown', down);
    wall.addEventListener('pointermove', move);
    wall.addEventListener('pointerup', end);
    wall.addEventListener('pointercancel', end);
    wall.addEventListener('click', click);
    wall.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      wall.removeEventListener('pointerdown', down);
      wall.removeEventListener('pointermove', move);
      wall.removeEventListener('pointerup', end);
      wall.removeEventListener('pointercancel', end);
      wall.removeEventListener('click', click);
      wall.removeEventListener('wheel', wheel);
    };
  }, []);

  const n = vis.length;
  const tiles = [];
  if (g && n) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < g.C; c++) {
        const i = vis[(c + r * 5) % n];
        const p = PROJECTS[i];
        const [W, H] = SHAPES[p.shape];
        tiles.push(
          <button
            key={r + '-' + c}
            className="tile"
            data-i={i} data-c={c} data-r={r}
            aria-label={p.client + ', ' + p.title}
          >
            <div className="meta"><span>{p.client}</span><span>{p.title}</span></div>
            <div className="art">
              {p.video ? (
                <video className="ph" src={p.tileVideo || p.video} poster={p.thumb} muted loop playsInline
                       preload="none" aria-label={p.title} style={{ '--w': W, '--h': H }} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="ph" src={p.thumb} alt={p.title} draggable={false}
                     style={{ '--w': W, '--h': H }} decoding="async" />
              )}
            </div>
            <div className="meta">
              <span className="tags">{p.tags.map((t) => <i className="tag" key={t}>{t}</i>)}</span>
              <span>{p.year}</span>
            </div>
          </button>
        );
      }
    }
  }

  return (
    <div
      id="wall" ref={wallRef}
      aria-label="Project wall. Drag to explore."
      style={{ perspective: g ? g.P + 'px' : undefined, '--s': g ? g.S : 1 }}
    >
      {tiles}
    </div>
  );
});

function clampY(s) {
  if (!s.g) return;
  const m = 0.6 * s.g.pitchV, hi = m, lo = -m;
  if (s.panY > hi) { s.panY = hi; s.vy = 0; }
  if (s.panY < lo) { s.panY = lo; s.vy = 0; }
}

function update(s) {
  const { R, step, pitchV } = s.g;
  const cand = [];
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i];
    const a = ((((t.c * step + s.panX) % 360) + 540) % 360) - 180;
    const th = (t.r - (ROWS - 1) / 2) * pitchV + s.panY + s.sy;
    const ab = Math.abs(a), av = Math.abs(th);
    if (ab > 84 || av > 62) {
      if (!t.off) { t.el.style.visibility = 'hidden'; t.off = true; }
      if (t.vid && !t.vid.paused) t.vid.pause();
      continue;
    }
    if (t.off) { t.el.style.visibility = ''; t.off = false; t.tf = ''; t.op = ''; }
    if (t.vid) { t.ab = ab + av * 0.5; cand.push(t); }
    const tf =
      'translateZ(' + -R + 'px) rotateY(' + a.toFixed(2) + 'deg) rotateX(' + (-th).toFixed(2) + 'deg) translateZ(' + R + 'px)';
    if (tf !== t.tf) { t.tf = tf; t.el.style.transform = tf; }
    // only touch opacity when it visibly changes (avoids style recalcs on every tile, every frame)
    const o = Math.max(0, Math.min(1, (84 - ab) / 26, (62 - av) / 20));
    const op = o >= 0.99 ? '1' : o.toFixed(2);
    if (op !== t.op) { t.op = op; t.el.style.opacity = op; }
  }

  // all visible video tiles play at the same time (capped by MAX_PLAYING, nearest to the centre first)
  if (cand.length) {
    cand.sort((x, y) => x.ab - y.ab);
    const now = performance.now();
    // hysteresis: a tile that is already playing keeps its slot a little past the cap, so videos do not stop/start while the wall drifts
    for (let k = 0; k < cand.length; k++) {
      const t = cand[k];
      const inCap = k < MAX_PLAYING || (k < MAX_PLAYING + 4 && !t.vid.paused);
      const want = inCap && t.ab < PLAY_RANGE && !s.paused && !s.rm;
      if (want) {
        if (t.vid.paused && now - t.vtry > 1500) {
          t.vtry = now;
          const pr = t.vid.play();
          if (pr && pr.catch) pr.catch(() => {});
        }
      } else if (!t.vid.paused) {
        t.vid.pause();
      }
    }
  }
}

export default Wall;
