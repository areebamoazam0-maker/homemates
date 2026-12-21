import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

const BRAND = 'ApartMates';
const cfg = window.HM_CONFIG || {};
const sb = createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true } });
const root = document.getElementById('app');
// Each route gets its own container, so a slow page that finishes late draws into a detached
// element instead of over the page the user has moved on to.
let current = document.createElement('div');
root.replaceChildren(current);
const view = () => current;
const nav = document.getElementById('nav');
const tabbar = document.getElementById('tabbar');

// ---------- helpers ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => `${Number(n || 0).toLocaleString('fr-FR')} €`;
const fmtDate = (d) => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Now';
const RHYTHM = { early: 'Early bird', between: 'In between', night: 'Night owl' };
const RHYTHM_ICON = { early: 'sun', between: 'sunrise', night: 'moon' };
const TIDY = ['', 'Relaxed', 'Easygoing', 'Average', 'Tidy', 'Spotless'];
const GUESTS = ['', 'Rarely', 'Sometimes', 'Monthly', 'Weekly', 'Often'];
const CITIES = ['Cergy', 'Paris'];
const BUDGETS = [500, 600, 700, 800, 1000];
const PHOTOS = [
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1000&q=70&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1000&q=70&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1000&q=70&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1000&q=70&auto=format&fit=crop',
];
const photoFor = (l) => (l.photo_url && l.photo_url.startsWith('https://')) ? l.photo_url : PHOTOS[(l.id || '').charCodeAt(0) % PHOTOS.length || 0];
const band = (s) => s >= 75 ? 'hi' : s >= 55 ? 'mid' : 'lo';
const bandColor = (s) => s >= 75 ? 'var(--ok)' : s >= 55 ? '#C98A1B' : 'var(--bad)';
const matchWord = (s) => s >= 75 ? 'Great match' : s >= 55 ? 'Good match' : 'Low match';
const plural = (n, w) => `${n} ${n === 1 ? w : w === 'person' ? 'people' : /(ch|sh|s|x)$/.test(w) ? w + 'es' : w + 's'}`;

const ICONS = {
  pin: '<path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  bed: '<path d="M3 18V8m18 10v-5a3 3 0 0 0-3-3H9v5M3 15h18"/><circle cx="6" cy="12" r="1.6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  size: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  sofa: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M6 18v2M18 18v2"/>',
  euro: '<path d="M18 7.5a7 7 0 1 0 0 9M4 10h10M4 14h10"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  home: '<path d="M3 11l9-7.5 9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
  inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5.5 5h13L21 13v6H3v-6z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  quiz: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  sunrise: '<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 3.5v4M4.8 10.8l1.4 1.4M19.2 10.8l-1.4 1.4M9.5 5.8 12 3.5l2.5 2.3"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chat: '<path d="M4 5h16v11H9.5L5 20v-4H4z"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  smoke: '<path d="M3 15h13v3H3zM18.5 15v3M21 15v3M18 11.5c0-2 2.2-2 2.2-4"/>',
  nosmoke: '<path d="M3 15h13v3H3zM18.5 15v3M21 15v3"/><path d="M3 4l18 18"/>',
  party: '<path d="M4 20l4.5-12L16 15.5z"/><path d="M14 4v2M19 9h2M17 6l1.5-1.5M12.5 9.5 18 4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  door: '<path d="M6 21V4h12v17M3 21h18"/><circle cx="14.5" cy="12.5" r=".9"/>',
};
const ico = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

function toast(msg, icon = 'check') {
  const t = document.getElementById('toast');
  t.innerHTML = `${ico(icon)}<span>${esc(msg)}</span>`; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2800);
}
function go(path) { location.hash = '#' + path; }
function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
function friendly(err) {
  const m = (err && (err.message || err.error_description)) || String(err);
  if (/Invalid login credentials/i.test(m)) return 'Wrong email or password.';
  if (/already registered|already been registered/i.test(m)) return 'This email already has an account. Log in instead.';
  if (/Password should be/i.test(m)) return 'Password must be at least 8 characters.';
  if (/duplicate key/i.test(m)) return 'You already applied to this room.';
  if (/Email not confirmed/i.test(m)) return 'Please confirm your email first.';
  if (/valid email|invalid format/i.test(m)) return 'Please enter a valid email address.';
  return m;
}

// ---------- session state ----------
const state = { user: null, profile: null, lifestyle: null };
async function loadMe() {
  // Load everything first, then switch state in one step so no page sees a half-loaded user.
  const { data: { session } } = await sb.auth.getSession();
  const user = session?.user || null;
  let profile = null, lifestyle = null;
  if (user) {
    const [p, l] = await Promise.all([
      sb.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      sb.from('lifestyle').select('*').eq('user_id', user.id).maybeSingle(),
    ]);
    profile = p.data; lifestyle = l.data;
  }
  Object.assign(state, { user, profile, lifestyle });
}
const isLandlord = () => state.profile?.role === 'landlord';
const isTenant = () => state.profile?.role === 'tenant';
const initial = () => esc((state.profile?.first_name || '?')[0].toUpperCase());

function renderNav(active) {
  const a = (href, label, key, icon, cls = '') => `<a href="#${href}" class="${cls} ${active === key ? 'on' : ''}" ${active === key ? 'aria-current="page"' : ''}>${icon ? ico(icon) : ''}${label}</a>`;
  const signed = !!state.user && !!state.profile;
  document.body.classList.toggle('signed', signed);
  const fl = document.querySelector('.foot-links');
  if (fl) fl.innerHTML = signed
    ? `<a href="#/flats">Browse rooms</a><a href="${isLandlord() ? '#/landlord' : '#/me'}">${isLandlord() ? 'Dashboard' : 'My applications'}</a><a href="#/logout">Log out</a>`
    : `<a href="#/flats">Browse rooms</a><a href="#/login?role=landlord&mode=signup">List a room</a><a href="#/login">Log in</a>`;
  if (!signed) {
    nav.innerHTML = a('/flats', 'Browse rooms', 'flats', '', 'hide-sm') + a('/login?role=landlord&mode=signup', 'For landlords', 'll', '', 'hide-sm') + `<a href="#/login" class="btn btn-main">Log in</a>`;
    tabbar.innerHTML = '';
    return;
  }
  const tab = (href, label, key, icon) => `<a href="#${href}" class="${active === key ? 'on' : ''}" ${active === key ? 'aria-current="page"' : ''}>${ico(icon)}<span>${label}</span></a>`;
  if (isLandlord()) {
    nav.innerHTML = a('/landlord', 'Dashboard', 'landlord', '', 'hide-sm') + a('/landlord/new', 'New room', 'new', '', 'hide-sm') + a('/flats', 'Browse rooms', 'flats', '', 'hide-sm')
      + `<a href="#/landlord" class="me-link" title="${esc(state.profile.first_name)}"><span class="hide-sm">${esc(state.profile.first_name)}</span><span class="avatar">${initial()}</span></a>`;
    tabbar.innerHTML = tab('/landlord', 'Dashboard', 'landlord', 'home') + tab('/landlord/new', 'New room', 'new', 'plus') + tab('/flats', 'Rooms', 'flats', 'search') + tab('/logout', 'Log out', 'out', 'out');
  } else {
    nav.innerHTML = a('/flats', 'Rooms', 'flats', '', 'hide-sm') + a('/me', 'Applications', 'me', '', 'hide-sm') + a('/quiz', 'My answers', 'quiz', '', 'hide-sm')
      + `<a href="#/me" class="me-link" title="${esc(state.profile.first_name)}"><span class="hide-sm">${esc(state.profile.first_name)}</span><span class="avatar">${initial()}</span></a>`;
    tabbar.innerHTML = tab('/flats', 'Rooms', 'flats', 'search') + tab('/me', 'Applications', 'me', 'inbox') + tab('/quiz', 'My answers', 'quiz', 'quiz') + tab('/logout', 'Log out', 'out', 'out');
  }
}

