import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

const cfg = window.HM_CONFIG || {};
const sb = createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true } });
const root = document.getElementById('app');
// Each route gets its own container, so a slow page that finishes late draws into a detached
// element instead of over the page the user has moved on to.
let current = document.createElement('div');
root.replaceChildren(current);
const view = () => current;
const nav = document.getElementById('nav');

// ---------- helpers ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => `${Number(n || 0).toLocaleString('fr-FR')} €`;
const fmtDate = (d) => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Now';
const RHYTHM = { early: 'Early bird', between: 'In between', night: 'Night owl' };
const TIDY = ['', 'Relaxed', 'Easygoing', 'Average', 'Tidy', 'Spotless'];
const GUESTS = ['', 'Rarely', 'Sometimes', 'Monthly', 'Weekly', 'Often'];
const CITIES = ['Cergy', 'Paris'];
const PHOTOS = [
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&q=70&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&q=70&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=900&q=70&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=900&q=70&auto=format&fit=crop',
];
const photoFor = (l) => (l.photo_url && l.photo_url.startsWith('https://')) ? l.photo_url : PHOTOS[(l.id || '').charCodeAt(0) % PHOTOS.length || 0];
const band = (s) => s >= 75 ? 'hi' : s >= 55 ? 'mid' : 'lo';
const bandColor = (s) => s >= 75 ? 'var(--ok)' : s >= 55 ? 'var(--warn)' : 'var(--bad)';

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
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
  if (/duplicate key/i.test(m)) return 'You already applied to this flat.';
  if (/Email not confirmed/i.test(m)) return 'Please confirm your email first.';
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

function renderNav(active) {
  const a = (href, label, key, cls = '') => `<a href="#${href}" class="${cls} ${active === key ? 'on' : ''}">${label}</a>`;
  if (!state.user) {
    nav.innerHTML = a('/flats', 'Flatshares', 'flats') + a('/login?role=landlord', 'Landlords', 'll', 'hide-sm') + `<a href="#/login" class="btn btn-main">Log in</a>`;
  } else if (isLandlord()) {
    nav.innerHTML = a('/landlord', 'My listings', 'landlord') + a('/flats', 'Flatshares', 'flats', 'hide-sm') + `<a href="#/logout" class="hide-sm">Log out</a>`;
  } else {
    nav.innerHTML = a('/flats', 'Flatshares', 'flats') + a('/me', 'Applications', 'me') + a('/quiz', 'My quiz', 'quiz', 'hide-sm') + `<a href="#/logout" class="hide-sm">Log out</a>`;
  }
}

// ---------- listing card ----------
function listingCard(l, score, count, locked) {
  let badge = '';
  if (locked) badge = `<div class="score lock" aria-label="Log in to see your match">Your<br>match?</div>`;
  else if (score != null) badge = `<div class="score ${band(score)}" aria-label="${score} percent match">${score}%<small>match</small></div>`;
  const total = (l.rent || 0) + (l.charges || 0);
  return `<a class="listing" href="#/flat/${esc(l.id)}">
    <div class="ph" style="background-image:url('${esc(photoFor(l))}')">${l.demo ? '<span class="tag tag-demo">Demo listing</span>' : ''}${badge}</div>
    <div class="lbody">
      <h3>${esc(l.title)}</h3>
      <div class="price">${eur(total)} <span class="muted" style="font-weight:500;font-size:.9rem">/ month, bills incl.</span></div>
      <div class="meta"><span>${esc(l.district)}, ${esc(l.city)}</span><span>${l.rooms_free} room${l.rooms_free > 1 ? 's' : ''} free</span><span>${count ? `${count} flatmate${count > 1 ? 's' : ''} living there` : 'No flatmates listed'}</span></div>
    </div></a>`;
}

