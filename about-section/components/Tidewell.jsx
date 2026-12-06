'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Wall from './Wall';
import Hero from './Hero';
import About from './About';
import HeroIntro from './HeroIntro';
import Contact, { PHONE_DISPLAY, PHONE_TEL, WA_NUMBER, INSTAGRAM_URL } from './Contact';
import { PROJECTS } from '../data/projects';

const VIEWS = ['work', 'careers'];
const DOCK = [['work', '#work', 'Work'], ['about', '#about', 'About'], ['careers', '#careers', 'Careers']];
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
      <HeroIntro />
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

      <header className="top">
        <a className="logo" href="#top" aria-label="Noqeva Designz, home">
          <img src="/logo.png" alt="Noqeva Designz" width="463" height="389" />
        </a>
        <nav className="hnav" aria-label="Site">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          <a href="#careers">Careers</a>
          <a href="#contact">Contact</a>
        </nav>
        <button className="talk" onClick={(e) => { lastFocus.current = e.currentTarget; setTalk(true); }}>Let&apos;s Talk</button>
      </header>

      <button
        className="next"
        aria-label="Next projects"
        style={{ display: work && inView ? '' : 'none' }}
        onClick={() => wallApi.current && wallApi.current.nudge(-2.4, 0)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 8h12M9 3l5 5-5 5" /></svg>
      </button>

      <nav className={'dock' + (inView || !work ? '' : ' away')} aria-label="Primary">
        <div aria-hidden="true" />
        <div className="seg nav">
          {DOCK.map(([v, href, label]) => (
            <a key={v} href={href} aria-current={view === v ? 'page' : undefined}>{label}</a>
          ))}
        </div>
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
          <button className="fbtn" aria-expanded={pop} aria-controls="pop" onClick={(e) => { e.stopPropagation(); setPop((o) => !o); }}>
            Filter{active.length ? <b>{active.length}</b> : null}
          </button>
        </div>
      </nav>

      <section className={'sheet' + (view === 'careers' ? ' open' : '')} aria-label="Careers" {...inert(view === 'careers')}>
        <div className="wrap">
          <p className="eyebrow">Careers</p>
          <h1 className="lede">Join us in making the next thing people lean toward.</h1>
          <div className="roles">
            <div className="role"><h3>Senior Creative Technologist</h3><span>Kochi · Hybrid · Full-time</span></div>
            <div className="role"><h3>WebGL Engineer</h3><span>Kochi · Hybrid · Full-time</span></div>
            <div className="role"><h3>Motion Designer</h3><span>Lisbon · On-site · Full-time</span></div>
            <div className="role"><h3>Producer</h3><span>Remote · IST to GMT overlap</span></div>
            <div className="role"><h3>Design Intern</h3><span>Kochi · 6 months</span></div>
          </div>
          <div className="apply">
            <span>Send a portfolio and a note on what you&apos;d build next:</span>
            <code>careers@tidewell.example</code>
            <CopyButton text="careers@tidewell.example" />
          </div>
        </div>
      </section>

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