// ---------- building blocks ----------
function matchPill(score, locked) {
  if (locked) return `<span class="mpill lock" aria-label="Log in to see your match"><b>${ico('lock')}</b>See your match</span>`;
  if (score == null) return '';
  return `<span class="mpill ${band(score)}" aria-label="${score} percent match"><b>${score}%</b>${matchWord(score)}</span>`;
}
function listingCard(l, score, count, locked) {
  const total = (l.rent || 0) + (l.charges || 0);
  return `<a class="listing" href="#/flat/${esc(l.id)}">
    <div class="ph" style="background-image:url('${esc(photoFor(l))}')">${l.demo ? '<span class="tag tag-demo">Demo listing</span>' : ''}${matchPill(score, locked)}</div>
    <div class="lbody">
      <h3>${esc(l.title)}</h3>
      <div class="lloc">${ico('pin')}${esc(l.district)}, ${esc(l.city)}</div>
      <div class="chips">
        <span class="chip">${ico('users')}${count ? plural(count, 'flatmate') : 'No flatmates yet'}</span>
        <span class="chip">${ico('bed')}${plural(l.rooms_free, 'room')} free</span>
        <span class="chip">${ico('cal')}${l.available_from ? fmtDate(l.available_from) : 'Now'}</span>
      </div>
      <div class="lfoot"><div class="price">${eur(total)}<small>per month, bills included</small></div><span class="soft">${ico('right')}</span></div>
    </div></a>`;
}
function whyChips(me, m) {
  const out = [];
  const td = Math.abs(me.tidiness - m.tidiness);
  out.push([td === 0 ? 'Same tidiness' : td === 1 ? 'Similar tidiness' : 'Different tidiness', td <= 1]);
  out.push([me.rhythm === m.rhythm ? (m.rhythm === 'between' ? 'Same rhythm' : `Both ${RHYTHM[m.rhythm].toLowerCase()}s`) : RHYTHM[m.rhythm], me.rhythm === m.rhythm]);
  const gd = Math.abs(me.guests - m.guests);
  out.push([gd <= 1 ? 'Similar about guests' : 'Different about guests', gd <= 1]);
  if (me.smoker !== m.smoker) out.push([m.smoker ? 'Smoker' : 'Non smoker', false]);
  return `<div class="why">${out.map(([t, g]) => `<span class="chip ${g ? 'good' : 'diff'}">${g ? ico('check') : ''}${esc(t)}</span>`).join('')}</div>`;
}
const statusTag = (s) => `<span class="tag ${s === 'accepted' ? 'tag-ok' : s === 'declined' ? 'tag-bad' : 'tag-mid'}">${s === 'sent' ? 'Waiting for reply' : s === 'accepted' ? 'Accepted' : 'Declined'}</span>`;
const emptyBox = (icon, title, text, cta = '') => `<div class="card empty"><div class="ico">${ico(icon)}</div><h3>${title}</h3><p class="muted">${text}</p>${cta}</div>`;

// ---------- landing ----------
async function pageLanding() {
  const app = view();
  renderNav('home');
  const signedTenant = isTenant() && state.lifestyle;
  app.innerHTML = `
  <section class="hero">
    <div>
      <span class="eyebrow"><i></i>Now matching in Cergy · Paris from May 2027</span>
      <h1>Find the flat.<br>Meet the <em>flatmates.</em></h1>
      <p class="slogan">Match. Choose. Belong.</p>
      <p class="lead">Every room on ${BRAND} shows who already lives there and how well you would get along. Answer 8 quick questions, then apply only where you fit.</p>
      <form class="search" id="hs" role="search" aria-label="Search rooms">
        <div class="sf"><label for="hc">City</label><select id="hc" name="city">${CITIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
        <div class="sf"><label for="hb">Max budget</label><select id="hb" name="max"><option value="">Any budget</option>${BUDGETS.map((b) => `<option value="${b}" ${b === 600 ? 'selected' : ''}>Up to ${eur(b)}</option>`).join('')}</select></div>
        <button class="btn btn-main" type="submit">${ico('search')}Find rooms</button>
      </form>
      <div class="sub-cta">
        ${signedTenant ? `<a href="#/me">${ico('inbox')}My applications</a>` : `<a href="#/login?role=tenant&mode=signup">${ico('sparkle')}Get my matches, free</a>`}
        <a href="#/login?role=landlord&mode=signup" class="muted">${ico('door')}I have a room to fill</a>
      </div>
    </div>
    <div class="preview" aria-label="Example of a room on ${BRAND}">
      <div class="polaroid">
        <div class="pimg" style="background-image:url('${PHOTOS[0]}')"></div>
        <h3>Bright room near ESSEC</h3>
        <p class="pmeta">Grand Centre, Cergy · 520 € bills included</p>
      </div>
      <div class="float-score"><div class="ring" style="--p:79;--c:var(--ok);width:54px;height:54px"><b style="width:42px;height:42px;font-size:1rem">79</b></div><div><b>79%</b><div class="soft" style="font-size:.8rem;font-weight:700">Great match</div></div></div>
      <div class="float-mates">
        <div class="mate" style="border:0;padding:0 0 10px"><div class="av">I</div><div><b>Inès, 22</b><div class="why"><span class="chip good">${ico('check')}Same tidiness</span><span class="chip good">${ico('check')}Both early birds</span></div></div><span class="pct hi">92%</span></div>
        <div class="mate" style="padding-bottom:0"><div class="av navy">T</div><div><b>Tom, 24</b><div class="why"><span class="chip good">${ico('check')}Similar tidiness</span><span class="chip diff">In between</span></div></div><span class="pct mid">74%</span></div>
      </div>
    </div>
  </section>

  <div class="trust">
    <span>${ico('users')}Built from 30 interviews with students and landlords</span>
    <span>${ico('shield')}Your answers stay private</span>
    <span>${ico('heart')}Free during the pilot</span>
  </div>

  <section class="section">
    <div class="section-head"><span class="kicker">How it works</span><h2>Three steps to a flat that <em>feels like home</em></h2></div>
    <div class="steps">
      <div class="card step"><div class="num">${ico('quiz')}</div><h3>1. Match</h3><p>Answer 8 questions on how you live: tidiness, daily rhythm, guests, budget. It takes about a minute.</p></div>
      <div class="card step"><div class="num">${ico('search')}</div><h3>2. Choose</h3><p>Browse rooms sorted by your match, and see exactly why you fit with each person who lives there.</p></div>
      <div class="card step"><div class="num">${ico('door')}</div><h3>3. Belong</h3><p>Apply in one click. The landlord sees your score, never your age or gender, and makes the final call.</p></div>
    </div>
  </section>

  <section class="section">
    <div class="feature">
      <div>
        <span class="kicker">Why ${BRAND}</span>
        <h2>You choose the flat. <em>And the people.</em></h2>
        <p class="muted" style="font-size:1.08rem">On most sites you find out who you live with after you move in. Cleaning, noise and guests are where most flatshare conflicts start, so that is what we match on.</p>
      </div>
      <ul class="ticks card">
        <li>${ico('check')}<div><b>See who lives there</b><div class="muted">First name, studies or job, and lifestyle, shared with their consent.</div></div></li>
        <li>${ico('check')}<div><b>Know why you fit</b><div class="muted">A score per flatmate, with the reasons in plain words.</div></div></li>
        <li>${ico('check')}<div><b>Fair by design</b><div class="muted">No matching on age, gender, origin or religion. Ever.</div></div></li>
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="landlord-band">
      <div>
        <span class="kicker" style="color:var(--peach)">For landlords</span>
        <h2>Fill your room with someone <em style="color:var(--peach)">who fits</em></h2>
        <p>List a room for free, add who already lives there, and get applicants ranked by how well they fit the household. Fewer conflicts, less turnover. You keep the final decision.</p>
        <a class="btn btn-main" href="#/login?role=landlord&mode=signup">${ico('plus')}List a room</a>
      </div>
      <ul class="ticks">
        <li>${ico('check')}<span>Free during the pilot</span></li>
        <li>${ico('check')}<span>Applicants ranked by match</span></li>
        <li>${ico('check')}<span>Accept or decline in one tap</span></li>
      </ul>
    </div>
  </section>

  <section class="section faq">
    <span class="kicker">Questions</span><h2>Good to know</h2>
    <details><summary>Is ${BRAND} free?</summary><p>Yes. During the pilot it is free for tenants and landlords.</p></details>
    <details><summary>Who sees my answers?</summary><p>Only you. Others see a match score and a short summary such as "similar tidiness". Landlords never see your age or gender.</p></details>
    <details><summary>How is the match calculated?</summary><p>Per flatmate: tidiness, daily rhythm and guests, plus smoking. The room score weighs the average and the weakest fit, so one bad fit pulls a room down.</p></details>
    <details><summary>Where can I find rooms?</summary><p>We start in Cergy with ESSEC students in January 2027, then Paris from May 2027. The rooms shown today are demo listings while landlords join.</p></details>
  </section>

  <section class="final-cta">
    <h2>Ready to meet your <em>flatmates?</em></h2>
    <div class="sub-cta">
      <a class="btn btn-main" href="${signedTenant ? '#/flats' : '#/login?role=tenant&mode=signup'}">${signedTenant ? 'See my matches' : 'Get my matches'}${ico('right')}</a>
      <a class="btn btn-ghost" href="#/flats">Browse rooms</a>
    </div>
  </section>`;
  app.querySelector('#hs').onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    go(`/flats?city=${encodeURIComponent(f.city)}&max=${encodeURIComponent(f.max)}`);
  };
}