// ---------- pages ----------
async function pageLanding() {
  const app = view();
  renderNav('home');
  // Fixed example so the preview always tells the same story (overall 79% = 0.6 x avg(92,74) + 0.4 x 74).
  const sample = { id: 'x', title: 'Bright room in a 3-bed flat near ESSEC', district: 'Grand Centre', city: 'Cergy', rent: 470, charges: 50, rooms_free: 1, photo_url: PHOTOS[0] };
  app.innerHTML = `
  <section class="hero">
    <div>
      <span class="eyebrow"><i></i>Starting in Cergy for ESSEC students · Paris next</span>
      <h1>Find the flat.<br>Meet the <em>flatmates.</em></h1>
      <p class="slogan">Match. Choose. Belong.</p>
      <p class="lead">On Homemates every room shows who already lives there, and how well you would get along with them. Answer 8 quick questions, then apply only where you fit.</p>
      <div class="cta">
        <a class="btn btn-main" href="#/login?role=tenant&mode=signup">I'm looking for a room</a>
        <a class="btn btn-ghost" href="#/login?role=landlord&mode=signup">I have a room to fill</a>
      </div>
      <p class="hint">Free for tenants and landlords during the pilot. For 18 to 35 year olds.</p>
    </div>
    <div class="preview" aria-label="Example listing">
      ${listingCard(sample, 79, 2, false).replace('href="#/flat/x"', 'href="#/flats"')}
      <div class="card" style="margin-top:12px">
        <div class="mate" style="border:0;padding:0 0 10px"><div class="av">I</div><div><b>Inès, 22</b><div class="why">Same tidiness · Both early birds</div></div><span class="pct" style="color:var(--ok)">92%</span></div>
        <div class="mate" style="padding-bottom:0"><div class="av">T</div><div><b>Tom, 24</b><div class="why">Similar tidiness · Different rhythm</div></div><span class="pct" style="color:var(--warn)">74%</span></div>
      </div>
    </div>
  </section>

  <section class="section">
    <h2>How it works</h2>
    <div class="steps">
      <div class="step card"><h3>Match</h3><p class="muted">Answer 8 questions on how you live: tidiness, sleep rhythm, guests, budget. Takes about a minute.</p></div>
      <div class="step card"><h3>Choose</h3><p class="muted">Browse rooms with your compatibility score on each one, and see why you fit with every flatmate.</p></div>
      <div class="step card"><h3>Belong</h3><p class="muted">Apply in one click. The landlord sees your score, not your age or gender, and makes the final call.</p></div>
    </div>
  </section>

  <section class="section">
    <div class="split">
      <div class="card"><h3>Why we built it</h3><p class="muted">In our interviews with 30 students and landlords, the same story came back: you choose the flat, never the people. Conflicts over cleaning, noise and guests start after you move in. Homemates puts the people first.</p></div>
      <div class="card dark"><h3>Landlords: fill rooms with people who fit</h3><p style="opacity:.85">List a room free, add who already lives there, and get applicants ranked by fit. Fewer conflicts, less turnover.</p><a class="btn btn-main" href="#/login?role=landlord&mode=signup">List a room</a></div>
    </div>
  </section>`;
}

