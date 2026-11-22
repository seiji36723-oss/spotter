// 前からの動きの確認（ひと月の練習・休憩の終わりのビーと⏭・朝4時・画面の幅・Android への受け渡し・通常版と改訂版の記録の分け方）
const { chromium } = await import(process.argv[2] + '/playwright/index.mjs');
const BASE = process.argv[3] || 'http://localhost:8765/kaitei/';
const P = BASE.includes('kaitei') ? 'kaitei_' : '';
const b = await chromium.launch();
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '○ ' : '× ') + m); };
async function page(time, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: opt.w || 390, height: 844 }, timezoneId: 'Asia/Tokyo' });
  await ctx.addInitScript((native) => {
    window.__o = []; window.__up = [];
    const AC = window.AudioContext, oc = AC.prototype.createOscillator;
    AC.prototype.createOscillator = function () { const o = oc.call(this), st = o.start.bind(o), c = this; const r = {}; window.__o.push(r); o.start = (w) => { r.hz = o.frequency.value; return st(w); }; return o; };
    navigator.vibrate = () => true;
    if (native) window.SpotterNative = { update(j) { window.__up.push(JSON.parse(j)); }, takeActions() { return '[]'; } };
  }, !!opt.native);
  await ctx.clock.install({ time: new Date(time) });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(BASE); await ctx.clock.runFor(2500);
  p.ctx = ctx; p.cur = () => p.evaluate((P) => JSON.parse(localStorage.getItem(P + 'cz_current')), P);
  return p;
}
console.log('【ひと月の練習】');
{
  const p = await page('2026-10-01T19:00:00+09:00');
  const kinds = {}; let walkOnRest = 0, restDays = 0;
  for (let d = 1; d <= 31; d++) {
    await p.ctx.clock.setSystemTime(new Date(`2026-10-${String(d).padStart(2, '0')}T19:00:00+09:00`)); await p.reload(); await p.ctx.clock.runFor(2500);
    const c = await p.cur();
    if (c.type === 'rest') { restDays++; if (await p.isVisible('[data-act="walk-m"]')) walkOnRest++; continue; }
    if (d === 7 || d === 21) { await p.click('[data-act="skip-open"]'); await p.click('[data-act="skip"][data-v="rain"]'); await p.ctx.clock.runFor(300); if (await p.isVisible('[data-act="walk-m"]')) walkOnRest++; }
    else if (d === 14) { await p.click('[data-act="skip-open"]'); await p.click('[data-act="skip"][data-v="cant"]'); await p.ctx.clock.runFor(300); continue; }
    for (let k = 0; k < 14; k++) { const bt = await p.$('[data-act="check-all"][aria-pressed="false"]'); if (!bt) break; await bt.click(); await p.ctx.clock.runFor(200); }
    if (await p.isVisible('[data-act="finish"]')) { await p.click('[data-act="finish"]'); await p.ctx.clock.runFor(300); }
  }
  const logs = await p.evaluate((P) => JSON.parse(localStorage.getItem(P + 'cz_logs')), P);
  logs.forEach(s => { kinds[s.type] = (kinds[s.type] || 0) + 1; });
  const pl = logs.flatMap(s => s.items.filter(i => i.exId.startsWith('plank')).map(i => `${i.exId === 'plank_leg' ? '片足' : ''}${i.sets.map(x => x.r).join('・')}`));
  console.log(`  記録 ${logs.length}回`, JSON.stringify(kinds), `休みの日 ${restDays}日`);
  console.log('  プランクの記録の流れ:', pl.join(' → '));
  ok(logs.length >= 18 && kinds.home === 2, 'ひと月分の記録が残る（雨の日2回は家で）');
  ok(walkOnRest === 0, '休みの日・雨の日に早歩きの欄が出ない');
  ok(pl.every(x => x.split('・').every(n => +n.replace(/\D/g, '') <= 60)), 'プランクは60秒を超えない');
  ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(';'));
  await p.ctx.close();
}
console.log('【休憩の終わりのビー・⏭】');
{
  const p = await page('2026-10-26T10:00:00+09:00');
  await p.locator('[data-act=check][data-i="0"][data-j="0"]').click();
  const rs = (await p.cur()).restSec; await p.evaluate(() => { window.__o = []; });
  await p.ctx.clock.runFor(rs * 1000 - 1500); let o = await p.evaluate(() => window.__o.filter(x => x.hz)); ok(o.length === 0, '休憩中は鳴らない');
  await p.ctx.clock.runFor(2500); o = await p.evaluate(() => window.__o.filter(x => x.hz)); ok(o.length === 1 && o[0].hz === 520, '休憩の目安でビー');
  await p.locator('[data-act=check][data-i="0"][data-j="1"]').click(); await p.ctx.clock.runFor(3000); await p.evaluate(() => { window.__o = []; });
  ok(await p.isVisible('#statSkip'), '休憩中は ⏭ が出る');
  await p.locator('#statSkip').click(); await p.ctx.clock.runFor(rs * 1000 + 2000);
  o = await p.evaluate(() => window.__o.filter(x => x.hz)); ok(o.length === 0, '⏭ で飛ばした休憩は鳴らない');
  ok(/セット中/.test(await p.locator('#stat').innerText()), '⏭ で次のセットへ');
  ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(';'));
  await p.ctx.close();
}
console.log('【朝4時で日付が変わる】');
{
  const p = await page('2026-11-12T01:30:00+09:00');
  ok((await p.cur()).date === '2026-11-11', '夜中1:30はまだ前の日');
  await p.ctx.clock.runFor(2.6 * 3600e3); await p.ctx.clock.runFor(61000);
  ok((await p.cur()).date === '2026-11-12', '開いたまま4時を過ぎると次の日');
  await p.ctx.close();
}
console.log('【画面の幅（プランク中の上のバー）】');
for (const w of [320, 390]) {
  const p = await page('2026-10-26T10:00:00+09:00', { w });
  const c = await p.cur(); const pi = c.items.findIndex(x => x.exId === 'plank');
  await p.locator(`[data-act=start][data-i="${pi}"]`).click(); await p.ctx.clock.runFor(1000);
  const m = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); const a = r('#stat'), k = r('#statSkip'), f = r('.ft-box'); return { over: a.right > f.left + 0.5 || (k.width && k.right > f.left + 0.5), sx: document.documentElement.scrollWidth > innerWidth, ft: document.querySelector('.ft-box').innerText.replace(/\s+/g, ' ') }; });
  ok(!m.over && !m.sx, `幅${w}：重ならない・はみ出さない（${m.ft}）`);
  await p.ctx.close();
}
console.log('【Android への受け渡し】');
{
  const p = await page('2026-10-26T10:00:00+09:00', { native: true });
  await p.locator('[data-act=start][data-i="0"]').click(); await p.ctx.clock.runFor(300);
  await p.evaluate(() => window.spotterAction('done')); await p.ctx.clock.runFor(300);
  const tl = await p.evaluate(() => window.__up[window.__up.length - 1]);
  ok(/休憩/.test(tl.segs[0].t) && tl.segs[0].restEnd && tl.segs[0].acts.includes('skip'), `通知の完了で休憩へ（${tl.segs.map(x => x.t).join(' → ')}）`);
  await p.evaluate(() => window.spotterAction('skip')); await p.ctx.clock.runFor(300);
  const t2 = await p.evaluate(() => window.__up[window.__up.length - 1]); ok(t2.segs[0].t === 'セット中', '通知の飛ばすで次のセットへ');
  ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(';'));
  await p.ctx.close();
}
console.log(fails ? `\n失敗 ${fails}件` : '\nすべて通過');
await b.close();