// ---------- login ----------
async function pageLogin(q) {
  const app = view();
  renderNav('login');
  if (state.user && state.profile) return afterLogin();
  let mode = q.get('mode') === 'signup' ? 'signup' : 'login';
  let role = q.get('role') === 'landlord' ? 'landlord' : 'tenant';
  const draw = () => {
    app.innerHTML = `<div class="auth">
      <div class="auth-side">
        <div><span class="kicker" style="color:var(--peach)">${BRAND}</span>
        <h2>${role === 'landlord' ? 'Fill your room with people who fit.' : 'Live with people who get you.'}</h2></div>
        <ul class="ticks">
          ${role === 'landlord'
            ? `<li>${ico('check')}<span>Free listing during the pilot</span></li><li>${ico('check')}<span>Applicants ranked by match</span></li><li>${ico('check')}<span>You keep the final decision</span></li>`
            : `<li>${ico('check')}<span>8 questions, about a minute</span></li><li>${ico('check')}<span>Your match on every room</span></li><li>${ico('check')}<span>Your answers stay private</span></li>`}
        </ul>
      </div>
      <div class="auth-form">
        <div class="seg" role="radiogroup" aria-label="Account" style="margin-bottom:22px">
          <label><input type="radio" name="mode" value="signup" ${mode === 'signup' ? 'checked' : ''}><span>Create account</span></label>
          <label><input type="radio" name="mode" value="login" ${mode === 'login' ? 'checked' : ''}><span>Log in</span></label>
        </div>
        <h2 style="font-size:2rem">${mode === 'signup' ? `Join ${BRAND}` : 'Welcome back'}</h2>
        <p class="muted">${mode === 'signup' ? 'It takes 30 seconds. No email confirmation needed.' : 'Log in to see your matches and applications.'}</p>
        <div id="err"></div>
        <form id="f" novalidate>
          ${mode === 'signup' ? `
          <div class="field"><span class="label">I am</span><div class="role-cards">
            <label class="opt"><input type="radio" name="role" value="tenant" ${role === 'tenant' ? 'checked' : ''}><span>${ico('search')}Looking for a room</span></label>
            <label class="opt"><input type="radio" name="role" value="landlord" ${role === 'landlord' ? 'checked' : ''}><span>${ico('door')}Renting out a room</span></label>
          </div></div>
          <div class="field"><label for="fn">First name</label><input id="fn" name="first_name" autocomplete="given-name" required maxlength="40" placeholder="Your first name"></div>` : ''}
          <div class="field"><label for="em">Email</label><input id="em" name="email" type="email" autocomplete="email" required placeholder="you@example.com"></div>
          <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" minlength="8" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" required placeholder="${mode === 'signup' ? 'At least 8 characters' : 'Your password'}"></div>
          <button class="btn btn-main btn-block" type="submit">${mode === 'signup' ? 'Create my account' : 'Log in'}${ico('right')}</button>
        </form>
        <p class="soft" style="margin:18px 0 0;font-size:.88rem">${mode === 'signup' ? 'Already have an account? Switch to Log in above.' : 'New here? Switch to Create account above.'}</p>
      </div></div>`;
    app.querySelectorAll('input[name=mode]').forEach((r) => r.onchange = () => { mode = r.value; draw(); });
    app.querySelectorAll('input[name=role]').forEach((r) => r.onchange = () => { role = r.value; const h = app.querySelector('.auth-side h2'); if (h) h.textContent = role === 'landlord' ? 'Fill your room with people who fit.' : 'Live with people who get you.'; });
    app.querySelector('#f').onsubmit = submit;
    app.querySelector(mode === 'signup' ? '#fn' : '#em')?.focus({ preventScroll: true });
  };
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const errBox = app.querySelector('#err');
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      if (!f.email?.trim()) throw new Error('Please enter your email.');
      if (mode === 'signup') {
        if (!f.first_name?.trim()) throw new Error('Please enter your first name.');
        if ((f.password || '').length < 8) throw new Error('Password must be at least 8 characters.');
        const { data, error } = await sb.auth.signUp({ email: f.email.trim(), password: f.password });
        if (error) throw error;
        if (!data.session) throw new Error('Account created. Check your email to confirm it, then log in.');
        const { error: pe } = await sb.from('profiles').insert({ id: data.user.id, first_name: f.first_name.trim(), role: f.role });
        if (pe) throw pe;
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
        if (error) throw error;
      }
      await loadMe();
      afterLogin();
    } catch (err) {
      errBox.innerHTML = `<div class="err" role="alert">${esc(friendly(err))}</div>`;
      btn.disabled = false;
    }
  }
  draw();
}

function afterLogin() {
  if (!state.profile) return go('/profile');
  if (isLandlord()) return go('/landlord');
  if (!state.lifestyle) return go('/quiz');
  go('/flats');
}