async function pageLogin(q) {
  const app = view();
  renderNav('login');
  if (state.user) return afterLogin();
  let mode = q.get('mode') === 'signup' ? 'signup' : 'login';
  const role = q.get('role') === 'landlord' ? 'landlord' : 'tenant';
  const draw = () => {
    app.innerHTML = `<div class="narrow card stack" style="margin-top:12px">
      <div class="choices" role="tablist">
        <label class="choice"><input type="radio" name="mode" value="signup" ${mode === 'signup' ? 'checked' : ''}><span>Create account</span></label>
        <label class="choice"><input type="radio" name="mode" value="login" ${mode === 'login' ? 'checked' : ''}><span>Log in</span></label>
      </div>
      <h2>${mode === 'signup' ? 'Join Homemates' : 'Welcome back'}</h2>
      <div id="err"></div>
      <form id="f" novalidate>
        ${mode === 'signup' ? `
        <div class="field"><label>I am</label><div class="choices">
          <label class="choice"><input type="radio" name="role" value="tenant" ${role === 'tenant' ? 'checked' : ''}><span>Looking for a room</span></label>
          <label class="choice"><input type="radio" name="role" value="landlord" ${role === 'landlord' ? 'checked' : ''}><span>A landlord</span></label>
        </div></div>
        <div class="field"><label for="fn">First name</label><input id="fn" name="first_name" autocomplete="given-name" required maxlength="40"></div>` : ''}
        <div class="field"><label for="em">Email</label><input id="em" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" minlength="8" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" required>
          ${mode === 'signup' ? '<div class="hint">At least 8 characters.</div>' : ''}</div>
        <button class="btn btn-main" style="width:100%" type="submit">${mode === 'signup' ? 'Create my account' : 'Log in'}</button>
      </form>
    </div>`;
    app.querySelectorAll('input[name=mode]').forEach((r) => r.onchange = () => { mode = r.value; draw(); });
    app.querySelector('#f').onsubmit = submit;
  };
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const errBox = app.querySelector('#err');
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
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
      errBox.innerHTML = `<div class="err">${esc(friendly(err))}</div>`;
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
    <div class="field"><label>I am</label><div class="choices">
      <label class="choice"><input type="radio" name="role" value="tenant" checked><span>Looking for a room</span></label>
      <label class="choice"><input type="radio" name="role" value="landlord"><span>A landlord</span></label></div></div>
    <button class="btn btn-main">Continue</button></form></div>`;
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const { error } = await sb.from('profiles').upsert({ id: state.user.id, first_name: f.first_name.trim(), role: f.role });
    if (error) return toast(friendly(error));
    await loadMe(); afterLogin();
  };
}

async function pageQuiz() {
  const app = view();
  renderNav('quiz');
  if (!state.user) return go('/login?role=tenant&mode=signup');
  if (!state.profile) return go('/profile');
  if (isLandlord()) return switchRolePrompt('tenant');
  const L = state.lifestyle || {};
  const steps = [
    { title: 'About your search', body: `
      <div class="row">
        <div class="field"><label for="age">Your age</label><input id="age" name="age" type="number" inputmode="numeric" min="18" max="35" value="${esc(L.age ?? '')}" required><div class="hint">Homemates is for 18 to 35 year olds. Never shown to landlords.</div></div>
        <div class="field"><label for="city">City</label><select id="city" name="city">${CITIES.map((c) => `<option ${L.city === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      </div>
      <div class="row">
        <div class="field"><label for="budget">Max budget per month, bills included</label><input id="budget" name="budget" type="number" inputmode="numeric" min="200" max="3000" step="10" value="${esc(L.budget ?? 650)}" required></div>
        <div class="field"><label for="move_in">Move-in date</label><input id="move_in" name="move_in" type="date" value="${esc(L.move_in ?? '2027-01-15')}"></div>
      </div>` },
    { title: 'How you live', body: `
      <div class="field"><label>How tidy are you?</label><div class="scale">${[1, 2, 3, 4, 5].map((n) => `<label class="choice"><input type="radio" name="tidiness" value="${n}" ${L.tidiness === n ? 'checked' : ''} required><span>${n}</span></label>`).join('')}</div><div class="ends"><span>Relaxed</span><span>Spotless</span></div></div>
      <div class="field"><label>Your daily rhythm</label><div class="choices">${Object.entries(RHYTHM).map(([k, v]) => `<label class="choice"><input type="radio" name="rhythm" value="${k}" ${L.rhythm === k ? 'checked' : ''} required><span>${v}</span></label>`).join('')}</div></div>
      <div class="field"><label>How often do you have guests over?</label><div class="scale">${[1, 2, 3, 4, 5].map((n) => `<label class="choice"><input type="radio" name="guests" value="${n}" ${L.guests === n ? 'checked' : ''} required><span>${n}</span></label>`).join('')}</div><div class="ends"><span>Rarely</span><span>Often</span></div></div>
      <div class="field"><label>Do you smoke?</label><div class="choices">
        <label class="choice"><input type="radio" name="smoker" value="false" ${L.smoker !== true ? 'checked' : ''}><span>No</span></label>
        <label class="choice"><input type="radio" name="smoker" value="true" ${L.smoker === true ? 'checked' : ''}><span>Yes</span></label></div></div>` },
    { title: 'Your privacy', body: `
      <p>Your answers are only used to compute your compatibility with the people already living in each flat. Other people only ever see a score and a short summary, never your raw answers. Landlords never see your age.</p>
      <label class="check"><input type="checkbox" name="consent" ${L.consent_at ? 'checked' : ''} required><span>I agree that Homemates uses my answers to calculate compatibility scores.</span></label>` },
  ];
  let i = 0; const data = {};
  const draw = () => {
    app.innerHTML = `<div class="narrow card"><span class="tag">Step ${i + 1} of ${steps.length}</span>
      <div class="progress"><i style="width:${((i + 1) / steps.length) * 100}%"></i></div>
      <h2>${steps[i].title}</h2><div id="err"></div>
      <form id="f" novalidate>${steps[i].body}
      <div class="actions" style="justify-content:space-between;margin-top:8px">
        ${i > 0 ? '<button type="button" class="btn btn-ghost" id="back">Back</button>' : '<span></span>'}
        <button class="btn btn-main">${i < steps.length - 1 ? 'Next' : 'See my matches'}</button></div></form></div>`;
    const form = app.querySelector('#f');
    // keep earlier answers when going back
    for (const [k, v] of Object.entries(data)) { const el = form.elements[k]; if (el && !(el instanceof RadioNodeList)) el.value = v; else if (el) el.value = v; }
    app.querySelector('#back')?.addEventListener('click', () => { Object.assign(data, Object.fromEntries(new FormData(form))); i--; draw(); });
    form.onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const err = app.querySelector('#err');
      const missing = [...form.querySelectorAll('[required]')].some((el) => el.type === 'radio' ? !form.querySelector(`input[name="${el.name}"]:checked`) : el.type === 'checkbox' ? !el.checked : !el.value);
      if (missing) { err.innerHTML = '<div class="err">Please answer every question on this step.</div>'; return; }
      if (i === 0 && (+fd.age < 18 || +fd.age > 35)) { err.innerHTML = '<div class="err">Homemates is for 18 to 35 year olds.</div>'; return; }
      Object.assign(data, fd);
      if (i < steps.length - 1) { i++; draw(); return; }
      const row = {
        user_id: state.user.id, age: +data.age, city: data.city, budget: +data.budget, move_in: data.move_in || null,
        tidiness: +data.tidiness, rhythm: data.rhythm, guests: +data.guests, smoker: data.smoker === 'true',
        consent_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      };
      const { error } = await sb.from('lifestyle').upsert(row);
      if (error) { err.innerHTML = `<div class="err">${esc(friendly(error))}</div>`; return; }
      await loadMe(); toast('Saved. Here are your matches.');
      go(`/flats?city=${encodeURIComponent(row.city)}&max=${row.budget}`);
    };
  };
  draw();
}

