import { INSTAGRAM_URL, INSTAGRAM_HANDLE } from './Contact';

const SERVICES = [
  'Graphic & Visual Design',
  'Branding & Identity',
  'Poster & Campaign Design',
  'Motion Graphics & Animation',
  'Video Editing & Filmmaking',
  'Digital Experiences',
];

export default function About() {
  return (
    <section className="aboutsec" id="about" aria-labelledby="aboutTitle">
      <div className="aboutsec-in">
        <div className="aboutsec-main">
          <p className="eyebrow">About Noqeva Designz</p>
          <h2 id="aboutTitle" className="aboutsec-h">
            We turn imagination into <em>visual experiences.</em>
          </h2>
          <p className="aboutsec-lead">
            NOQEVA DESIGNZ is an independent creative studio built around ideas, design and motion.
            We bring concepts to life through bold visuals, thoughtful identities and engaging
            digital experiences.
          </p>
        </div>

        <figure className="aboutsec-founder">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/founder.png"
            alt="Portrait of Alan K Sajan, founder of Noqeva Designz, lit in neon green"
            width="1121" height="1403" loading="lazy" decoding="async"
          />
          <figcaption>
            <span className="aboutsec-role">Founder</span>
            <b>Alan K Sajan</b>
            Founder &amp; Creative Director
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">{INSTAGRAM_HANDLE}</a>
          </figcaption>
        </figure>
      </div>

      <div className="aboutsec-grid">
        <div className="aboutsec-col">
          <h3>The Studio</h3>
          <p>
            A creative space where design meets storytelling. From a single visual to a complete
            brand identity, we believe every detail has a purpose.
          </p>
        </div>
        <div className="aboutsec-col">
          <h3>What we do</h3>
          <ul className="aboutsec-services">
            {SERVICES.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
        <div className="aboutsec-col">
          <h3>Our approach</h3>
          <p>
            We believe great design is more than aesthetics. It&apos;s about creating a connection,
            communicating an idea and making every visual count.
          </p>
        </div>
      </div>
    </section>
  );
}
