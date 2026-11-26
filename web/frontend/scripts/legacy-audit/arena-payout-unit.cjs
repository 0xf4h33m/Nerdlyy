// Unit tests for the v6.1 Arena fixes (score cleaning + payout limits). Run:  node scripts/audit/arena-payout-unit.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(require('path').join(__dirname, '..', '..', 'public', 'legacy', 'js', 'pages', 'multiplayer.js'), 'utf8');
function extract(name) { const i = src.indexOf('  function ' + name + '('); if (i < 0) throw new Error('missing ' + name); let d = 0, j = src.indexOf('{', i); const start = i; for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (d === 0) return src.slice(start, k + 1); } } }
const code = extract('cleanScores') + '\n' + extract('applyPayouts');
const calls = [], toasts = [];
const ctx = { S: { demo: false }, meId: 'pme1', AC: { STAKE_OPTIONS: [0, 10, 25, 50] }, N: { progress: { addXp: (a, r) => calls.push([a, r]) } }, U: { toast: (t) => toasts.push(t) }, Math, Number, String, Object, Array, isFinite, validRemotePeerId: (id) => typeof id === 'string' && /^p[a-z0-9]{1,12}$/i.test(id) };
vm.createContext(ctx); vm.runInContext(code, ctx);
let pass = 0, fail = 0; const t = (name, ok, extra) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  -> ' + JSON.stringify(extra))); };
const cs = (raw, fb) => JSON.parse(JSON.stringify(ctx.cleanScores(raw, fb)));
// --- cleanScores
t('numbers pass through', JSON.stringify(cs({ pa: 3, pb: 10 })) === '{"pa":3,"pb":10}', cs({ pa: 3, pb: 10 }));
t('numeric strings become numbers', cs({ pa: '7' }).pa === 7, cs({ pa: '7' }));
t('HTML payload as a score is dropped', !('px' in cs({ px: '<img src=x onerror=alert(1)>' })), cs({ px: '<img src=x onerror=alert(1)>' }));
t('object / array / toString-trick values dropped without throwing', (() => { try { const r = cs({ pa: { toString: 1 }, pb: [1, 2], pc: null, pd: { valueOf: 5 }, pe: true }); return Object.keys(r).length === 0; } catch (e) { return false; } })(), 0);
t('huge numbers are clamped', cs({ pa: 1e12 }).pa === 100000, cs({ pa: 1e12 }));
t('Infinity / NaN dropped', Object.keys(cs({ pa: Infinity, pb: NaN })).length === 0, cs({ pa: Infinity, pb: NaN }));
t('null/array/string input -> fallback', JSON.stringify(cs(null, { pk: 1 })) === '{"pk":1}' && JSON.stringify(cs([1, 2], { pk: 2 })) === '{"pk":2}' && JSON.stringify(cs('<b>', { pk: 3 })) === '{"pk":3}', 0);
t('at most 64 players kept', Object.keys(cs(Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['p' + i, i])))).length === 64, 0);
t('every kept value is a finite integer', Object.values(cs({ pa: 1.6, pb: '2.2', pc: -3 })).every(Number.isInteger), cs({ pa: 1.6, pb: '2.2', pc: -3 }));
// --- applyPayouts (max stake 50 => win <= 100, loss >= -50)
const pay = (arr) => { calls.length = 0; ctx.applyPayouts(arr); return calls.map(c => c[0]); };
t('legit win +100 applied', JSON.stringify(pay([{ id: 'pme1', amount: 100, reason: 'Arena win' }])) === '[100]', calls);
t('legit no-stake win +15 applied', JSON.stringify(pay([{ id: 'pme1', amount: 15 }])) === '[15]', calls);
t('legit loss -50 applied', JSON.stringify(pay([{ id: 'pme1', amount: -50 }])) === '[-50]', calls);
t('+1,000,000,000 XP ignored', JSON.stringify(pay([{ id: 'pme1', amount: 1e9 }])) === '[]', calls);
t('+101 (just over the maximum) ignored', JSON.stringify(pay([{ id: 'pme1', amount: 101 }])) === '[]', calls);
t('-51 (just over the maximum loss) ignored', JSON.stringify(pay([{ id: 'pme1', amount: -51 }])) === '[]', calls);
t('payout for someone else ignored', JSON.stringify(pay([{ id: 'pother', amount: 50 }])) === '[]', calls);
t('NaN / string amount ignored', JSON.stringify(pay([{ id: 'pme1', amount: 'abc' }, { id: 'pme1', amount: null }])) === '[]', calls);
t('null entry does not crash', (() => { try { pay([null, undefined, 5]); return true; } catch (e) { return false; } })(), 0);
t('reason is clipped to 80 chars', (() => { calls.length = 0; ctx.applyPayouts([{ id: 'pme1', amount: 10, reason: 'x'.repeat(500) }]); return calls[0][1].length === 80; })(), calls);
t('demo matches never pay', (() => { ctx.S.demo = true; const r = pay([{ id: 'pme1', amount: 50 }]); ctx.S.demo = false; return r.length === 0; })(), 0);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
