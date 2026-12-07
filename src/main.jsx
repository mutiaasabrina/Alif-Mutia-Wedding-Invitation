import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, CalendarDays, Check, Copy, MapPin, Send } from 'lucide-react';
import './styles.css';
import exoInstrumental from './EXO-For-Life-Instrumental.mp3';
import weddingVideo from './videoplayback.mp4';
import invitationDove from './MutiaAlif-assets/dove-invitation.png';
import gardenMobile from './MutiaAlif-assets/wonderland-garden-mobile.png';
import storyOne from './MutiaAlif-assets/generated-6.png';
import storyTwo from './MutiaAlif-assets/generated-10.png';
import storyThree from './MutiaAlif-assets/generated-7.png';
import storyFour from './MutiaAlif-assets/generated-5.png';
import storyFive from './MutiaAlif-assets/generated-8.png';
import storySix from './MutiaAlif-assets/generated-9.png';
import gardenWide from './MutiaAlif-assets/wonderland-garden-wide.png';
import rabbitHop from './MutiaAlif-assets/rabbit-hop-cutout.png';
import footerRabbitOne from './MutiaAlif-assets/footer-rabbit-hopping-right.png';
import footerRabbitTwo from './MutiaAlif-assets/footer-rabbit-resting.png';
import footerRabbitThree from './MutiaAlif-assets/footer-rabbit-hopping-left.png';
import coupleCutout from './MutiaAlif-assets/couple-cutout.png';
import brideCutout from './MutiaAlif-assets/bride-cutout.png';
import groomCutout from './MutiaAlif-assets/groom-cutout.png';

const weddingDate = new Date('2027-04-18T08:00:00+07:00');
const musicSource = exoInstrumental;
const galleryImages = [
  { src: storyOne, alt: 'Mutia and Alif walking through an enchanted garden' },
  { src: storyTwo, alt: 'Mutia and Alif enjoying tea in the garden' },
  { src: storyThree, alt: 'Mutia and Alif in a flower garden' },
  { src: storyFour, alt: 'Mutia and Alif beneath a floral archway' },
  { src: storyFive, alt: 'Mutia and Alif beneath the Wonderland night sky' },
  { src: storySix, alt: 'Mutia and Alif in a garden with a magical door' },
];


