'use client';

export default function Hero({ onTalk }) {
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-shade" />
        <div className="grain" />
      </div>

      <div className="hero-inner">
        <h1 className="hero-h">
          We make ideas visible
        </h1>
        <p className="hero-sub">
          From branding to motion, we turn imagination into unforgettable visuals
        </p>
        <div className="hero-cta">
          <a className="btn solid" href="#work">View selected work</a>
          <button className="btn ghost" onClick={onTalk}>Start a project</button>
        </div>
      </div>
    </section>
  );
}
