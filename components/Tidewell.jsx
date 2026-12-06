'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Wall from './Wall';
import Hero from './Hero';
import About from './About';
import Services from './Services';
import Contact, { PHONE_DISPLAY, PHONE_TEL, WA_NUMBER, INSTAGRAM_URL } from './Contact';
import { PROJECTS } from '../data/projects';

const VIEWS = ['work', 'services'];
const DOCK = [['work', '#work', 'Work'], ['about', '#about', 'About'], ['services', '#services', 'Services']];
const inert = (open) => (open ? {} : { inert: '' });

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch (_) { return; }
    setDone(true);
    setTimeout(() => setDone(false), 1400);
  };
  return <button className="copy" onClick={copy}>{done ? 'Copied' : 'Copy'}</button>;
}

export default function Tidewell() {
  useEffect(() => {
    document.documentElement.dataset.accent = 'orange';
    try { localStorage.removeItem('accent'); } catch (_) {}
  }, []);
  const [theme, setTheme] = useState('light');
  const [spy, setSpy] = useState('');
  useEffect(() => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'); }, []);
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try { localStorage.setItem('theme', next); } catch (_) {}
  };
  const headRef = useRef(null);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const h = headRef.current, hero = document.getElementById('top');
      if (!h || !hero) return;
      const r = hero.getBoundingClientRect();
      h.classList.toggle('on-dark', r.top <= 40 && r.bottom >= 40);
      const mid = window.innerHeight * 0.45;
      let cur = '';
      for (const id of ['about', 'work', 'contact']) {
        const el = document.getElementById(id);
        if (!el) continue;
        const b = el.getBoundingClientRect();
        if (b.top <= mid && b.bottom > mid) { cur = id; break; }
      }
      setSpy(cur);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const [view, setView] = useState('work');
  const [active, setActive] = useState([]);
  const [detail, setDetail] = useState(null); // index into vis
  const [talk, setTalk] = useState(false);
  const [pop, setPop] = useState(false);
  const [inView, setInView] = useState(false);
  const showRef = useRef(null);

  const wallApi = useRef(null);
  const lastFocus = useRef(null);
  const detailClose = useRef(null);
  const talkClose = useRef(null);

  const vis = useMemo(() => {
    const v = [];
    PROJECTS.forEach((p, i) => {
      if (!active.length || p.tags.some((t) => active.includes(t))) v.push(i);
    });
    return v;
  }, [active]);

  const tagCounts = useMemo(() => {
    const counts = {};
    PROJECTS.forEach((p) => p.tags.forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
    return Object.keys(counts).sort().map((t) => [t, counts[t]]);
  }, []);

  const sheetOpen = view !== 'work';
  const paused = view !== 'work' || detail !== null || !inView;

  /* showcase visibility: runs the wall and shows the dock only while on screen */
  useEffect(() => {
    const el = showRef.current;
    if (!el || !('IntersectionObserver' in window)) { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* page scroll drives the wall: the showcase is tall, the wall stays pinned and travels down its rows */
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const el = showRef.current;
      if (!el || !wallApi.current) return;
      const r = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      wallApi.current.setScroll(-r.top / total);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  /* lock page scroll while a sheet or overlay covers the page */
  useEffect(() => {
    document.documentElement.classList.toggle('lock', sheetOpen || detail !== null || talk);
    return () => document.documentElement.classList.remove('lock');
  }, [sheetOpen, detail, talk]);

  /* ---- routing (hash) ---- */
  useEffect(() => {
    const route = () => {
      const h = (window.location.hash || '#top').slice(1);
      setView(VIEWS.includes(h) ? h : 'work');
      setDetail(null); setTalk(false); setPop(false);
    };
    route();
    window.addEventListener('hashchange', route);
    return () => window.removeEventListener('hashchange', route);
  }, []);

  /* ---- overlays ---- */
  const closeOverlays = useCallback(() => {
    const was = detail !== null || talk;
    setDetail(null); setTalk(false); setPop(false);
    if (was && lastFocus.current && lastFocus.current.focus) {
      try { lastFocus.current.focus(); } catch (_) {}
    }
  }, [detail, talk]);

  const openDetail = useCallback((n, el) => {
    lastFocus.current = el || document.activeElement;
    setDetail(n);
  }, []);

  useEffect(() => {
    if (detail !== null) { const t = setTimeout(() => detailClose.current && detailClose.current.focus(), 50); return () => clearTimeout(t); }
  }, [detail]);
  useEffect(() => {
    if (talk) { const t = setTimeout(() => talkClose.current && talkClose.current.focus(), 50); return () => clearTimeout(t); }
  }, [talk]);

  const step = useCallback((d) => setDetail((c) => (c === null ? c : (c + d + vis.length) % vis.length)), [vis.length]);

  /* ---- keyboard ---- */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { closeOverlays(); return; }
      if (detail !== null) {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
        return;
      }
      if (!talk && view === 'work' && wallApi.current) {
        if (e.key === 'ArrowRight') wallApi.current.nudge(-1.2, 0);
        if (e.key === 'ArrowLeft') wallApi.current.nudge(1.2, 0);
        if (e.key === 'ArrowUp') wallApi.current.nudge(0, 0.5);
        if (e.key === 'ArrowDown') wallApi.current.nudge(0, -0.5);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [closeOverlays, detail, talk, view, step]);

  /* close filter popover on outside click */
  useEffect(() => {
    if (!pop) return;
    const h = (e) => { if (!e.target.closest('#fwrap')) setPop(false); };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, [pop]);

  const toggleTag = (t) => setActive((a) => (a.includes(t) ? a.filter((x) => x !== t) : [...a, t]));
  const work = view === 'work';
  const cur = detail !== null ? PROJECTS[vis[detail]] : null;

  return (
    <main>
      <Hero
        onTalk={(e) => { lastFocus.current = e.currentTarget; setTalk(true); }}
      />

      <About />

      <section className="showcase" id="work" ref={showRef} aria-label="Selected work">
        <div className="showcase-stick">
          <Wall
            ref={wallApi}
            vis={vis}
            paused={paused}
            onOpen={openDetail}
          />
          <div className="vignette" />
        </div>
      </section>

      <Contact />

      <header className="top" ref={headRef}>
        <a className="logo" href="#top" aria-label="Noqeva Designz, home">
          <img src="/logo.png" alt="Noqeva Designz" width="463" height="389" />
        </a>
        <nav className="hnav" aria-label="Site">
          {[['work', 'Work'], ['about', 'About'], ['services', 'Services'], ['contact', 'Contact']].map(([id, label]) => (
            <a key={id} href={'#' + id} aria-current={(view === 'services' ? 'services' : spy) === id ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
        <button className="tbtn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
          <svg className="moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
          <svg className="sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        </button>
        <button className="talk" onClick={(e) => { lastFocus.current = e.currentTarget; setTalk(true); }}>
          Let&apos;s Talk
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </header>

      <a
        className={'wa' + (inView || !work ? ' lift' : '')}
        href={'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent('Hi Noqeva Designz, I would like to discuss a project.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Noqeva Designz on WhatsApp (opens in a new tab)"
      >
        <svg width="28" height="28" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.04 3C9.4 3 4 8.38 4 15.01c0 2.12.55 4.19 1.6 6.01L4 29l8.17-1.57a12.04 12.04 0 0 0 3.87.63h.01C22.68 28.06 28 22.68 28 16.05 28 9.4 22.68 3 16.04 3zm0 22.1c-1.2 0-2.38-.32-3.4-.93l-.49-.29-4.85.93.96-4.72-.32-.5a9.96 9.96 0 0 1-1.54-5.35c0-5.5 4.5-9.98 10.04-9.98 5.52 0 10 4.48 10 9.98 0 5.52-4.48 10.86-9.4 10.86zm5.5-7.5c-.3-.15-1.78-.88-2.06-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.96 1.18-.17.2-.35.23-.65.08-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.17-.3-.02-.46.13-.6.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.08-.15-.68-1.64-.93-2.25-.24-.58-.5-.5-.68-.51h-.58c-.2 0-.53.08-.8.38-.28.3-1.05 1.03-1.05 2.5s1.08 2.9 1.23 3.1c.15.2 2.12 3.23 5.13 4.53.72.3 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.78-.73 2.03-1.43.25-.7.25-1.3.18-1.43-.08-.13-.28-.2-.58-.35z" /></svg>
      </a>

      <nav className={'dock' + (inView || !work ? '' : ' away')} aria-label="Primary">
        <div className="fwrap" id="fwrap" style={{ visibility: work ? '' : 'hidden' }}>
          <div className="pop" id="pop" hidden={!pop}>
            <p className="eyebrow">Filter by discipline</p>
            <div className="chips">
              {tagCounts.map(([t, n]) => (
                <button key={t} className={'chip' + (active.includes(t) ? ' on' : '')} aria-pressed={active.includes(t)} onClick={() => toggleTag(t)}>
                  {t}<small>{n}</small>
                </button>
              ))}
            </div>
            <button className="clear" onClick={() => setActive([])}>Clear all</button>
          </div>
          <button className="fbtn" aria-label="Filter projects" aria-expanded={pop} aria-controls="pop" onClick={(e) => { e.stopPropagation(); setPop((o) => !o); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z" /></svg>
            <span>Filter</span>{active.length ? <b>{active.length}</b> : null}
          </button>
        </div>
        <div className="seg nav">
          {DOCK.map(([v, href, label]) => (
            <a key={v} href={href} aria-current={view === v ? 'page' : undefined}>{label}</a>
          ))}
        </div>
        <div aria-hidden="true" />
      </nav>

      <Services open={view === 'services'} onPick={(t) => { setActive([t]); window.location.hash = '#work'; }} />

      <div className={'overlay' + (detail !== null ? ' open' : '')} role="dialog" aria-modal="true" aria-labelledby="dTitle" {...inert(detail !== null)}>
        <div className="scrim" onClick={closeOverlays} />
        <article className="card">
          <button className="x" ref={detailClose} aria-label="Close project" onClick={closeOverlays}>&times;</button>
          <div className="dart">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cur && (cur.video
              ? <video key={cur.video} src={cur.video} poster={cur.src} controls autoPlay muted loop playsInline preload="metadata" aria-label={cur.title} />
              : <img src={cur.src} alt={cur.title} draggable={false} />)}
          </div>
          <div className="dtext">
            <p className="eyebrow">{cur ? cur.client + ' · ' + cur.year : ''}</p>
            <h2 id="dTitle">{cur ? cur.title : ''}</h2>
            <p className="blurb">{cur ? cur.description : ''}</p>
            <div className="dtags">{cur && cur.tags.map((t) => <i className="tag" key={t}>{t}</i>)}</div>
            <div className="dnav">
              <button className="pill" onClick={() => step(-1)}>Previous</button>
              <button className="pill" onClick={() => step(1)}>Next</button>
            </div>
          </div>
        </article>
      </div>

      <div className={'overlay' + (talk ? ' open' : '')} role="dialog" aria-modal="true" aria-labelledby="talkTitle" {...inert(talk)}>
        <div className="scrim" onClick={closeOverlays} />
        <article className="card small">
          <button className="x" ref={talkClose} aria-label="Close" onClick={closeOverlays}>&times;</button>
          <p className="eyebrow">New projects</p>
          <h2 id="talkTitle">Let’s make something together.</h2>
          <div className="mailrow"><code>{PHONE_DISPLAY}</code><CopyButton text={PHONE_DISPLAY} /></div>
          <p>Call, message on WhatsApp or Instagram, or send the full project brief below.</p>
          <div className="mailrow">
            <a className="pill" href={'tel:' + PHONE_TEL}>Call</a>
            <a className="pill" href={'https://wa.me/' + WA_NUMBER} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a className="pill" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram</a>
            <a className="pill" href="#contact">Project brief form</a>
          </div>
          </article>
      </div>
    </main>
  );
}