async function pageFlats(q) {
  const app = view();
  renderNav('flats');
  app.innerHTML = '<h1>Flatshares</h1><div class="grid"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>';
  const city = q.get('city') || '';
  const max = q.get('max') || '';
  let query = sb.from('listings').select('*').eq('status', 'open').order('created_at', { ascending: false });
  if (city) query = query.eq('city', city);
  const reqs = [query, sb.rpc('flatmate_counts')];
  const canScore = isTenant() && state.lifestyle;
  if (canScore) reqs.push(sb.rpc('my_scores'));
  const [ls, cs, sc] = await Promise.all(reqs);
  if (app !== view()) return;
  if (ls.error) { app.innerHTML = `<div class="err">Could not load listings: ${esc(ls.error.message)}</div>`; return; }
  const counts = Object.fromEntries((cs.data || []).map((r) => [r.listing_id, r.n]));
  const scores = Object.fromEntries((sc?.data || []).map((r) => [r.listing_id, r.score]));
  let rows = ls.data.filter((l) => !max || (l.rent + l.charges) <= +max);
  rows.sort((a, b) => (a.city === 'Cergy' ? 0 : 1) - (b.city === 'Cergy' ? 0 : 1));
  if (canScore) rows.sort((a, b) => (scores[b.id] ?? -1) - (scores[a.id] ?? -1));
  const banner = !state.user
    ? `<div class="card" style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:16px;background:var(--pale-2);border-color:var(--pale)"><div><b>See who you'd get along with.</b><div class="muted">Create a free profile to see your match score on every room.</div></div><a class="btn btn-main btn-small" href="#/login?role=tenant&mode=signup">Get my matches</a></div>`
    : (isTenant() && !state.lifestyle ? `<div class="card" style="margin-bottom:16px"><b>Take the 1 minute quiz</b> to see your match on every room. <a href="#/quiz">Start the quiz</a></div>` : '');
  app.innerHTML = `<h1>Flatshares</h1>${banner}
    <form class="filters" id="flt">
      <div><label for="c">City</label><select id="c" name="city"><option value="">All cities</option>${CITIES.map((c) => `<option ${c === city ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div><label for="m">Max budget</label><input id="m" name="max" type="number" inputmode="numeric" placeholder="Any" value="${esc(max)}"></div>
      <button class="btn btn-ghost">Apply filters</button>
    </form>
    <p class="muted" style="margin-top:-4px">${rows.length} room${rows.length === 1 ? '' : 's'}${canScore ? ', best match first' : ''}</p>
    ${rows.length ? `<div class="grid">${rows.map((l) => listingCard(l, scores[l.id], counts[l.id], !state.user)).join('')}</div>`
      : `<div class="card empty"><h3>No rooms match these filters yet</h3><p>Try another city or a higher budget.</p><a class="btn btn-ghost" href="#/flats">Show all rooms</a></div>`}`;
  app.querySelector('#flt').onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    go(`/flats?city=${encodeURIComponent(f.city)}&max=${encodeURIComponent(f.max)}`);
  };
}

function whyText(me, m) {
  const out = [];
  const td = Math.abs(me.tidiness - m.tidiness);
  out.push(td === 0 ? 'Same tidiness' : td === 1 ? 'Similar tidiness' : 'Different tidiness');
  out.push(me.rhythm === m.rhythm ? `Both ${RHYTHM[m.rhythm].toLowerCase()}s`.replace('in betweens', 'in between') : `${RHYTHM[m.rhythm]}`);
  const gd = Math.abs(me.guests - m.guests);
  out.push(gd <= 1 ? 'Similar about guests' : 'Different about guests');
  if (me.smoker !== m.smoker) out.push(m.smoker ? 'Smoker' : 'Non smoker');
  return out.join(' · ');
}

async function pageFlat(id) {
  const app = view();
  renderNav('flats');
  app.innerHTML = '<div class="skel"></div>';
  const { data: l, error } = await sb.from('listings').select('*').eq('id', id).maybeSingle();
  if (app !== view()) return;
  if (error || !l) { app.innerHTML = `<div class="card empty"><h3>This room is no longer available</h3><a class="btn btn-ghost" href="#/flats">Back to flatshares</a></div>`; return; }
  const total = l.rent + l.charges;
  let compat = '';
  let applied = null;
  if (!state.user) {
    compat = `<div class="card"><h3>Would you get along?</h3><p class="muted">Create a free profile and answer 8 questions to see your match with the people living here.</p><a class="btn btn-main" href="#/login?role=tenant&mode=signup">See my match</a></div>`;
  } else if (isTenant() && !state.lifestyle) {
    compat = `<div class="card"><h3>Would you get along?</h3><p class="muted">Take the 1 minute quiz to see your match.</p><a class="btn btn-main" href="#/quiz">Take the quiz</a></div>`;
  } else if (isTenant()) {
    const [{ data: mates }, { data: app0 }] = await Promise.all([
      sb.rpc('listing_scores', { p_listing: id }),
      sb.from('applications').select('id,status').eq('listing_id', id).eq('tenant_id', state.user.id).maybeSingle(),
    ]);
    applied = app0;
    if (app !== view()) return;
    const overall = mates?.[0]?.overall;
    compat = `<div class="card">
      ${overall != null ? `<div class="big"><div class="ring" style="--p:${overall};--c:${bandColor(overall)}"><b>${overall}%</b></div><div><h3 style="margin:0">Your match with this flat</h3><p class="muted" style="margin:4px 0 0">Based on tidiness, daily rhythm, guests and smoking. Never on age, gender or origin.</p></div></div>` : `<h3>No flatmates listed yet</h3><p class="muted">The landlord has not added the current flatmates, so there is no score.</p>`}
      ${(mates || []).map((m) => `<div class="mate"><div class="av">${esc(m.first_name[0])}</div><div><b>${esc(m.first_name)}${m.age ? `, ${m.age}` : ''}</b>${m.occupation ? ` <span class="muted">· ${esc(m.occupation)}</span>` : ''}<div class="why">${esc(whyText(state.lifestyle, m))}</div></div><span class="pct" style="color:${bandColor(m.pair)}">${m.pair}%</span></div>`).join('')}
    </div>
    <div class="card" id="applyBox"></div>`;
  } else {
    compat = `<div class="card"><p class="muted">You are in the landlord space. Tenants see their match score here.</p></div>`;
  }
  app.innerHTML = `<p><a href="#/flats">← All flatshares</a></p>
  <div class="flat">
    <div class="stack">
      <div class="ph" style="background-image:url('${esc(photoFor(l))}')">${l.demo ? '<span class="tag tag-demo">Demo listing</span>' : ''}</div>
      <div><h1 style="font-size:clamp(1.6rem,4vw,2.4rem)">${esc(l.title)}</h1><p class="muted">${esc(l.district)}, ${esc(l.city)}</p></div>
      <div class="card"><div class="facts">
        <div><span>Rent</span>${eur(l.rent)}</div><div><span>Charges</span>${eur(l.charges)}</div>
        <div><span>Total per month</span><b>${eur(total)}</b></div><div><span>Rooms free</span>${l.rooms_free}</div>
        <div><span>Size</span>${l.size_m2 ? l.size_m2 + ' m²' : 'Not given'}</div><div><span>Furnished</span>${l.furnished ? 'Yes' : 'No'}</div>
        <div><span>Available from</span>${fmtDate(l.available_from)}</div>
      </div></div>
      ${l.description ? `<div class="card"><h3>About the flat</h3><p style="white-space:pre-line">${esc(l.description)}</p></div>` : ''}
    </div>
    <div class="stack sticky">${compat}</div>
  </div>`;
  const box = app.querySelector('#applyBox');
  if (box) drawApply(box, l, applied);
}

function drawApply(box, l, applied) {
  if (applied) {
    box.innerHTML = `<h3>Application sent</h3><p class="muted">Status: <span class="tag ${applied.status === 'accepted' ? 'tag-ok' : applied.status === 'declined' ? 'tag-bad' : ''}">${esc(applied.status)}</span></p><a href="#/me">See my applications</a>`;
    return;
  }
  box.innerHTML = `<h3>Apply for this room</h3>
    <form id="ap"><div class="field"><label for="msg">Message to the landlord</label><textarea id="msg" name="message" maxlength="1000" placeholder="Hi! I'm starting at ESSEC in January and..."></textarea></div>
    <div class="field"><label for="mi">Move-in date</label><input id="mi" name="move_in" type="date" value="${esc(state.lifestyle?.move_in || '')}"></div>
    <button class="btn btn-main" style="width:100%">Apply</button>
    <p class="hint" style="margin-top:8px">The landlord sees your first name, match score and lifestyle answers. Never your age or gender.</p></form>`;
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

async function pageMe() {
  const app = view();
  renderNav('me');
  if (!state.user) return go('/login');
  if (!state.profile) return go('/profile');
  if (isLandlord()) return go('/landlord');
  const { data, error } = await sb.from('applications').select('id,status,score,created_at,listing_id,listings(title,city,district)').eq('tenant_id', state.user.id).order('created_at', { ascending: false });
  if (app !== view()) return;
  app.innerHTML = `<h1>My applications</h1>
    <div class="card">${error ? `<div class="err">${esc(error.message)}</div>` : data.length ? data.map((a) => `
      <div class="app-row"><div><b>${a.listings ? `<a href="#/flat/${esc(a.listing_id)}">${esc(a.listings.title)}</a>` : 'Room no longer listed'}</b>
        <div class="muted">${a.listings ? esc(a.listings.district + ', ' + a.listings.city) + ' · ' : ''}Sent ${fmtDate(a.created_at.slice(0, 10))}${a.score != null ? ` · ${a.score}% match` : ''}</div></div>
        <span class="tag ${a.status === 'accepted' ? 'tag-ok' : a.status === 'declined' ? 'tag-bad' : ''}">${esc(a.status)}</span></div>`).join('')
      : `<div class="empty"><p>No applications yet.</p><a class="btn btn-main" href="#/flats">Browse rooms</a></div>`}</div>
    <p class="muted" style="margin-top:16px">Signed in as ${esc(state.profile?.first_name)}. <a href="#/quiz">Update my quiz answers</a> · <a href="#/logout">Log out</a></p>`;
}

function switchRolePrompt(to) {
  const app = view();
  app.innerHTML = `<div class="narrow card"><h2>${to === 'tenant' ? 'Looking for a room too?' : 'Have a room to fill?'}</h2>
    <p class="muted">Your account is set up as a ${esc(state.profile.role)}. You can switch at any time.</p>
    <button class="btn btn-main" id="sw">Switch to ${to === 'tenant' ? 'tenant' : 'landlord'} space</button></div>`;
  app.querySelector('#sw').onclick = async () => {
    const { error } = await sb.from('profiles').update({ role: to }).eq('id', state.user.id);
    if (error) return toast(friendly(error));
    await loadMe(); afterLogin();
  };
}

async function pageLandlord() {
  const app = view();
  renderNav('landlord');
  if (!state.user) return go('/login?role=landlord');
  if (!state.profile) return go('/profile');
  if (!isLandlord()) return switchRolePrompt('landlord');
  const [{ data: ls }, { data: apps }] = await Promise.all([
    sb.from('listings').select('*').eq('landlord_id', state.user.id).order('created_at', { ascending: false }),
    sb.rpc('landlord_applications'),
  ]);
  if (app !== view()) return;
  const pending = (apps || []).filter((a) => a.status === 'sent').length;
  app.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h1 style="margin:0">Hi ${esc(state.profile.first_name)}</h1><div class="actions"><a class="btn btn-main" href="#/landlord/new">+ New listing</a><a class="btn btn-ghost" href="#/logout">Log out</a></div></div>
    <section style="margin-top:24px"><h2>Applications ${pending ? `<span class="tag">${pending} new</span>` : ''}</h2>
      <div class="card">${(apps || []).length ? apps.map((a) => `
        <div class="app-row"><div><b>${esc(a.first_name)}</b> <span class="pct" style="color:${bandColor(a.score ?? 0)}">${a.score ?? '?'}% match</span>
          <div class="muted">${esc(a.listing_title)} · ${TIDY[a.tidiness] || ''} · ${RHYTHM[a.rhythm] || ''} · Guests ${GUESTS[a.guests]?.toLowerCase() || ''}${a.smoker ? ' · Smoker' : ''}${a.move_in ? ' · Move in ' + fmtDate(a.move_in) : ''}</div>
          ${a.message ? `<div style="margin-top:6px">“${esc(a.message)}”</div>` : ''}</div>
          <div class="actions">${a.status === 'sent' ? `<button class="btn btn-ok btn-small" data-dec="accepted" data-id="${esc(a.id)}">Accept</button><button class="btn btn-bad btn-small" data-dec="declined" data-id="${esc(a.id)}">Decline</button>` : `<span class="tag ${a.status === 'accepted' ? 'tag-ok' : 'tag-bad'}">${esc(a.status)}</span>`}</div></div>`).join('')
        : '<div class="empty">No applications yet. They appear here as soon as a tenant applies.</div>'}</div>
      <p class="hint">You see each applicant's match score and lifestyle answers, never their age or gender. You keep the final decision.</p></section>
    <section style="margin-top:24px"><h2>My listings</h2>
      ${(ls || []).length ? `<div class="grid">${ls.map((l) => `<div class="stack">${listingCard(l, null, null, false)}
        <div class="actions"><span class="tag ${l.status === 'open' ? 'tag-ok' : ''}">${l.status === 'open' ? 'Live' : 'Filled'}</span>
        <button class="btn btn-ghost btn-small" data-toggle="${esc(l.id)}" data-st="${l.status}">${l.status === 'open' ? 'Mark as filled' : 'Reopen'}</button></div></div>`).join('')}</div>`
        : '<div class="card empty"><p>No listings yet.</p><a class="btn btn-main" href="#/landlord/new">Post your first room</a></div>'}</section>`;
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

function mateFields(n) {
  return `<div class="mate-form" data-mate="${n}"><div style="display:flex;justify-content:space-between"><b>Flatmate ${n + 1}</b><button type="button" class="btn btn-small btn-bad" data-rm="${n}">Remove</button></div>
    <div class="row"><div class="field"><label>First name</label><input name="m${n}_first_name" required maxlength="40"></div>
    <div class="field"><label>Age <span class="hint">(optional)</span></label><input name="m${n}_age" type="number" min="18" max="99"></div></div>
    <div class="field"><label>Studies or job <span class="hint">(optional)</span></label><input name="m${n}_occupation" maxlength="60" placeholder="ESSEC student"></div>
    <div class="row"><div class="field"><label>Tidiness (1 relaxed, 5 spotless)</label><select name="m${n}_tidiness">${[1, 2, 3, 4, 5].map((v) => `<option ${v === 3 ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="field"><label>Rhythm</label><select name="m${n}_rhythm">${Object.entries(RHYTHM).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div></div>
    <div class="row"><div class="field"><label>Guests (1 rarely, 5 often)</label><select name="m${n}_guests">${[1, 2, 3, 4, 5].map((v) => `<option ${v === 3 ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="field"><label>Smoker</label><select name="m${n}_smoker"><option value="false">No</option><option value="true">Yes</option></select></div></div>
    <label class="check"><input type="checkbox" name="m${n}_consent" required><span>This flatmate agreed to appear on the listing (first name, age, studies and lifestyle summary).</span></label></div>`;
}

async function pageNewListing() {
  const app = view();
  renderNav('landlord');
  if (!state.user) return go('/login?role=landlord');
  if (!state.profile) return go('/profile');
  if (!isLandlord()) return switchRolePrompt('landlord');
  let mates = [0];
  app.innerHTML = `<div class="narrow" style="max-width:720px"><p><a href="#/landlord">← My listings</a></p><h1>New listing</h1><div id="err"></div>
  <form id="f" class="stack" novalidate>
    <div class="card"><h3>The room</h3>
      <div class="field"><label for="t">Title</label><input id="t" name="title" required maxlength="80" placeholder="Bright room in a 3-bed flat near ESSEC"></div>
      <div class="row"><div class="field"><label for="ci">City</label><select id="ci" name="city">${CITIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div class="field"><label for="d">Neighbourhood</label><input id="d" name="district" required placeholder="Grand Centre"></div></div>
      <div class="row"><div class="field"><label for="r">Rent per month (€)</label><input id="r" name="rent" type="number" inputmode="numeric" min="100" required></div>
      <div class="field"><label for="ch">Charges per month (€)</label><input id="ch" name="charges" type="number" inputmode="numeric" min="0" value="0"></div></div>
      <div class="row"><div class="field"><label for="rf">Rooms free</label><input id="rf" name="rooms_free" type="number" min="1" max="10" value="1"></div>
      <div class="field"><label for="s">Flat size (m²)</label><input id="s" name="size_m2" type="number" min="5" max="400"></div></div>
      <div class="row"><div class="field"><label for="av">Available from</label><input id="av" name="available_from" type="date"></div>
      <div class="field"><label for="fu">Furnished</label><select id="fu" name="furnished"><option value="true">Yes</option><option value="false">No</option></select></div></div>
      <div class="field"><label for="ph">Photo link <span class="hint">(optional, starts with https://)</span></label><input id="ph" name="photo_url" type="url" placeholder="https://..."></div>
      <div class="field"><label for="de">Description</label><textarea id="de" name="description" maxlength="1500"></textarea></div>
    </div>
    <div class="card"><h3>Who already lives there</h3><p class="muted">Tenants are matched against these people. Ask each flatmate for their answers and consent.</p>
      <div id="mates"></div><button type="button" class="btn btn-ghost btn-small" id="add">+ Add a flatmate</button></div>
    <button class="btn btn-main">Publish listing</button>
  </form></div>`;
  const box = app.querySelector('#mates');
  const drawMates = () => {
    box.innerHTML = mates.map((n) => mateFields(n)).join('');
    box.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { mates = mates.filter((m) => m !== +b.dataset.rm); drawMates(); });
  };
  drawMates();
  app.querySelector('#add').onclick = () => { mates.push(Math.max(-1, ...mates) + 1); drawMates(); };
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target; const f = Object.fromEntries(new FormData(form));
    const err = app.querySelector('#err');
    const bad = (m) => { err.innerHTML = `<div class="err">${esc(m)}</div>`; window.scrollTo(0, 0); };
    if (!f.title?.trim() || !f.district?.trim() || !f.rent) return bad('Please fill in title, neighbourhood and rent.');
    for (const n of mates) {
      if (!f[`m${n}_first_name`]?.trim()) return bad('Each flatmate needs a first name.');
      if (!form.elements[`m${n}_consent`].checked) return bad('Each flatmate must agree to appear on the listing.');
    }
    const btn = e.submitter || form.querySelector('button:not([type=button])'); btn.disabled = true;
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
      if (me) { btn.disabled = false; return bad('Listing saved but flatmates failed: ' + friendly(me)); }
    }
    toast('Your listing is live'); go('/landlord');
  };
}

// ---------- router ----------
async function route() {
  const { parts, q } = parseHash();
  current = document.createElement('div');
  root.replaceChildren(current);
  const app = current;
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
    app.innerHTML = `<div class="card"><div class="err">Something went wrong: ${esc(e.message || e)}</div><a href="#/">Back to home</a></div>`;
  }
}

if (!cfg.url || !cfg.key || cfg.url.includes('YOUR')) {
  root.innerHTML = '<div class="card err">Homemates is not connected to its database yet (config.js).</div>';
} else {
  await loadMe();
  window.addEventListener('hashchange', route);
  route();
}