async function pageProfile() {
  const app = view();
  // Signed in but no profile row (rare): ask for first name and role.
  renderNav('');
  if (!state.user) return go('/login');
  if (state.profile) return afterLogin();
  app.innerHTML = `<div class="narrow card"><h2>One last thing</h2><form id="f">
    <div class="field"><label for="fn">First name</label><input id="fn" name="first_name" required maxlength="40"></div>
    <div class="field"><span class="label">I am</span><div class="role-cards">
      <label class="opt"><input type="radio" name="role" value="tenant" checked><span>${ico('search')}Looking for a room</span></label>
      <label class="opt"><input type="radio" name="role" value="landlord"><span>${ico('door')}Renting out a room</span></label></div></div>
    <button class="btn btn-main btn-block">Continue</button></form></div>`;
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!f.first_name?.trim()) return toast('Please enter your first name', 'user');
    const { error } = await sb.from('profiles').upsert({ id: state.user.id, first_name: f.first_name.trim(), role: f.role });
    if (error) return toast(friendly(error));
    await loadMe(); afterLogin();
  };
}

// ---------- quiz ----------
async function pageQuiz() {
  const app = view();
  renderNav('quiz');
  if (!state.user) return go('/login?role=tenant&mode=signup');
  if (!state.profile) return go('/profile');
  if (isLandlord()) return switchRolePrompt('tenant');
  const L = state.lifestyle || {};
  const five = (name, labels, val) => `<div class="opts five" style="--n:5">${[1, 2, 3, 4, 5].map((n) => `<label class="opt"><input type="radio" name="${name}" value="${n}" ${val === n ? 'checked' : ''} required><span>${n}<small>${labels[n]}</small></span></label>`).join('')}</div>`;
  const steps = [
    { title: 'About your search', intro: `Hi ${esc(state.profile.first_name)}! First, where and when are you moving?`, body: `
      <div class="q"><span class="label">Which city?</span><div class="opts" style="--n:2">${CITIES.map((c) => `<label class="opt"><input type="radio" name="city" value="${c}" ${(L.city || 'Cergy') === c ? 'checked' : ''} required><span>${ico('pin')}${c}<small>${c === 'Cergy' ? 'Pilot, Jan 2027' : 'From May 2027'}</small></span></label>`).join('')}</div></div>
      <div class="row">
        <div class="field"><label for="budget">Max budget per month</label><input id="budget" name="budget" type="number" inputmode="numeric" min="200" max="3000" step="10" value="${esc(L.budget ?? 650)}" required><div class="hint">In euros, bills included</div></div>
        <div class="field"><label for="move_in">Move-in date</label><input id="move_in" name="move_in" type="date" value="${esc(L.move_in ?? '2027-01-15')}"></div>
      </div>
      <div class="field" style="max-width:280px"><label for="age">Your age</label><input id="age" name="age" type="number" inputmode="numeric" min="18" max="35" value="${esc(L.age ?? '')}" required placeholder="18 to 35"><div class="hint">Never shown to landlords or used in the match.</div></div>` },
    { title: 'How you live', intro: 'No right or wrong answers. Be honest, it gives you better matches.', body: `
      <div class="q"><span class="label">How tidy are you?</span>${five('tidiness', TIDY, L.tidiness)}<div class="scale-ends"><span>Relaxed</span><span>Spotless</span></div></div>
      <div class="q"><span class="label">Your daily rhythm</span><div class="opts" style="--n:3">${Object.entries(RHYTHM).map(([k, v]) => `<label class="opt"><input type="radio" name="rhythm" value="${k}" ${L.rhythm === k ? 'checked' : ''} required><span>${ico(RHYTHM_ICON[k])}${v}</span></label>`).join('')}</div></div>
      <div class="q"><span class="label">How often do you have guests over?</span>${five('guests', GUESTS, L.guests)}<div class="scale-ends"><span>Rarely</span><span>Often</span></div></div>
      <div class="q"><span class="label">Do you smoke?</span><div class="opts" style="--n:2">
        <label class="opt"><input type="radio" name="smoker" value="false" ${L.smoker !== true ? 'checked' : ''}><span>${ico('nosmoke')}No</span></label>
        <label class="opt"><input type="radio" name="smoker" value="true" ${L.smoker === true ? 'checked' : ''}><span>${ico('smoke')}Yes</span></label></div></div>` },
    { title: 'Your privacy', intro: 'One last check before we show your matches.', body: `
      <div class="privacy-box">${ico('shield')}<div><b>Your answers stay private.</b><div class="muted">They are only used to calculate your match with the people in each flat. Others see a score and a short summary, never your answers. Landlords never see your age.</div></div></div>
      <label class="check"><input type="checkbox" name="consent" ${L.consent_at ? 'checked' : ''} required><span>I agree that ${BRAND} uses my answers to calculate compatibility scores.</span></label>` },
  ];
  let i = 0; const data = {};
  const draw = () => {
    app.innerHTML = `<div class="quiz">
      <div class="quiz-top"><span>Step ${i + 1} of ${steps.length}</span><span>${i === 0 ? 'About 1 minute' : i === 1 ? 'Almost there' : 'Last step'}</span></div>
      <div class="progress" role="progressbar" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${i + 1}"><i style="width:${((i + 1) / steps.length) * 100}%"></i></div>
      <div class="card">
      <h2>${steps[i].title}</h2><p class="muted">${steps[i].intro}</p><div id="err"></div>
      <form id="f" novalidate>${steps[i].body}
      <div class="quiz-nav">
        ${i > 0 ? `<button type="button" class="btn btn-ghost" id="back">${ico('left')}Back</button>` : '<span></span>'}
        <button class="btn btn-main" type="submit">${i < steps.length - 1 ? 'Next' : 'See my matches'}${ico('right')}</button></div></form></div></div>`;
    const form = app.querySelector('#f');
    // keep earlier answers when going back
    for (const [k, v] of Object.entries(data)) { const el = form.elements[k]; if (el && !(el instanceof RadioNodeList) && el.type === 'checkbox') el.checked = !!v; else if (el) el.value = v; }
    app.querySelector('#back')?.addEventListener('click', () => { Object.assign(data, Object.fromEntries(new FormData(form))); i--; draw(); window.scrollTo(0, 0); });
    form.onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const err = app.querySelector('#err');
      const missing = [...form.querySelectorAll('[required]')].some((el) => el.type === 'radio' ? !form.querySelector(`input[name="${el.name}"]:checked`) : el.type === 'checkbox' ? !el.checked : !el.value);
      if (missing) { err.innerHTML = `<div class="err" role="alert">${i === 2 ? 'Please tick the box to continue.' : 'Please answer every question on this step.'}</div>`; return; }
      if (i === 0 && (+fd.age < 18 || +fd.age > 35)) { err.innerHTML = `<div class="err" role="alert">${BRAND} is for 18 to 35 year olds.</div>`; return; }
      Object.assign(data, fd);
      if (i < steps.length - 1) { i++; draw(); window.scrollTo(0, 0); return; }
      const btn = e.submitter; if (btn) btn.disabled = true;
      const row = {
        user_id: state.user.id, age: +data.age, city: data.city, budget: +data.budget, move_in: data.move_in || null,
        tidiness: +data.tidiness, rhythm: data.rhythm, guests: +data.guests, smoker: data.smoker === 'true',
        consent_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      };
      const { error } = await sb.from('lifestyle').upsert(row);
      if (error) { err.innerHTML = `<div class="err" role="alert">${esc(friendly(error))}</div>`; if (btn) btn.disabled = false; return; }
      await loadMe(); toast('Saved. Here are your matches.', 'sparkle');
      go(`/flats?city=${encodeURIComponent(row.city)}&max=${row.budget}`);
    };
  };
  draw();
}

