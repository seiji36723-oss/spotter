// ブラウザなしで（Node だけで）プランクの進め方と難易度カードを確かめる。DOM はダミー
// 使い方：node tests/plank-levels-node.mjs kaitei/index.html（通常版なら index.html）
import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(process.argv[2], 'utf8');
const start = html.indexOf('<script>') + 8, end = html.indexOf('</script>', start);
let js = html.slice(start, end);
const tail = js.lastIndexOf('})();');
js = js.slice(0, tail) + `globalThis.__t = { plankStep, makeItem, exCardHTML, setPlankLevel, swapItem, lvHTML,
  pkStart, pkTick, setLogs: (l) => { logs = l; }, setCur: (c) => { cur = c; }, getCur: () => cur, EX, todayIso, settings };\n` + js.slice(tail);
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : (k === 'then' ? (() => any()) : any()), apply: () => any(), construct: () => any(), set: () => true });
const store = {}; const els = {}; const vib = [];
const el = (sel) => els[sel] || (els[sel] = new Proxy({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, addEventListener() {}, style: {}, dataset: {} }, { get: (t, k) => (k in t ? t[k] : any()), set: (t, k, v) => { t[k] = v; return true; } }));
const ctx = { console, Date, Math, JSON, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  document: new Proxy({}, { get: (t, k) => k === 'querySelector' || k === 'getElementById' ? (q) => el(q) : any() }), navigator: new Proxy({ vibrate: (pt) => { vib.push(pt); return true; } }, { get: (t, k) => (k in t ? t[k] : any()) }), location: { protocol: 'file:', hostname: '', href: '', pathname: '/kaitei/', search: '' }, matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, AudioContext: undefined, Notification: undefined, URLSearchParams, Intl, Number, String, Array, Object, Set, Map, Symbol, Proxy, Promise, RegExp, Error, encodeURIComponent, decodeURIComponent, isFinite, parseFloat, parseInt, structuredClone };
Object.assign(ctx, { scrollTo() {}, scrollBy() {}, innerWidth: 390, innerHeight: 844, visualViewport: any(), getComputedStyle: () => any(), performance: { now: () => Date.now() }, Image: function () { return any(); }, fetch: () => any(), alert() {}, confirm: () => false, open() {}, devicePixelRatio: 2, screen: any(), history: any(), CSS: any(), queueMicrotask: () => {}, BroadcastChannel: undefined, ResizeObserver: function () { return any(); }, IntersectionObserver: function () { return any(); }, MutationObserver: function () { return any(); } });
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
try { vm.runInContext(js, ctx); } catch (e) { console.log('init error (ignored if harmless):', e.message); }
const T = ctx.__t; if (!T) { console.log('no hook'); process.exit(1); }
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '○ ' : '× ') + m); };
const day = (date, items) => ({ v: 5, id: 's' + date, date, type: 'strength', day: 'U', startedAt: Date.parse(date + 'T10:00:00+09:00'), endedAt: Date.parse(date + 'T11:00:00+09:00'), items });
const pl = (sets, ex = 'plank', mix) => ({ exId: ex, unit: 'sec', ...(mix ? { mix } : {}), sets: sets.map(r => ({ w: null, r })) });
const today = T.todayIso(); const ago = (n) => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const NM = { plank: 'プランク', plank_leg: '片足上げ', plank_arm: '片手上げ', plank_x: '片手片足' };
function next(logs) { T.setLogs(logs); const it = T.makeItem(T.EX.plank, 'abs', 'abs', 2, false); return { ex: it.exId, mix: it.mix || 0, reps: it.sets.map(s => s.r), text: it.sug.text.replace(/<[^>]+>/g, '') }; }
const cases = [
  [[day(ago(2), [pl([45, 40])])], '45・40', r => r.ex === 'plank' && r.reps.join() === '45,45'],
  [[day(ago(2), [pl([60, 55])])], '60・55（いまのセージさん）', r => r.ex === 'plank' && r.reps.join() === '60,60'],
  [[day(ago(2), [pl([58, 56])])], '58・56（5秒足しても60秒まで）', r => r.ex === 'plank' && r.reps.join() === '58,60'],
  [[day(ago(2), [pl([60, 58])])], '60・58', r => r.ex === 'plank' && r.reps.join() === '60,60'],
  [[day(ago(2), [pl([60, 60])])], '60・60', r => r.ex === 'plank' && r.reps.join() === '60,60,40'],
  [[day(ago(2), [pl([60, 60, 50])])], '60・60・50', r => r.ex === 'plank' && r.reps.join() === '60,60,55'],
  [[day(ago(2), [pl([60, 60, 60])])], '60・60・60', r => r.ex === 'plank_leg' && r.reps.join() === '30,30,30'],
  [[day(ago(2), [pl([30, 30, 30], 'plank_leg')])], '片足 30・30・30', r => r.ex === 'plank_leg' && r.reps.join() === '35,30,30'],
  [[day(ago(2), [pl([60, 60, 60], 'plank_leg')])], '片足 60・60・60', r => r.ex === 'plank_arm' && r.reps.join() === '30,30,30'],
  [[day(ago(2), [pl([45, 40, 40], 'plank_arm')])], '片手 45・40・40', r => r.ex === 'plank_arm' && r.reps.join() === '45,45,40'],
  [[day(ago(2), [pl([60, 60, 60], 'plank_arm')])], '片手 60・60・60', r => r.ex === 'plank_x' && r.reps.join() === '30,30,30'],
  [[day(ago(2), [pl([60, 60, 60], 'plank_x')])], '片手片足 60・60・60（いちばん上）', r => r.ex === 'plank_x' && r.reps.every(x => x === 60)],
  [[day(ago(5), [pl([60, 60, 60], 'plank_leg')]), day(ago(2), [pl([40, 40, 40])])], '片足のあと、ふつう 40・40・40 に戻した', r => r.ex === 'plank' && r.reps.join() === '45,40,40'],
  [[day(ago(2), [pl([30, 25], 'plank_leg')])], '自分で選んだ片足 30・25（2セット）', r => r.ex === 'plank_leg' && r.reps.join() === '30,30'],
  [[day(ago(2), [pl([60, 60], 'plank_leg')])], '片足 60・60（2セット）', r => r.ex === 'plank_leg' && r.reps.join() === '60,60,40'],
];
console.log('【自動の進め方】前回 → 今日');
for (const [logs, label, check] of cases) { const r = next(logs); ok(check(r), `${label} → ${NM[r.ex]}${r.mix ? `(最後${r.mix}秒)` : ''} ${r.reps.join('・')}秒「${r.text}」`); }
console.log('【難易度を選ぶ】');
T.setLogs([day(ago(2), [pl([60, 55])])]);
const item = T.makeItem(T.EX.plank, 'abs', 'abs', 2, false);
const base = () => ({ ver: 6, date: today, type: 'strength', course: T.settings.course || 'belly', gym: T.settings.gym || 'choco', createdAt: Date.now(), focus: null });
T.setCur({ ...base(), items: [item] });
let h = T.exCardHTML(T.getCur().items[0], 0);
const chips = [...h.matchAll(/data-act="pk-lv" data-i="0" data-v="(\w+)" aria-pressed="(\w+)">([^<]+)</g)].map(m => [m[1], m[2], m[3]]);
ok(chips.length === 4 && chips[0][1] === 'true', `カードに難易度4つ：${chips.map(c => c[2] + (c[1] === 'true' ? '●' : '')).join(' / ')}`);
T.setPlankLevel(0, 'plank_leg'); let it = T.getCur().items[0];
ok(it.exId === 'plank_leg' && it.sets.map(s => s.r).join() === '30,30', `片足上げを選ぶ → ${NM[it.exId]} ${it.sets.map(s => s.r).join('・')}秒「${it.sug.text.replace(/<[^>]+>/g, '')}」`);
T.setPlankLevel(0, 'plank'); it = T.getCur().items[0];
ok(it.exId === 'plank' && it.sets.map(s => s.r).join() === '60,60', `ふつうに戻す → ${it.sets.map(s => s.r).join('・')}秒`);
T.setPlankLevel(0, 'plank_x'); it = T.getCur().items[0]; it.sets[0].done = true;
h = T.exCardHTML(it, 0);
ok(!/pk-lv/.test(h), '1セット終えたら難易度は出ない');
T.setPlankLevel(0, 'plank'); ok(T.getCur().items[0].exId === 'plank_x', '終えたあとは変えられない');
T.setCur({ ...base(), items: [T.makeItem(T.EX.plank, 'abs', 'abs', 2, false), T.makeItem(T.EX.ab_crunch, 'abs', 'abs', 2, false)] });
ok(!/pk-lv/.test(T.exCardHTML(T.getCur().items[1], 1)), 'プランク以外のカードには出ない');

console.log(fails ? `\n失敗 ${fails}件` : '\nすべて通過');
