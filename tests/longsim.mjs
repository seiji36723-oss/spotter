const { chromium } = await import(process.argv[2] + '/playwright/index.mjs');
const BASE = 'http://localhost:8765/kaitei/';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Tokyo' });
await ctx.addInitScript(() => { navigator.vibrate = () => true; });
await ctx.clock.install({ time: new Date('2026-10-01T19:00:00+09:00') });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(BASE); await ctx.clock.runFor(2500);
const start = Date.parse('2026-10-01T19:00:00+09:00');
for (let d = 0; d < 122; d++) {
  await ctx.clock.setSystemTime(new Date(start + d * 86400e3)); await p.reload(); await ctx.clock.runFor(2000);
  const c = await p.evaluate(() => JSON.parse(localStorage.getItem('kaitei_cz_current')));
  if (c.type === 'rest') continue;
  for (let k = 0; k < 14; k++) { const bt = await p.$('[data-act="check-all"][aria-pressed="false"]'); if (!bt) break; await bt.click(); await ctx.clock.runFor(100); }
  if (await p.isVisible('[data-act="finish"]')) { await p.click('[data-act="finish"]'); await ctx.clock.runFor(200); }
}
const logs = await p.evaluate(() => JSON.parse(localStorage.getItem('kaitei_cz_logs')));
const pl = logs.flatMap(s => s.items.filter(i => i.exId.startsWith('plank')).map(i => `${s.date.slice(5)} ${i.exId === 'plank_leg' ? '片足上げ ' : ''}${i.sets.map(x => x.r).join('・')}`));
console.log('記録', logs.length, '回／プランク', pl.length, '回');
pl.forEach((x, i) => { if (i < 2 || /片足/.test(x) && !/片足/.test(pl[i - 1] || '') || pl[i].split('・').length !== (pl[i - 1] || '').split('・').length || i >= pl.length - 2 || / 60・60/.test(x)) console.log('  ' + x); });
console.log('エラー', errs.length ? errs : 'なし');
await b.close();