// ---------- rooms list ----------
async function pageFlats(q) {
  const app = view();
  renderNav('flats');
  const city = q.get('city') || '';
  const max = q.get('max') || '';
  app.innerHTML = `<div class="page-head"><div><h1>Rooms${city ? ` in ${esc(city)}` : ''}</h1></div></div><div class="grid"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`;
  let query = sb.from('listings').select('*').eq('status', 'open').order('created_at', { ascending: false });
  if (city) query = query.eq('city', city);
  const reqs = [query, sb.rpc('flatmate_counts')];
  const canScore = isTenant() && state.lifestyle;
  if (canScore) reqs.push(sb.rpc('my_scores'));
  const [ls, cs, sc] = await Promise.all(reqs);
  if (app !== view()) return;
  if (ls.error) { app.innerHTML = emptyBox('search', 'Could not load rooms', esc(ls.error.message), '<a class="btn btn-ghost" href="#/flats">Try again</a>'); return; }
  const counts = Object.fromEntries((cs.data || []).map((r) => [r.listing_id, r.n]));
  const scores = Object.fromEntries((sc?.data || []).map((r) => [r.listing_id, r.score]));
  let rows = ls.data.filter((l) => !max || (l.rent + l.charges) <= +max);
  rows.sort((a, b) => (a.city === 'Cergy' ? 0 : 1) - (b.city === 'Cergy' ? 0 : 1));
  if (canScore) rows.sort((a, b) => (scores[b.id] ?? -1) - (scores[a.id] ?? -1));
  const great = canScore ? rows.filter((l) => (scores[l.id] ?? 0) >= 75).length : 0;
  const banner = !state.user
    ? `<div class="banner"><div><b>See who you'd get along with</b><p>Create a free profile to see your match on every room.</p></div><a class="btn btn-main" href="#/login?role=tenant&mode=signup">Get my matches${ico('right')}</a></div>`
    : (isTenant() && !state.lifestyle ? `<div class="banner"><div><b>Take the 1 minute quiz</b><p>Then every room shows how well you fit with the people living there.</p></div><a class="btn btn-main" href="#/quiz">Start the quiz${ico('right')}</a></div>` : '');
  const budgetOpts = [...new Set([...BUDGETS, ...(max && !BUDGETS.includes(+max) ? [+max] : [])])].sort((a, b) => a - b);
  app.innerHTML = `<div class="page-head"><div><h1>Rooms${city ? ` in ${esc(city)}` : ''}</h1>
      <p class="muted">${canScore ? `${great ? `${plural(great, 'great match')} for you · ` : ''}Sorted by your match` : 'Every room shows who already lives there'}</p></div></div>
    ${banner}
    <form class="filters" id="flt" aria-label="Filter rooms">
      <div class="seg" role="radiogroup" aria-label="City">
        <label><input type="radio" name="city" value="" ${!city ? 'checked' : ''}><span>All cities</span></label>
        ${CITIES.map((c) => `<label><input type="radio" name="city" value="${c}" ${c === city ? 'checked' : ''}><span>${c}</span></label>`).join('')}
      </div>
      <label class="sr" for="m">Max budget</label>
      <select id="m" name="max"><option value="">Any budget</option>${budgetOpts.map((b) => `<option value="${b}" ${String(b) === max ? 'selected' : ''}>Up to ${eur(b)}</option>`).join('')}</select>
    </form>
    <div class="result-line"><span>${plural(rows.length, 'room')}</span>${(city || max) ? '<a href="#/flats">Clear filters</a>' : ''}</div>
    ${rows.length ? `<div class="grid">${rows.map((l) => listingCard(l, scores[l.id], counts[l.id], !state.user)).join('')}</div>`
      : emptyBox('search', 'No rooms match yet', 'Try another city or a higher budget. New rooms are added every week.', '<a class="btn btn-ghost" href="#/flats">Show all rooms</a>')}`;
  const form = app.querySelector('#flt');
  form.onchange = () => {
    const f = Object.fromEntries(new FormData(form));
    go(`/flats?city=${encodeURIComponent(f.city)}&max=${encodeURIComponent(f.max)}`);
  };
}

// ---------- room page ----------
async function pageFlat(id) {
  const app = view();
  renderNav('flats');
  app.innerHTML = '<div class="skel" style="height:420px"></div>';
  const [{ data: l, error }, cs] = await Promise.all([
    sb.from('listings').select('*').eq('id', id).maybeSingle(),
    sb.rpc('flatmate_counts'),
  ]);
  if (app !== view()) return;
  if (error || !l) { app.innerHTML = emptyBox('door', 'This room is no longer available', 'It may have been filled. Plenty more to see.', '<a class="btn btn-main" href="#/flats">Browse rooms</a>'); return; }
  const total = l.rent + l.charges;
  const count = (cs.data || []).find((r) => r.listing_id === l.id)?.n || 0;
  let compat = '';
  let applied = null;
  let barCta = '';
  if (!state.user) {
    compat = `<div class="card"><h3>Would you get along?</h3><p class="muted">${count ? `${plural(count, 'person')} already ${count === 1 ? 'lives' : 'live'} here.` : ''} Create a free profile and answer 8 questions to see your match with each of them.</p><a class="btn btn-main" href="#/login?role=tenant&mode=signup">${ico('sparkle')}See my match</a></div>`;
    barCta = `<a class="btn btn-main" href="#/login?role=tenant&mode=signup">See my match</a>`;
  } else if (isTenant() && !state.lifestyle) {
    compat = `<div class="card"><h3>Would you get along?</h3><p class="muted">Take the 1 minute quiz to see your match with the people living here.</p><a class="btn btn-main" href="#/quiz">Take the quiz${ico('right')}</a></div>`;
    barCta = `<a class="btn btn-main" href="#/quiz">Take the quiz</a>`;
  } else if (isTenant()) {
    const [{ data: mates }, { data: app0 }] = await Promise.all([
      sb.rpc('listing_scores', { p_listing: id }),
      sb.from('applications').select('id,status').eq('listing_id', id).eq('tenant_id', state.user.id).maybeSingle(),
    ]);
    applied = app0;
    if (app !== view()) return;
    const overall = mates?.[0]?.overall;
    compat = `<div class="card" id="matchCard">
      ${overall != null ? `<div class="match-head"><div class="ring" style="--p:${overall};--c:${bandColor(overall)}"><b>${overall}%</b></div><div><span class="tag ${overall >= 75 ? 'tag-ok' : overall >= 55 ? 'tag-mid' : 'tag-bad'}">${matchWord(overall)}</span><h3 style="margin:8px 0 2px">Your match with this flat</h3><p class="muted" style="margin:0;font-size:.92rem">Tidiness, daily rhythm, guests and smoking. Never age, gender or origin.</p></div></div>` : `<h3>No flatmates listed yet</h3><p class="muted">The landlord has not added the current flatmates, so there is no score yet.</p>`}
      <div style="margin-top:14px">${(mates || []).map((m) => `<div class="mate"><div class="av">${esc(m.first_name[0])}</div><div><b>${esc(m.first_name)}${m.age ? `, ${m.age}` : ''}</b>${m.occupation ? ` <span class="muted">· ${esc(m.occupation)}</span>` : ''}${whyChips(state.lifestyle, m)}</div><span class="pct ${band(m.pair)}">${m.pair}%</span></div>`).join('')}</div>
    </div>`;
    barCta = applied ? statusTag(applied.status) : `<a class="btn btn-main" href="#applyBox" id="barApply">Apply</a>`;
  } else {
    compat = `<div class="card card-flat"><p class="muted" style="margin:0">You are in the landlord space. Tenants see their match with the flatmates here.</p></div>`;
  }
  app.innerHTML = `<a class="back" href="#/flats">${ico('left')}All rooms</a>
  <div class="room">
    <div class="stack">
      <div class="hero-img" style="background-image:url('${esc(photoFor(l))}')" role="img" aria-label="Photo of the flat">${l.demo ? '<span class="tag tag-demo" style="position:absolute;left:14px;top:14px">Demo listing</span>' : ''}</div>
      <div class="room-title"><h1>${esc(l.title)}</h1><div class="lloc" style="font-size:1rem">${ico('pin')}${esc(l.district)}, ${esc(l.city)}</div></div>
      ${compat}
      <div class="facts">
        <div class="fact">${ico('euro')}<span>Per month</span><b>${eur(total)}</b></div>
        <div class="fact">${ico('bed')}<span>Rooms free</span><b>${l.rooms_free}</b></div>
        <div class="fact">${ico('users')}<span>Flatmates</span><b>${count || 'None yet'}</b></div>
        <div class="fact">${ico('size')}<span>Flat size</span><b>${l.size_m2 ? l.size_m2 + ' m²' : 'Not given'}</b></div>
        <div class="fact">${ico('sofa')}<span>Furnished</span><b>${l.furnished ? 'Yes' : 'No'}</b></div>
        <div class="fact">${ico('cal')}<span>Available</span><b>${fmtDate(l.available_from)}</b></div>
      </div>
      ${l.description ? `<div class="card card-flat"><h3>About the flat</h3><p style="white-space:pre-line;margin:0">${esc(l.description)}</p></div>` : ''}
    </div>
    <aside class="side stack">
      <div class="card price-card">
        <div class="big-price">${eur(total)}</div><div class="muted" style="margin-bottom:12px">per month, bills included</div>
        <div class="split-price"><span>Rent</span><span>${eur(l.rent)}</span></div>
        <div class="split-price"><span>Charges</span><span>${eur(l.charges)}</span></div>
      </div>
      ${isTenant() && state.lifestyle ? '<div class="card" id="applyBox"></div>' : ''}
    </aside>
  </div>
  ${barCta ? `<div class="applybar"><div class="price">${eur(total)}<small>per month</small></div>${barCta}</div>` : ''}`;
  document.body.classList.toggle('has-applybar', !!barCta);
  app.querySelector('#barApply')?.addEventListener('click', (e) => { e.preventDefault(); const b = app.querySelector('#applyBox'); b?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => b?.querySelector('textarea')?.focus({ preventScroll: true }), 450); });
  const box = app.querySelector('#applyBox');
  if (box) drawApply(box, l, applied);
}

