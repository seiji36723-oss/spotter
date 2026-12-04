// プランクの音（5秒の「チ」・休憩の終わりのビー・セットの終わりは音なし）と、伸ばし方（60秒まで→3セット目→片足上げ→片手上げ→片手片足）、難易度を自分で選ぶ
const { chromium } = await import(process.argv[2] + '/playwright/index.mjs');
const BASE = process.argv[3] || 'http://localhost:8765/kaitei/';
const P = BASE.includes('kaitei') ? 'kaitei_' : '';
const b = await chromium.launch();
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '○ ' : '× ') + m); };
async function page(init = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Tokyo' });
  await ctx.addInitScript(({ native }) => {
    window.__o = []; window.__vib = []; window.__up = [];
    const AC = window.AudioContext, oc = AC.prototype.createOscillator;
    AC.prototype.createOscillator = function () { const o = oc.call(this), st = o.start.bind(o), sp = o.stop.bind(o), c = this; const r = { wall: Date.now() }; window.__o.push(r);
      o.start = (w) => { r.hz = o.frequency.value; r.at = +(w - c.currentTime).toFixed(2); return st(w); }; o.stop = (w) => { r.len = +(w - c.currentTime - r.at).toFixed(2); return sp(w); }; return o; };
    navigator.vibrate = (p) => { window.__vib.push({ p, wall: Date.now() }); return true; };
    if (native) window.SpotterNative = { update(j) { window.__up.push(JSON.parse(j)); }, takeActions() { return '[]'; } };
  }, init);
  await ctx.clock.install({ time: new Date(init.time || '2026-10-26T10:00:00+09:00') });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  if (init.logs || init.settings) {
    await p.goto(BASE); await ctx.clock.runFor(500);
    await p.evaluate(({ P, logs, settings }) => {
      if (logs) localStorage.setItem(P + 'cz_logs', JSON.stringify(logs));
      if (settings) { const s = JSON.parse(localStorage.getItem(P + 'cz_settings')); Object.assign(s, settings); localStorage.setItem(P + 'cz_settings', JSON.stringify(s)); }
      localStorage.removeItem(P + 'cz_current');
    }, { P, logs: init.logs, settings: init.settings });
  }
  await p.goto(BASE); await ctx.clock.runFor(2500);
  p.ctx = ctx;
  p.cur = () => p.evaluate((P) => JSON.parse(localStorage.getItem(P + 'cz_current')), P);
  p.take = async () => { const o = await p.evaluate(() => window.__o.filter(x => x.at !== undefined)), v = await p.evaluate(() => window.__vib); await p.evaluate(() => { window.__o = []; window.__vib = []; }); return { o, v }; };
  p.ft = async () => (await p.locator('.ft-box').innerText()).replace(/\s+/g, ' ').trim();
  return p;
}
const ticks = (o) => o.filter(x => x.hz === 880).length, bee = (o) => o.filter(x => x.hz === 520).length, pee = (o) => o.filter(x => x.hz === 1050).length;

