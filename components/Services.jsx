'use client';

import { useMemo, useState } from 'react';
import { PROJECTS } from '../data/projects';

/* each service points at the wall's own discipline tag, so the list is a real index into the work */
const SERVICES = [
  { name: 'Branding', tag: 'Branding' },
  { name: 'Package design', tag: 'Packaging' },
  { name: 'Logo design', tag: 'Logo' },
  { name: 'Poster design', tag: 'Poster' },
  { name: 'Motion graphics', tag: 'Motion' },
  { name: 'Mobile videography', tag: 'Video' },
  { name: 'Visiting card', tag: null },
  { name: 'Brochure', tag: 'poster' },
  { name: 'Video editing', tag: 'Video' },
  { name: 'Website development', tag: 'UI/UX' },
];

export default function Services({ open, onPick }) {
  const [on, setOn] = useState(0);

  const rows = useMemo(() => SERVICES.map((s) => {
    const hits = s.tag ? PROJECTS.filter((p) => p.tags.includes(s.tag)) : [];
    return { ...s, count: hits.length, thumb: hits[0] ? hits[0].thumb : null, shot: hits[0] ? hits[0].title : null };
  }), []);

  const cur = rows[on];

  return (
    <section className={'sheet' + (open ? ' open' : '')} aria-labelledby="svcTitle" {...(open ? {} : { inert: '' })}>
      <div className="wrap svc">
        <div className="svc-list">
          <h1 id="svcTitle" className="svc-h">What we make for you</h1>
          <ul>
            {rows.map((r, i) => {
              const props = {
                className: 'svc-row' + (i === on ? ' on' : ''),
                onMouseEnter: () => setOn(i),
                onFocus: () => setOn(i),
              };
              const inner = (
                <>
                  <span className="svc-name">{r.name}</span>
                  <span className="svc-meta">{r.count ? r.count + (r.count === 1 ? ' project' : ' projects') : 'Ask for a quote'}</span>
                </>
              );
              return (
                <li key={r.name}>
                  {r.tag
                    ? <button {...props} onClick={() => onPick(r.tag)}>{inner}</button>
                    : <a {...props} href="#contact">{inner}</a>}
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="svc-view" aria-hidden="true">
          <div className="svc-frame">
            {cur.thumb
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={cur.name} src={cur.thumb} alt="" decoding="async" />
              : <p>Tell us what you need and we will quote it.</p>}
          </div>
          <p className="svc-cap">{cur.shot ? cur.shot : 'No samples on the wall yet'}</p>
        </aside>
      </div>
    </section>
  );
}