function drawApply(box, l, applied) {
  const bar = box.closest('.room')?.parentElement?.querySelector('.applybar');
  if (applied) {
    box.innerHTML = `<div style="display:flex;gap:14px;align-items:center"><div class="av" style="background:var(--ok-bg);color:var(--ok)">${ico('check')}</div><div><h3 style="margin:0">Application sent</h3><p class="muted" style="margin:2px 0 0">The landlord will reply here.</p></div></div>
      <div style="margin:14px 0">${statusTag(applied.status)}</div><a class="btn btn-ghost btn-block" href="#/me">See my applications</a>`;
    if (bar) { const c = bar.querySelector('#barApply'); if (c) c.outerHTML = statusTag(applied.status); }
    return;
  }
  box.innerHTML = `<h3>Apply for this room</h3><p class="muted" style="font-size:.92rem">The landlord sees your first name, match and lifestyle answers. Never your age or gender.</p>
    <form id="ap"><div class="field"><label for="msg">Message to the landlord</label><textarea id="msg" name="message" maxlength="1000" placeholder="Hi! I'm starting at ESSEC in January and..."></textarea></div>
    <div class="field"><label for="mi">Move-in date</label><input id="mi" name="move_in" type="date" value="${esc(state.lifestyle?.move_in || '')}"></div>
    <button class="btn btn-main btn-block" type="submit">Send application${ico('right')}</button></form>`;
  box.querySelector('#ap').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const btn = e.target.querySelector('button'); btn.disabled = true;
    const { error } = await sb.from('applications').insert({ listing_id: l.id, message: f.message || null, move_in: f.move_in || null });
    if (error) { toast(friendly(error)); btn.disabled = false; return; }
    toast('Application sent to the landlord');
    drawApply(box, l, { status: 'sent' });
  };
}

// ---------- tenant: applications ----------
async function pageMe() {
  const app = view();
  renderNav('me');
  if (!state.user) return go('/login');
  if (!state.profile) return go('/profile');
  if (isLandlord()) return go('/landlord');
  const { data, error } = await sb.from('applications').select('id,status,score,created_at,listing_id,listings(title,city,district,photo_url,id)').eq('tenant_id', state.user.id).order('created_at', { ascending: false });
  if (app !== view()) return;
  const L = state.lifestyle;
  const progress = (s) => `<div class="steps-mini"><span class="done">Sent</span><i class="done"></i><span class="${s !== 'sent' ? 'done' : ''}">Reviewed</span><i class="${s !== 'sent' ? 'done' : ''}"></i><span class="${s === 'accepted' ? 'done' : s === 'declined' ? 'no' : ''}">${s === 'declined' ? 'Declined' : 'Accepted'}</span></div>`;
  app.innerHTML = `<div class="page-head"><div><h1>My applications</h1><p class="muted">Follow every room you applied to.</p></div><a class="btn btn-ghost" href="#/flats">${ico('search')}Browse rooms</a></div>
    ${error ? `<div class="err">${esc(error.message)}</div>` : data.length ? `<div class="card">${data.map((a) => `
      <div class="app-card"><div class="ph" style="width:76px;height:76px;aspect-ratio:auto;border-radius:14px;background-image:url('${esc(a.listings ? photoFor(a.listings) : PHOTOS[0])}')"></div>
        <div><b style="font-size:1.08rem">${a.listings ? `<a href="#/flat/${esc(a.listing_id)}" style="color:var(--ink)">${esc(a.listings.title)}</a>` : 'Room no longer listed'}</b>
          <div class="muted" style="font-size:.92rem">${a.listings ? esc(a.listings.district + ', ' + a.listings.city) + ' · ' : ''}Sent ${fmtDate(a.created_at.slice(0, 10))}</div>
          ${progress(a.status)}</div>
        <div style="text-align:right">${a.score != null ? `<div class="pct ${band(a.score)}">${a.score}%</div>` : ''}${statusTag(a.status)}</div></div>`).join('')}</div>`
      : emptyBox('inbox', 'No applications yet', 'Find a room you like and apply in one click.', '<a class="btn btn-main" href="#/flats">Browse rooms</a>')}
    ${L ? `<div class="card card-flat" style="margin-top:22px"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h3 style="margin:0">Your answers</h3><a href="#/quiz">Edit</a></div>
      <div class="chips" style="margin-top:12px"><span class="chip">${ico('pin')}${esc(L.city)}</span><span class="chip">${ico('euro')}Up to ${eur(L.budget)}</span><span class="chip">${ico('sparkle')}${TIDY[L.tidiness]}</span><span class="chip">${ico(RHYTHM_ICON[L.rhythm])}${RHYTHM[L.rhythm]}</span><span class="chip">${ico('party')}Guests ${GUESTS[L.guests].toLowerCase()}</span><span class="chip">${ico(L.smoker ? 'smoke' : 'nosmoke')}${L.smoker ? 'Smoker' : 'Non smoker'}</span></div></div>` : ''}
    <p class="muted" style="margin-top:18px">Signed in as ${esc(state.profile?.first_name)} · <a href="#/logout">Log out</a></p>`;
}