console.log('【音：自動で始める】');
{
  const p = await page();
  const c = await p.cur(); const pi = c.items.findIndex(x => x.exId === 'plank');
  await p.take();
  await p.locator(`[data-act=start][data-i="${pi}"]`).click(); await p.ctx.clock.runFor(300);
  const pk = (await p.cur()).pk;
  let r = await p.take(); let f = await p.ft();
  await p.ctx.clock.runFor(4500); r = { o: r.o.concat((await p.take()).o) };
  ok(ticks(r.o) === 5 && bee(r.o) === 0, `1セット目の前：「チ」が5回（${ticks(r.o)}回、最初は「${f}」）`);
  await p.ctx.clock.runFor(1000); f = await p.ft(); ok(/1\/2 0:(20|19)/.test(f), `5秒たってセットが始まる（${f}）`);
  await p.ctx.clock.runFor(pk.secs[0] * 1000); r = await p.take();
  ok(r.o.length === 0, `セットの終わりは音なし（${JSON.stringify(r.o)}）`);
  ok(r.v.length === 1 && JSON.stringify(r.v[0].p) === '[300]', `セットの終わりは短く振動だけ（${JSON.stringify(r.v.map(x => x.p))}）`);
  ok(await p.locator(`.check.up[data-i="${pi}"]`).count() === 1, '完了ボタンは光る');
  await p.ctx.clock.runFor(pk.rs * 1000 - 1500); r = await p.take(); ok(r.o.length === 0, `休憩中は鳴らない（${JSON.stringify(r.o)}）`);
  await p.ctx.clock.runFor(4800); r = await p.take(); f = await p.ft();
  ok(bee(r.o) === 1 && ticks(r.o) === 4, `休憩の終わりに「ビー」、続けて「チ」が4回（ビー${bee(r.o)}・チ${ticks(r.o)}）`);
  ok(r.o.length && r.o[0].hz === 520, '最初に鳴るのが「ビー」');
  await p.ctx.clock.runFor(1200); f = await p.ft(); ok(/2\/2/.test(f), `休憩が終わって5秒で2セット目（${f}）`);
  ok(pee(r.o) === 0, '「ピーーー」はもう鳴らない');
  ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(';'));
  await p.ctx.close();
}
console.log('【音：▶ を押して始める】');
{
  const p = await page({ settings: { pkAuto: false } });
  const c = await p.cur(); const pi = c.items.findIndex(x => x.exId === 'plank');
  await p.locator(`[data-act=start][data-i="${pi}"]`).click(); await p.ctx.clock.runFor(300);
  const pk = (await p.cur()).pk;
  await p.ctx.clock.runFor((5 + pk.secs[0] + pk.rs) * 1000 - 800); await p.take();
  await p.ctx.clock.runFor(1500); let r = await p.take();
  ok(bee(r.o) === 1, `休憩の終わりに「ビー」（${bee(r.o)}回）`);
  await p.ctx.clock.runFor(8000); r = await p.take(); ok(r.o.length === 0, `そのあとは待つ（音なし、${await p.ft()}）`);
  await p.locator(`[data-act=start][data-i="${pi}"]`).click(); await p.ctx.clock.runFor(4800); r = await p.take();
  ok(ticks(r.o) === 5 && bee(r.o) === 0, `▶ を押すと「チ」が5回（${ticks(r.o)}回）`);
  ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(';'));
  await p.ctx.close();
}
console.log('【Android アプリに渡す段階】');
{
  const p = await page({ native: true });
  const c = await p.cur(); const pi = c.items.findIndex(x => x.exId === 'plank');
  await p.locator(`[data-act=start][data-i="${pi}"]`).click(); await p.ctx.clock.runFor(300);
  const tl = await p.evaluate(() => window.__up[window.__up.length - 1]);
  const d = tl.segs.map(x => `${x.t}(${(x.e - x.s) / 1000 || '-'}秒${x.beep ? `・チ${x.beepFrom ? '2回目から' : ''}` : ''}${x.alarm ? '・終わり振動' : ''}${x.restEnd ? '・終わりビー' : ''})`).join(' → ');
  console.log('  ' + d);
  ok(tl.segs[0].beep && tl.segs[0].e - tl.segs[0].s === 5000 && !tl.segs[0].beepFrom, '1セット目の準備は5秒・「チ」は1回目から');
  ok(tl.segs[2].restEnd && tl.segs[3].beepFrom === 1, '休憩の終わりにビー、2セット目の準備は「チ」を2回目から');
  ok((await p.evaluate(() => window.__o.length)) === 0, 'ページ側では鳴らさない');
  await p.ctx.close();
}
console.log('【伸ばし方】');
const log = (sets, ex = 'plank', date = '2026-10-23') => [{ v: 5, id: 's' + date, date, type: 'strength', day: 'U', startedAt: Date.parse(date + 'T10:00:00+09:00'), endedAt: Date.parse(date + 'T11:00:00+09:00'), items: [{ exId: ex, unit: 'sec', sets: sets.map(r => ({ w: null, r })) }] }];
async function plankItem(logs) {
  for (const t of ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29']) {
    const p = await page({ logs, time: t + 'T10:00:00+09:00' });
    const c = await p.cur(); const it = c.items.find(x => /^plank/.test(x.exId));
    const name = it && (await p.locator('.now').filter({ hasText: 'プランク' }).first().innerText().catch(() => ''));
    const errs = p.errs; await p.ctx.close();
    if (it) return { ex: it.exId, reps: it.sets.map(s => s.r), text: it.sug.text.replace(/<[^>]+>/g, ''), errs, card: name };
  }
  return null;
}
const cases = [
  [log([45, 40]), 'プランク 45・40秒', (r) => r.ex === 'plank' && r.reps.length === 2 && r.reps.join() === '45,45'],
  [log([60, 55]), 'プランク 60・55秒', (r) => r.ex === 'plank' && r.reps.join() === '60,60'],
  [log([60, 60]), 'プランク 60・60秒（2セットとも60秒）', (r) => r.ex === 'plank' && r.reps.join() === '60,60,40' && /3セット目を足す/.test(r.text)],
  [log([60, 60, 50]), 'プランク 60・60・50秒', (r) => r.ex === 'plank' && r.reps.join() === '60,60,55'],
  [log([60, 60, 60]), 'プランク 60・60・60秒（3セットとも60秒）', (r) => r.ex === 'plank_leg' && r.reps.join() === '30,30,30' && /片足上げプランク/.test(r.text)],
  [log([30, 30, 30], 'plank_leg'), '片足上げ 30・30・30秒', (r) => r.ex === 'plank_leg' && r.reps.join() === '35,30,30'],
  [log([60, 60, 60], 'plank_leg'), '片足上げ 60・60・60秒', (r) => r.ex === 'plank_arm' && r.reps.join() === '30,30,30' && /片手上げプランク/.test(r.text)],
  [log([45, 40, 40], 'plank_arm'), '片手上げ 45・40・40秒', (r) => r.ex === 'plank_arm' && r.reps.join() === '45,45,40'],
  [log([60, 60, 60], 'plank_arm'), '片手上げ 60・60・60秒', (r) => r.ex === 'plank_x' && r.reps.join() === '30,30,30'],
  [log([60, 60, 60], 'plank_x'), '片手片足 60・60・60秒（いちばん上）', (r) => r.ex === 'plank_x' && r.reps.every(x => x === 60)],
  [log([40, 40, 40], 'plank').concat(log([60, 60, 60], 'plank_leg', '2026-10-20')), '前に片足上げ、最近ふつうに戻した', (r) => r.ex === 'plank' && r.reps.join() === '45,40,40'],
];
for (const [logs, label, check] of cases) {
  const r = await plankItem(logs);
  ok(r && check(r) && !r.errs.length, `前回 ${label} → 今日 ${r ? `${r.ex === 'plank_leg' ? '片足上げプランク' : 'プランク'} ${r.reps.join('・')}秒「${r.text}」` : '（プランクなし）'}`);
}
const NM = { plank: 'プランク', plank_leg: '片足上げ', plank_arm: '片手上げ', plank_x: '片手片足' };
console.log('【難易度を自分で選ぶ】');
for (const t of ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29']) {
  const p = await page({ logs: log([60, 55]), time: t + 'T10:00:00+09:00' });
  let c = await p.cur(); const pi = c.items.findIndex(x => x.exId === 'plank');
  if (pi < 0) { await p.ctx.close(); continue; }
  const chips = p.locator(`[data-act=pk-lv][data-i="${pi}"]`);
  ok(await chips.count() === 4, `カードに難易度が4つ（${(await chips.allInnerTexts()).join('・')}）`);
  ok(await p.locator(`[data-act=pk-lv][data-i="${pi}"][aria-pressed=true]`).innerText() === 'ふつう', 'いまは「ふつう」');
  await p.locator(`[data-act=pk-lv][data-i="${pi}"][data-v=plank_leg]`).click(); await p.ctx.clock.runFor(300);
  c = await p.cur(); let it = c.items[pi];
  ok(it.exId === 'plank_leg' && it.sets.map(s => s.r).join() === '30,30', `片足上げを選ぶ → ${NM[it.exId]} ${it.sets.map(s => s.r).join('・')}秒（セット数はそのまま）`);
  await p.locator(`[data-act=add-set][data-i="${pi}"]`).click(); await p.ctx.clock.runFor(300);
  c = await p.cur(); ok(c.items[pi].sets.length === 3, '＋セットで3セット目を足せる');
  await p.locator(`[data-act=pk-lv][data-i="${pi}"][data-v=plank]`).click(); await p.ctx.clock.runFor(300);
  c = await p.cur(); it = c.items[pi];
  ok(it.exId === 'plank' && it.sets.map(s => s.r).join() === '60,60,60', `ふつうに戻す → ${it.sets.map(s => s.r).join('・')}秒`);
  await p.locator(`[data-act=pk-lv][data-i="${pi}"][data-v=plank_x]`).click(); await p.ctx.clock.runFor(300);
  await p.locator(`[data-act=check][data-i="${pi}"][data-j="0"]`).click(); await p.ctx.clock.runFor(300);
  ok(await p.locator(`[data-act=pk-lv][data-i="${pi}"]`).count() === 0, '1セット終えたら難易度は隠れる');
  await p.screenshot({ path: '/tmp/pk-after.png' });
  ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(';'));
  await p.ctx.close();
  break;
}
console.log(fails ? `\n失敗 ${fails}件` : '\nすべて通過');
await b.close();