function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.unobserve(entry.target); }
    }, { threshold: 0.12 });
    if (ref.current) { observer.observe(ref.current); setReady(true); }
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${ready ? 'reveal-ready' : ''} ${visible ? 'is-visible' : ''} ${className}`} style={{ '--reveal-delay': `${delay}ms` }} onFocusCapture={() => setVisible(true)}>{children}</div>;
}

function Countdown() {
  const [left, setLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const tick = () => {
      const gap = Math.max(0, weddingDate.getTime() - Date.now());
      setLeft({ days: Math.floor(gap / 86400000), hours: Math.floor((gap / 3600000) % 24), minutes: Math.floor((gap / 60000) % 60), seconds: Math.floor((gap / 1000) % 60) });
    };
    tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer);
  }, []);
  const labels = { days: 'DAYS', hours: 'HOURS', minutes: 'MINUTES', seconds: 'SECONDS' };
  return <div className="countdown">{Object.entries(left).map(([unit, value]) => <div className="count-item" key={unit}><strong>{String(value).padStart(2, '0')}</strong><span>{labels[unit]}</span></div>)}</div>;
}

function Butterfly({ className }) {
  return <svg className={`butterfly ${className}`} viewBox="0 0 48 40" aria-hidden="true" focusable="false"><path className="butterfly-wing wing-left" d="M23 18C16 4 3 3 4 13c.4 5 7 8 16 9-8 0-14 5-11 10 3 5 11 1 15-8Z"/><path className="butterfly-wing wing-right" d="M25 18C32 4 45 3 44 13c-.4 5-7 8-16 9 8 0 14 5 11 10-3 5-11 1-15-8Z"/><path className="butterfly-body" d="M24 15c-2 5-2 12 0 17m-1-16-4-5m5 5 4-5"/></svg>;
}

function getOrCreateDeviceId() {
  const storageKey = 'mutia-alif-invitation-device';
  let id = window.localStorage.getItem(storageKey);
  if (!id) {
    id = window.crypto.randomUUID();
    window.localStorage.setItem(storageKey, id);
  }
  return id;
}

function App() {
  const [opening, setOpening] = useState(false);
  const [entered, setEntered] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [musicHint, setMusicHint] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [attendance, setAttendance] = useState('');
  const [closingActive, setClosingActive] = useState(false);
  const [butterflySection, setButterflySection] = useState('wonderland');
  const [inviteToken] = useState(() => new URLSearchParams(window.location.search).get('invite') || '');
  const [inviteStatus, setInviteStatus] = useState('checking');
  const [guestName, setGuestName] = useState('Dear Guest');
  const [activationOpen, setActivationOpen] = useState(false);
  const [activationPin, setActivationPin] = useState('');
  const [activationMessage, setActivationMessage] = useState('');
  const musicRef = useRef(null);
  const closingRef = useRef(null);

  useEffect(() => {
    if (!inviteToken) { setInviteStatus('missing'); return; }
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/invite-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: inviteToken, deviceId: getOrCreateDeviceId() }),
        });
        const result = await response.json();
        if (cancelled) return;
        setInviteStatus(result.status || 'service_unavailable');
        if (result.guestName) setGuestName(result.guestName);
      } catch {
        if (!cancelled) setInviteStatus('service_unavailable');
      }
    })();
    return () => { cancelled = true; };
  }, [inviteToken]);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', !entered);
    return () => document.body.classList.remove('no-scroll');
  }, [entered]);

  useEffect(() => {
    const node = closingRef.current;
    if (!node || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setClosingActive(true); observer.disconnect(); }
    }, { threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!entered || !('IntersectionObserver' in window)) return;
    const sections = document.querySelectorAll('#wonderland, #welcome, #event, #gallery, #rsvp, .gift, footer.closing');
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setButterflySection(visible.target.id || (visible.target.classList.contains('gift') ? 'gift' : 'closing'));
    }, { rootMargin: '-28% 0px -38% 0px', threshold: [0, 0.15, 0.35, 0.6] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [entered]);

  const activateInvitation = async (event) => {
    event.preventDefault();
    setActivationMessage('');
    try {
      const response = await fetch('/api/invite-activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: inviteToken, pin: activationPin, deviceId: getOrCreateDeviceId() }),
      });
      const result = await response.json();
      if (!response.ok) {
        const messages = {
          wrong_pin: 'That PIN does not match. Check the message and try again.',
          temporarily_locked: 'Too many attempts. Please wait 15 minutes before trying again.',
          locked: 'This invitation has already been activated on another device.',
          invalid: 'This invitation link is invalid. Please ask us for a new link.',
        };
        setActivationMessage(messages[result.status] || 'We could not verify this invitation. Please try again later.');
        if (result.status === 'locked') setInviteStatus('locked');
        return;
      }
      setGuestName(result.guestName);
      setInviteStatus('active');
      setActivationPin('');
      setActivationOpen(false);
    } catch {
      setActivationMessage('We could not connect to verify your invitation. Please try again.');
    }
  };

  const beginEntry = () => {
    if (inviteStatus === 'needs_activation') { setActivationOpen(true); return; }
    if (inviteStatus !== 'active') return;
    if (opening || entered) return;
    setOpening(true);
    if (musicSource && musicRef.current) musicRef.current.play().then(() => setMusicOn(true)).catch(() => setMusicOn(false));
    window.setTimeout(() => {
      setEntered(true);
      setOpening(false);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(() => document.getElementById('wonderland')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }), 100);
    }, 1450);
  };

  const toggleMusic = async () => {
    if (!musicSource || !musicRef.current) { setMusicHint(true); window.setTimeout(() => setMusicHint(false), 4500); return; }
    if (musicOn) { musicRef.current.pause(); setMusicOn(false); return; }
    try { await musicRef.current.play(); setMusicOn(true); setMusicHint(false); } catch { setMusicHint(true); }
  };
  const copyAccount = async () => {
    try { await navigator.clipboard.writeText('1234567890'); setCopied(true); setTimeout(() => setCopied(false), 2200); }
    catch { setCopied(false); }
  };
  const saveDate = () => {
    const ics = ['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','DTSTART:20270418T010000Z','DTEND:20270418T070000Z','SUMMARY:Wedding of Mutia & Alif','LOCATION:The White Venue, Medan','END:VEVENT','END:VCALENDAR'].join('\r\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); link.download = 'Mutia-Alif.ics'; link.click(); URL.revokeObjectURL(link.href);
  };

  const letterCopy = {
    active: ['YOU ARE INVITED', `Dear ${guestName}`, 'Open the Letter'],
    needs_activation: ['A PRIVATE NOTE FOR', `Dear ${guestName}`, 'Enter your PIN to open'],
    checking: ['CHECKING INVITATION', 'One moment…', 'Please wait'],
    locked: ['INVITATION ALREADY USED', 'Contact the couple', 'This link is locked'],
    invalid: ['INVALID INVITATION LINK', 'Ask us for a new link', 'This link cannot be opened'],
    missing: ['PRIVATE INVITATION', 'Use your personal link', 'This invitation is private'],
    service_unavailable: ['UNABLE TO VERIFY', 'Please reload the page', 'Try again after reload'],
  }[inviteStatus] || ['PRIVATE INVITATION', 'Please wait…', ''];

  return <main className="storybook">
    <section className={`intro-screen ${opening ? 'is-opening' : ''} ${entered ? 'is-entered' : ''}`} aria-label="Wedding invitation for Mutia and Alif">
      <picture className="intro-garden"><source media="(max-width: 650px)" srcSet={gardenMobile}/><img src={gardenWide} alt="An enchanted garden with a winding path and a little door"/></picture>
      <div className="intro-vignette"/>
      <div className="intro-fireflies" aria-hidden="true"><i>✦</i><i>✧</i><i>❀</i><i>✦</i><i>✧</i></div>
      <div className={`messenger-flight ${opening ? 'takeoff' : ''}`}>
        <div className="messenger-float">
          <img className="messenger-art" src={invitationDove} alt="A white dove carrying an invitation"/>
          <button className="invitation-letter" onClick={beginEntry} disabled={opening || entered || !['active', 'needs_activation'].includes(inviteStatus)} aria-label={inviteStatus === 'active' ? `Open the letter addressed to ${guestName}` : letterCopy[1]}>
            <span>{letterCopy[0]}</span><strong>{letterCopy[1]}</strong><small>{letterCopy[2]} {inviteStatus === 'active' && <ArrowUpRight size={10}/>}</small>
          </button>
        </div>
      </div>
      {activationOpen && <div className="activation-overlay"><form className="activation-card" onSubmit={activateInvitation} aria-labelledby="activation-title"><button className="activation-close" type="button" onClick={() => { setActivationOpen(false); setActivationMessage(''); }} aria-label="Close PIN form">×</button><span className="eyebrow">A PRIVATE NOTE FOR YOU</span><h2 id="activation-title">Unlock your invitation</h2><p>Enter the six-digit PIN sent with your personal invitation.</p><label htmlFor="invitation-pin">Invitation PIN</label><input id="invitation-pin" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={activationPin} onChange={(event) => setActivationPin(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" required autoFocus/><button className="activation-submit" type="submit" disabled={activationPin.length !== 6}>Unlock my letter</button>{activationMessage && <p className="activation-message" role="alert">{activationMessage}</p>}</form></div>}
      <div className="portal-flash" aria-hidden="true"/>
      <span className="screen-reader-only">{inviteStatus === 'active' ? `You are invited, ${guestName}. Open the letter to enter Mutia and Alif’s wedding invitation.` : 'This is a private wedding invitation. Use your personal link and invitation PIN.'}</span>
    </section>

    <div className={`invitation-world ${entered ? 'is-visible' : ''}`} aria-hidden={!entered}><div className="butterfly-cloud" data-section={butterflySection} aria-hidden="true"><Butterfly className="butterfly-one"/><Butterfly className="butterfly-two"/><Butterfly className="butterfly-three"/></div>
      <section className="wonderland-hero" id="wonderland">
        <picture className="wonderland-backdrop"><source media="(max-width: 650px)" srcSet={gardenMobile}/><img src={gardenWide} alt="A flower-filled garden with lanterns and a magical door"/></picture>
        <div className="wonderland-shade"/>
        <div className="world-fireflies" aria-hidden="true"><i>✦</i><i>✧</i><i>❀</i><i>✦</i><i>✧</i></div><div className="falling-leaves" aria-hidden="true"><i>🍃</i><i>🍂</i><i>🍃</i><i>🍂</i><i>🍃</i></div>
        <div className="world-title"><span>WELCOME TO OUR WONDERLAND</span><h1>Mutia <i>&</i> Alif</h1><p>A whimsical beginning to our forever</p><a href="#welcome" aria-label="Scroll to the invitation details"><ArrowDown size={16}/></a></div>
        <div className="character-stage" aria-hidden="true"><img className="couple-cutout" src={coupleCutout} alt=""/><img className="rabbit-hopper" src={rabbitHop} alt=""/></div>
        {musicSource && <audio ref={musicRef} src={musicSource} loop preload="none"/>}
        <div className="music-control-wrap"><button className={`music-control ${musicOn ? 'is-playing' : ''}`} onClick={toggleMusic} aria-label={musicSource ? (musicOn ? 'Pause background music' : 'Play background music') : 'Add a music file'} title="Play or pause the music"><span className="vinyl-player" aria-hidden="true"><i className="vinyl-disc"><b>✦</b></i><i className="vinyl-arm"/></span><span className="screen-reader-only">{musicOn ? 'Pause music' : 'Play music'}</span></button>{musicHint && <p className="music-hint" role="status">Background music: EXO – For Life (Instrumental).</p>}</div>
      </section>

      <section className="welcome section-pad wonderland-frame" id="welcome"><div className="quote-mark">“</div><blockquote>Among His signs is that He created for you spouses from among yourselves, so you may find comfort in one another. He placed affection and mercy between you. Surely in this are signs for people who reflect.</blockquote><cite>Qur’an Ar-Rum:21</cite><span className="eyebrow invitation-eyebrow">✧ &nbsp; WITH GREAT JOY &nbsp; ✧</span><p className="invitation-line">We joyfully invite you to celebrate our wedding day with us.</p><div className="welcome-flourish">✧ &nbsp; ❀ &nbsp; ✧</div><div className="couple-intro"><article className="partner-card bride-card"><img src={brideCutout} alt="Illustration of the bride, Mutia"/><div><h2>Mutia Ayu Sabrina</h2><p>Eldest daughter of<br/>Mr. [Father's Name] & Mrs. [Mother's Name]</p></div></article><span className="couple-ampersand" aria-hidden="true">&</span><article className="partner-card groom-card"><img src={groomCutout} alt="Illustration of the groom, Alif"/><div><h2>Muhammad Alif Fahrizal</h2><p>Eldest son of<br/>Mr. [Father's Name] & Mrs. [Mother's Name]</p></div></article></div><div className="count-area"><span className="count-caption">COUNTING DOWN TO OUR BIG DAY</span><Countdown/></div><button className="calendar-button" onClick={saveDate}><CalendarDays size={15}/> Save the date <ArrowUpRight size={13}/></button></section>

      

      <section className="event section-pad wonderland-frame" id="event"><span className="eyebrow">SAVE THE DATE</span><h2>The day we have been waiting for</h2><p className="event-location">THE WHITE VENUE &nbsp;·&nbsp; MEDAN</p><div className="event-cards"><Reveal className="event-card"><div className="event-icon">☀</div><span className="eyebrow">WEDDING CEREMONY</span><h3>Ceremony</h3><p className="event-time">8:00 AM</p><p>Sunday, April 18, 2027</p></Reveal><Reveal className="event-card" delay={100}><div className="event-icon">✦</div><span className="eyebrow">RECEPTION</span><h3>Reception</h3><p className="event-time">11:00 AM</p><p>Sunday, April 18, 2027</p></Reveal></div><a className="map-button" href="https://maps.app.goo.gl/tASafzwNn8RST2x76" target="_blank" rel="noreferrer"><MapPin size={15}/> View map <ArrowUpRight size={13}/></a></section>

      <section className="gallery section-pad wonderland-frame" id="gallery"><span className="eyebrow">A FEW MEMORIES</span><h2>Our Gallery</h2><p className="section-intro">A glimpse into our story.</p><div className="gallery-video-frame"><div className="video-screen"><video className="gallery-video" controls playsInline preload="metadata" poster={storyTwo} aria-label="A video of Mutia and Alif"><source src={weddingVideo} type="video/mp4"/>Your browser does not support video playback.</video></div><span className="video-frame-caption">✧ &nbsp; OUR LITTLE FILM &nbsp; ✧</span></div><div className="gallery-carousel" role="region" aria-label="Illustrated gallery of Mutia and Alif" tabIndex={0}><div className="gallery-track">{[...galleryImages, ...galleryImages].map((item, index) => <figure className="gallery-slide" key={`${index}-${item.src}`} aria-hidden={index >= galleryImages.length}><img src={item.src} alt={index >= galleryImages.length ? "" : item.alt}/><figcaption>✧</figcaption></figure>)}</div></div></section>

      <section className="rsvp section-pad wonderland-frame" id="rsvp"><span className="eyebrow">A LITTLE NOTE FOR US</span><h2>Kindly RSVP</h2><p className="section-intro">Please respond by April 1, 2027.</p><Reveal className="rsvp-reveal"><form className="rsvp-form" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}><label>Name<input required placeholder="Full name"/></label><label>Number of guests<select defaultValue=""><option value="" disabled>Select the number of guests</option><option>1 guest</option><option>2 guests</option><option>3 guests</option></select></label><label>Will you attend?<select value={attendance} onChange={(event) => setAttendance(event.target.value)} required><option value="" disabled>Please choose an option</option><option>Joyfully accepts</option><option>Regretfully declines</option></select></label><label>Wishes & prayers<textarea rows="2" placeholder="Leave a heartfelt message…"/></label><button className="send-button" type="submit">{submitted ? <>Response sent <Check size={15}/></> : <>Send your response <Send size={14}/></>}</button>{submitted && <p className="form-success">Thank you for sending your warm wishes ♡</p>}</form></Reveal></section>

      <section className="gift section-pad wonderland-frame"><span className="eyebrow">A TOKEN OF LOVE</span><h2>A little gift</h2><p className="gift-copy">Your prayers and presence are the greatest gifts.<br/>If you wish to share a token of love:</p><Reveal className="gift-reveal"><div className="bank-card"><span className="bank-name">✧ &nbsp; BCA &nbsp; ✧</span><strong>123 456 7890</strong><span className="account-owner">Account holder: Mutia Ayu</span><button onClick={copyAccount}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? 'Copied' : 'Copy account number'}</button></div></Reveal></section>

      <footer ref={closingRef} className={`closing ${closingActive ? 'is-active' : ''}`}><picture><source media="(max-width: 650px)" srcSet={gardenMobile}/><img src={gardenWide} alt="The quiet enchanted garden as three little rabbits hop along the path"/></picture><div className="closing-wash"/><div className="closing-leaves" aria-hidden="true"><i>🍃</i><i>🍂</i><i>🍃</i><i>🍂</i><i>🍃</i><i>🍂</i></div><div className="closing-rabbit-stage" aria-hidden="true"><img className="footer-rabbit rabbit-one" src={footerRabbitOne} alt=""/><img className="footer-rabbit rabbit-two" src={footerRabbitTwo} alt=""/><img className="footer-rabbit rabbit-three" src={footerRabbitThree} alt=""/></div><div className="closing-copy"><span className="closing-ornament">✦ &nbsp; ☾ &nbsp; ✧</span><blockquote className="closing-verse"><span className="verse-arabic" lang="ar" dir="rtl">وَالَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا</span><span className="verse-translation">“Our Lord! Bless us with pious spouses and offspring who will be the joy of our hearts, and make us models for the righteous.”</span><cite>Qur'an Al-Furqan:74</cite></blockquote><p>Mutia <i>&</i> Alif</p><a href="#wonderland">BACK TO TOP ↑</a></div></footer>
    </div>
  </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
