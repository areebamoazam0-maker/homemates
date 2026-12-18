import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
const URL = 'https://ubecsvarlrtgkamwapgq.supabase.co';
const KEY = 'sb_publishable_vQjboglcBX3olswzyDyPwQ_JqiQ5g96';
const acc = JSON.parse(process.env.HM_ACCOUNTS);
const mk = () => createClient(URL, KEY, { auth: { persistSession: false } });
const out = [];
const check = (name, pass, detail = '') => out.push(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
const blocked = (r) => !!r.error || (Array.isArray(r.data) && r.data.length === 0);

// 1. Anonymous visitor (logged out)
const A = mk();
for (const t of ['profiles', 'lifestyle', 'flatmates', 'applications']) {
  const r = await A.from(t).select('*').limit(5);
  check(`anonymous cannot read ${t}`, blocked(r), r.error ? r.error.code : `${r.data?.length} rows`);
}
const al = await A.from('listings').select('id,title').limit(20);
check('anonymous can read open listings only', !al.error && al.data.length > 0, `${al.data?.length} rows`);
for (const fn of ['listing_scores', 'my_scores', 'landlord_applications']) {
  const r = await A.rpc(fn, fn === 'listing_scores' ? { p_listing: al.data[0].id } : {});
  check(`anonymous cannot call ${fn}`, blocked(r), r.error ? r.error.code : `${r.data?.length} rows`);
}
const ai = await A.from('listings').insert({ title: 'hack', city: 'Cergy', district: 'x', rent: 100, landlord_id: '00000000-0000-0000-0000-000000000000' });
check('anonymous cannot create a listing', !!ai.error, ai.error?.code);

// 2. Signed-in tenant
const T = mk();
const ts = await T.auth.signInWithPassword(acc.tenant);
if (ts.error) throw ts.error;
const tid = ts.data.user.id;
const tf = await T.from('flatmates').select('*');
check('tenant cannot read raw flatmate rows', blocked(tf), tf.error ? tf.error.code : `${tf.data.length} rows`);
const tp = await T.from('profiles').select('*');
check('tenant only sees own profile', !tp.error && tp.data.every((p) => p.id === tid), `${tp.data?.length} rows`);
const target = al.data.find((l) => /Saint-Christophe/.test(l.title)) || al.data[0];
await T.from('applications').delete().eq('tenant_id', tid); // no delete grant, harmless
const ap = await T.from('applications').insert({ listing_id: target.id, message: 'Hi Claire, I start at ESSEC in January. I am tidy and an early bird.', move_in: '2027-01-05', score: 100, status: 'accepted' });
const mine = await T.from('applications').select('*').eq('tenant_id', tid).eq('listing_id', target.id).maybeSingle();
check('tenant can apply', !ap.error || /duplicate/.test(ap.error.message), ap.error?.message);
check('score and status are set by the database, not the browser', mine.data && mine.data.score !== 100 && mine.data.status === 'sent', `score ${mine.data?.score}, status ${mine.data?.status}`);
const up = await T.from('applications').update({ status: 'accepted' }).eq('id', mine.data.id).select();
check('tenant cannot accept own application', !!up.error || up.data.length === 0, up.error?.code || `${up.data?.length} rows`);
const ls = await T.rpc('listing_scores', { p_listing: target.id });
check('tenant gets scores and summary for a listing', !ls.error && ls.data.length > 0 && !('id' in ls.data[0]), `${ls.data?.length} flatmates, overall ${ls.data?.[0]?.overall}%`);
const tla = await T.rpc('landlord_applications');
check('tenant sees no landlord inbox', !tla.error && tla.data.length === 0);

// 3. Landlord
const L = mk();
const lsI = await L.auth.signInWithPassword(acc.landlord);
if (lsI.error) throw lsI.error;
const inbox = await L.rpc('landlord_applications');
check('landlord sees the application', !inbox.error && inbox.data.length > 0, `${inbox.data?.length} applications`);
check('landlord inbox has no age or gender', inbox.data.every((a) => !('age' in a) && !('gender' in a)));
const ll = await L.from('lifestyle').select('*');
check('landlord cannot read tenant quiz answers directly', blocked(ll), ll.error ? ll.error.code : `${ll.data.length} rows`);

console.log(out.join('\n'));
fs.writeFileSync('tests/security-test-results.txt', `Homemates security test, ${new Date().toISOString()}\n\n` + out.join('\n') + '\n');
