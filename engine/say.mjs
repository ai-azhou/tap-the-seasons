// 打印给人和 Agent 看的话，固定几种开头，一眼能分清成没成。
export class Stop extends Error { constructor(list) { super('stop'); this.list = [].concat(list) } }
const t0 = Date.now();
export const log = (...a) => console.log(...a);
export const todo = s => log('▶ ' + s);
export const note = s => log('  提示：' + s);
export const item = s => log('  · ' + s);
export const pass = s => log(`通过：${s}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
export const warn = s => log('注意：' + s);
export const stop = (what, next) => { throw new Stop({what, next}) };
export function printProblems(list) { list.forEach((p, i) => { log(`没过 ${i + 1}：${p.what}`); if (p.next) log(`  下一步：${p.next}`) }) }
export const table = rows => { const w = s => [...String(s)].reduce((n, c) => n + (/[ᄀ-￿]/.test(c) ? 2 : 1), 0), cols = rows[0].map((_, i) => Math.max(...rows.map(r => w(r[i] ?? '')))); for (const r of rows) log('  ' + r.map((c, i) => String(c ?? '') + ' '.repeat(Math.max(0, cols[i] - w(c ?? '')))).join('  ').trimEnd()) };