function switchRolePrompt(to) {
  const app = view();
  app.innerHTML = `<div class="narrow card" style="text-align:center"><div class="empty" style="padding:10px 0 0"><div class="ico">${ico(to === 'tenant' ? 'search' : 'door')}</div></div><h2>${to === 'tenant' ? 'Looking for a room too?' : 'Have a room to fill?'}</h2>
    <p class="muted">Your account is set up as a ${esc(state.profile.role)}. You can switch at any time.</p>
    <button class="btn btn-main" id="sw">Switch to ${to === 'tenant' ? 'tenant' : 'landlord'} space</button></div>`;
  app.querySelector('#sw').onclick = async () => {
    const { error } = await sb.from('profiles').update({ role: to }).eq('id', state.user.id);
    if (error) return toast(friendly(error));
    await loadMe(); afterLogin();
  };
}

// ---------- landlord ----------
async function pageLandlord() {
  const app = view();
  renderNav('landlord');
  if (!state.user) return go('/login?role=landlord');
  if (!state.profile) return go('/profile');
  if (!isLandlord()) return switchRolePrompt('landlord');
  const [{ data: ls }, { data: apps }, { data: fc }] = await Promise.all([
    sb.from('listings').select('*').eq('landlord_id', state.user.id).order('created_at', { ascending: false }),
    sb.rpc('landlord_applications'),
    sb.rpc('flatmate_counts'),
  ]);
  const fcount = Object.fromEntries((fc || []).map((r) => [r.listing_id, r.n]));
  if (app !== view()) return;
  const all = apps || []; const rooms = ls || [];
  const pending = all.filter((a) => a.status === 'sent').length;
  const accepted = all.filter((a) => a.status === 'accepted').length;
  const live = rooms.filter((l) => l.status === 'open').length;
  app.innerHTML = `
    <div class="page-head"><div><h1>Hi ${esc(state.profile.first_name)}</h1><p class="muted">${pending ? `You have ${plural(pending, 'new application')} to review.` : 'Here is how your rooms are doing.'}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-main" href="#/landlord/new">${ico('plus')}New room</a><a class="btn btn-ghost hide-sm" href="#/logout">Log out</a></div></div>
    <div class="stats">
      <div class="card stat"><b>${live}</b><span>Live rooms</span></div>
      <div class="card stat"><b style="color:var(--rust)">${pending}</b><span>To review</span></div>
      <div class="card stat"><b style="color:var(--ok)">${accepted}</b><span>Accepted</span></div>
    </div>
    <section><div class="section-title"><h2>Applications</h2>${pending ? `<span class="tag tag-new">${pending} new</span>` : ''}</div>
      ${all.length ? `<div class="card">${all.map((a) => `
        <div class="app-card"><div class="av navy">${esc((a.first_name || '?')[0])}</div>
          <div><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="font-size:1.1rem">${esc(a.first_name)}</b><span class="pct ${band(a.score ?? 0)}">${a.score ?? '?'}% match</span></div>
            <div class="muted" style="font-size:.92rem">${esc(a.listing_title)}${a.move_in ? ' · Move in ' + fmtDate(a.move_in) : ''}</div>
            <div class="chips" style="margin-top:8px"><span class="chip">${ico('sparkle')}${TIDY[a.tidiness] || ''}</span><span class="chip">${ico(RHYTHM_ICON[a.rhythm] || 'sun')}${RHYTHM[a.rhythm] || ''}</span><span class="chip">${ico('party')}Guests ${GUESTS[a.guests]?.toLowerCase() || ''}</span>${a.smoker ? `<span class="chip">${ico('smoke')}Smoker</span>` : ''}</div>
            ${a.message ? `<div class="msg">“${esc(a.message)}”</div>` : ''}</div>
          <div class="actions">${a.status === 'sent' ? `<button class="btn btn-ok btn-small" data-dec="accepted" data-id="${esc(a.id)}">${ico('check')}Accept</button><button class="btn btn-bad btn-small" data-dec="declined" data-id="${esc(a.id)}">Decline</button>` : statusTag(a.status)}</div></div>`).join('')}</div>`
        : emptyBox('inbox', 'No applications yet', 'They appear here as soon as a tenant applies to one of your rooms.')}
      <p class="hint">${ico('shield')} You see each applicant's match and lifestyle answers, never their age or gender. You keep the final decision.</p></section>
    <section style="margin-top:34px"><div class="section-title"><h2>Your rooms</h2></div>
      ${rooms.length ? `<div class="grid">${rooms.map((l) => `<div class="mylisting">${listingCard(l, null, fcount[l.id], false)}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="tag ${l.status === 'open' ? 'tag-ok' : ''}">${l.status === 'open' ? 'Live' : 'Filled'}</span>
        <button class="btn btn-ghost btn-small" data-toggle="${esc(l.id)}" data-st="${l.status}">${l.status === 'open' ? 'Mark as filled' : 'Reopen'}</button></div></div>`).join('')}</div>`
        : emptyBox('door', 'No rooms yet', 'Post your first room in about two minutes.', '<a class="btn btn-main" href="#/landlord/new">Post a room</a>')}</section>`;
  app.querySelectorAll('[data-dec]').forEach((b) => b.onclick = async () => {
    b.disabled = true;
    const { error } = await sb.from('applications').update({ status: b.dataset.dec }).eq('id', b.dataset.id);
    if (error) { toast(friendly(error)); b.disabled = false; return; }
    toast(b.dataset.dec === 'accepted' ? 'Applicant accepted' : 'Applicant declined');
    if (app === view() && state.user) pageLandlord();
  });
  app.querySelectorAll('[data-toggle]').forEach((b) => b.onclick = async () => {
    const { error } = await sb.from('listings').update({ status: b.dataset.st === 'open' ? 'filled' : 'open' }).eq('id', b.dataset.toggle);
    if (error) return toast(friendly(error));
    if (app === view() && state.user) pageLandlord();
  });
}

