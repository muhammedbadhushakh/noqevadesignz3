'use client';

import { useState } from 'react';

export const PHONE_DISPLAY = '+91 89215 66530';
export const PHONE_TEL = '+918921566530';
export const WA_NUMBER = '918921566530';
export const INSTAGRAM_URL = 'https://www.instagram.com/noqeva_designz';
export const INSTAGRAM_HANDLE = '@noqeva_designz';

// EmailJS keys (emailjs.com -> Email Services / Email Templates / Account -> General).
// Put them in .env.local, or paste them as the fallback strings here.
const EMAILJS_SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || 'service_hmb0ajp';
const EMAILJS_TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || 'template_s431xp5';
const EMAILJS_PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || 'XJnwngmID6VHqg2oY';

const SERVICES = [
  '01. Branding (Identity & Brand Book)',
  '02. Logo Design',
  '03. Posters & Print',
  '04. Motion Graphics',
  '05. Video Editing',
  '06. Photography',
  '07. Creative Direction',
  '08. Illustration',
  '09. Packaging',
];
const BUDGETS = [
  'Under ₹25,000',
  '₹25,000 – ₹75,000',
  '₹75,000 – ₹2,00,000',
  '₹2,00,000+',
  'Not sure yet',
];
const TIMELINES = [
  'Urgent / 1–10 Days Rush',
  'Standard / 2–3 Weeks',
  'Flexible / 1 Month+',
  'Long-term Partnership',
];

export default function Contact() {
  const [timeline, setTimeline] = useState(TIMELINES[1]);

  const [status, setStatus] = useState('idle'); // idle | sending | sent | error

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('_honey')) return; // bots fill the hidden field
    if ([EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY].some((k) => k.startsWith('YOUR_'))) {
      console.error('Contact form: set the NEXT_PUBLIC_EMAILJS_* keys in .env.local, then restart the dev server.');
      setStatus('config');
      return;
    }
    setStatus('sending');
    try {
      // EmailJS REST API: no extra npm package needed
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            name: f.get('name'),
            reach: f.get('reach'),
            service: f.get('service'),
            budget: f.get('budget'),
            timeline,
            details: f.get('details'),
          },
        }),
      });
      if (!res.ok) throw new Error((await res.text().catch(() => '')) || 'send failed');
      form.reset();
      setTimeline(TIMELINES[1]);
      setStatus('sent');
    } catch (err) {
      console.error('Contact form:', err && err.message);
      setStatus('error');
    }
  };

  return (
    <section className="contact" id="contact" aria-labelledby="contactTitle">
      <div className="contact-head">
        <span className="contact-pill">Questions &amp; enquiry</span>
        <h2 id="contactTitle">Book your project</h2>
        <p>
          Outline your project scope and chosen service. Noqeva Designz replies to project briefs
          quickly. You can also call or chat directly on WhatsApp at{' '}
          <a href={'tel:' + PHONE_TEL}>{PHONE_DISPLAY}</a>, or follow our work on{' '}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram {INSTAGRAM_HANDLE}</a>.
        </p>
        <p className="contact-tags">Posters · Motion · Video Editing · Branding · Photography · Logo</p>
      </div>

      <form className="cform" onSubmit={submit}>
        <input type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
        <div className="cgrid">
          <label className="cf">
            <span>Client name &amp; company *</span>
            <input name="name" required autoComplete="name" placeholder="e.g. Your name / Your studio" />
          </label>
          <label className="cf">
            <span>Email / direct phone *</span>
            <input name="reach" required autoComplete="email" placeholder="you@studio.com or +91 …" />
          </label>
          <label className="cf">
            <span>Service needed *</span>
            <select name="service" required defaultValue={SERVICES[0]}>
              {SERVICES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="cf">
            <span>Estimated budget *</span>
            <select name="budget" required defaultValue={BUDGETS[1]}>
              {BUDGETS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="cf radios">
          <legend>Project timeline / urgency *</legend>
          <div className="rgrid">
            {TIMELINES.map((t) => (
              <label key={t} className={'rad' + (timeline === t ? ' on' : '')}>
                <input type="radio" name="timeline" value={t} checked={timeline === t} onChange={() => setTimeline(t)} />
                <i aria-hidden="true" />
                {t}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="cf">
          <span>Project details &amp; creative vision *</span>
          <textarea name="details" required rows={5} placeholder="Project objectives, target audience, reference links and expected deliverables…" />
        </label>

        <div className="cfoot">
          <p>
            Need immediate answers? Call or WhatsApp{' '}
            <a href={'tel:' + PHONE_TEL}>{PHONE_DISPLAY}</a>
            {' '}· <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram</a>
          </p>
          <button className="csubmit" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending…' : 'Submit brief'} <span aria-hidden="true">➤</span>
          </button>
        </div>
        <p className={'cnote ' + status} role="status" aria-live="polite">
          {status === 'sent' && 'Thank you! Your brief has been sent. We will get back to you shortly.'}
          {status === 'config' && 'Setup needed: add the NEXT_PUBLIC_EMAILJS_* keys in .env.local and restart the site.'}
          {status === 'error' && (<>Could not send right now. Please try again, or message us on{' '}
            <a href={'https://wa.me/' + WA_NUMBER} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</>)}
        </p>
      </form>
    </section>
  );
}