function mateFields(n, idx) {
  const sel = (name, opts, def) => `<select name="${name}">${opts.map(([v, t]) => `<option value="${v}" ${v === def ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="mate-form" data-mate="${n}"><div class="mate-form-head"><b>${ico('user')} Flatmate ${idx + 1}</b><button type="button" class="btn btn-small btn-bad" data-rm="${n}">Remove</button></div>
    <div class="row"><div class="field"><label>First name</label><input name="m${n}_first_name" required maxlength="40" placeholder="Inès"></div>
    <div class="field"><label>Age <span class="soft">(optional)</span></label><input name="m${n}_age" type="number" min="18" max="99"></div></div>
    <div class="field"><label>Studies or job <span class="soft">(optional)</span></label><input name="m${n}_occupation" maxlength="60" placeholder="ESSEC student"></div>
    <div class="row"><div class="field"><label>Tidiness</label>${sel(`m${n}_tidiness`, [1, 2, 3, 4, 5].map((v) => [v, `${v} · ${TIDY[v]}`]), 3)}</div>
    <div class="field"><label>Daily rhythm</label>${sel(`m${n}_rhythm`, Object.entries(RHYTHM), 'between')}</div></div>
    <div class="row"><div class="field"><label>Guests</label>${sel(`m${n}_guests`, [1, 2, 3, 4, 5].map((v) => [v, `${v} · ${GUESTS[v]}`]), 3)}</div>
    <div class="field"><label>Smoker</label>${sel(`m${n}_smoker`, [['false', 'No'], ['true', 'Yes']], 'false')}</div></div>
    <label class="check"><input type="checkbox" name="m${n}_consent" required><span>This flatmate agreed to appear on the listing (first name, age, studies and a lifestyle summary).</span></label></div>`;
}

async function pageNewListing() {
  const app = view();
  renderNav('new');
  if (!state.user) return go('/login?role=landlord');
  if (!state.profile) return go('/profile');
  if (!isLandlord()) return switchRolePrompt('landlord');
  let mates = [0];
  app.innerHTML = `<div class="narrow" style="max-width:760px"><a class="back" href="#/landlord">${ico('left')}Dashboard</a>
  <div class="page-head" style="margin-top:0"><div><h1>Post a room</h1><p class="muted">About two minutes. It goes live right away.</p></div></div><div id="err"></div>
  <form id="f" class="stack" novalidate>
    <div class="card"><div class="form-step"><span class="n">1</span><h3>The room</h3></div>
      <div class="field"><label for="t">Title</label><input id="t" name="title" required maxlength="80" placeholder="Bright room in a 3-bed flat near ESSEC"></div>
      <div class="row"><div class="field"><label for="ci">City</label><select id="ci" name="city">${CITIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div class="field"><label for="d">Neighbourhood</label><input id="d" name="district" required placeholder="Grand Centre"></div></div>
      <div class="row"><div class="field"><label for="s">Flat size (m²)</label><input id="s" name="size_m2" type="number" min="5" max="400" placeholder="70"></div>
      <div class="field"><label for="fu">Furnished</label><select id="fu" name="furnished"><option value="true">Yes</option><option value="false">No</option></select></div></div>
      <div class="field"><label for="ph">Photo link <span class="soft">(optional)</span></label><input id="ph" name="photo_url" type="url" placeholder="https://..."><div class="hint">Paste a link to a photo that starts with https://</div></div>
      <div class="field" style="margin-bottom:0"><label for="de">Description</label><textarea id="de" name="description" maxlength="1500" placeholder="Transport, what the flat is like, house habits..."></textarea></div>
    </div>
    <div class="card"><div class="form-step"><span class="n">2</span><h3>Price and dates</h3></div>
      <div class="row"><div class="field"><label for="r">Rent per month (€)</label><input id="r" name="rent" type="number" inputmode="numeric" min="100" required placeholder="470"></div>
      <div class="field"><label for="ch">Charges per month (€)</label><input id="ch" name="charges" type="number" inputmode="numeric" min="0" value="0"></div></div>
      <div class="row"><div class="field" style="margin-bottom:0"><label for="rf">Rooms free</label><input id="rf" name="rooms_free" type="number" min="1" max="10" value="1"></div>
      <div class="field" style="margin-bottom:0"><label for="av">Available from</label><input id="av" name="available_from" type="date"></div></div>
    </div>
    <div class="card"><div class="form-step"><span class="n">3</span><h3>Who already lives there</h3></div>
      <p class="muted">Tenants are matched against these people. Ask each flatmate for their answers and their consent.</p>
      <div id="mates"></div><button type="button" class="btn btn-ghost btn-small" id="add">${ico('plus')}Add a flatmate</button></div>
    <button class="btn btn-main btn-block" type="submit">Publish room${ico('right')}</button>
  </form></div>`;
  const box = app.querySelector('#mates');
  const drawMates = () => {
    // keep what was typed when adding or removing a flatmate
    const keep = Object.fromEntries([...box.querySelectorAll('input,select')].map((el) => [el.name, el.type === 'checkbox' ? el.checked : el.value]));
    box.innerHTML = mates.map((n, idx) => mateFields(n, idx)).join('');
    box.querySelectorAll('input,select').forEach((el) => { if (el.name in keep) { if (el.type === 'checkbox') el.checked = keep[el.name]; else el.value = keep[el.name]; } });
    box.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { mates = mates.filter((m) => m !== +b.dataset.rm); drawMates(); });
  };
  drawMates();
  app.querySelector('#add').onclick = () => { mates.push(Math.max(-1, ...mates) + 1); drawMates(); };
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target; const f = Object.fromEntries(new FormData(form));
    const err = app.querySelector('#err');
    const bad = (m) => { err.innerHTML = `<div class="err" role="alert">${esc(m)}</div>`; window.scrollTo({ top: 0, behavior: 'smooth' }); };
    if (!f.title?.trim() || !f.district?.trim() || !f.rent) return bad('Please fill in the title, neighbourhood and rent.');
    for (const n of mates) {
      if (!f[`m${n}_first_name`]?.trim()) return bad('Each flatmate needs a first name.');
      if (!form.elements[`m${n}_consent`].checked) return bad('Each flatmate must agree to appear on the listing.');
    }
    const btn = e.submitter || form.querySelector('button[type=submit]'); btn.disabled = true;
    const listing = {
      landlord_id: state.user.id, title: f.title.trim(), city: f.city, district: f.district.trim(),
      rent: +f.rent, charges: +(f.charges || 0), rooms_free: +(f.rooms_free || 1), size_m2: f.size_m2 ? +f.size_m2 : null,
      available_from: f.available_from || null, furnished: f.furnished === 'true',
      photo_url: f.photo_url?.startsWith('https://') ? f.photo_url : null, description: f.description || null,
    };
    const { data: ins, error } = await sb.from('listings').insert(listing).select('id').single();
    if (error) { btn.disabled = false; return bad(friendly(error)); }
    if (mates.length) {
      const rows = mates.map((n) => ({
        listing_id: ins.id, first_name: f[`m${n}_first_name`].trim(), age: f[`m${n}_age`] ? +f[`m${n}_age`] : null,
        occupation: f[`m${n}_occupation`] || null, tidiness: +f[`m${n}_tidiness`], rhythm: f[`m${n}_rhythm`],
        guests: +f[`m${n}_guests`], smoker: f[`m${n}_smoker`] === 'true', consent: true,
      }));
      const { error: me } = await sb.from('flatmates').insert(rows);
      if (me) { btn.disabled = false; return bad('Room saved but flatmates failed: ' + friendly(me)); }
    }
    toast('Your room is live'); go('/landlord');
  };
}

// ---------- router ----------
async function route() {
  const { parts, q } = parseHash();
  current = document.createElement('div');
  root.replaceChildren(current);
  const app = current;
  document.body.classList.remove('has-applybar');
  window.scrollTo(0, 0);
  try {
    if (parts[0] === 'logout') { await sb.auth.signOut(); await loadMe(); toast('Logged out'); return go('/'); }
    if (!parts.length) return await pageLanding();
    switch (parts[0]) {
      case 'login': return await pageLogin(q);
      case 'profile': return await pageProfile();
      case 'quiz': return await pageQuiz();
      case 'flats': return await pageFlats(q);
      case 'flat': return await pageFlat(parts[1]);
      case 'me': return await pageMe();
      case 'landlord': return parts[1] === 'new' ? await pageNewListing() : await pageLandlord();
      default: return go('/');
    }
  } catch (e) {
    console.error(e);
    app.innerHTML = emptyBox('door', 'Something went wrong', esc(e.message || e), '<a class="btn btn-ghost" href="#/">Back to home</a>');
  }
}

if (!cfg.url || !cfg.key || cfg.url.includes('YOUR')) {
  root.innerHTML = `<div class="card err">${BRAND} is not connected to its database yet (config.js).</div>`;
} else {
  await loadMe();
  window.addEventListener('hashchange', route);
  route();
}
