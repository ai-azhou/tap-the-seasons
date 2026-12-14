// 从 options.mjs 生成 AGENTS.md 里的参数表和 docs/ 里的几份清单。node engine/docs.mjs 会写回去。
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {GROUPS, OWN, PART_OPTIONS, TREE_OPTIONS, PARTS, VERBS, SOUNDS, LOOKS} from './options.mjs';
import {PRESETS} from './presets.mjs';
import {at} from './page.mjs';

const range = o => o.type === 'number' ? `${o.def === 'auto' ? '自动' : o.def}，${o.min}–${o.max}${o.unit ? ' ' + o.unit : ''}` : o.type === 'color' ? '自动，"#rrggbb"' : o.type === 'enum' ? `${o.def}；${o.values.join('/')}` : o.type === 'bool' ? `${o.def}` : o.type === 'season' ? '1；季名或第几个' : o.type === 'pair' ? '[左右, 前后]' : o.def || '文字';
const row = (o, g) => `| ${g ? `**${g}**：` : ''}${o.say} | \`${o.path.replace('seasons.*', 'seasons.季').replace('parts.*', 'parts.名').replace('parts.<树>', 'parts.树')}\` | ${range(o)} | ${o.does} | \`${o.view}\` |`;
export const START = '<!-- 参数表开始：由引擎生成，别手改 -->', END = '<!-- 参数表结束 -->';
export function table() {
  const out = [START, '| 用户可能怎么说 | 改哪个字段 | 默认，范围 | 改了会怎样 | 预览 |', '|---|---|---|---|---|'];
  for (const [g, list] of [...GROUPS, ['每样东西', PART_OPTIONS], ['树和花', TREE_OPTIONS]]) list.forEach((o, i) => out.push(row(o, i ? '' : g)));
  out.push(END); return out.join('\n');
}
export const looksTable = () => ['| 名字 | 样子 |', '|---|---|', ...LOOKS.map(k => `| \`${k}\` ${PRESETS[k].name} | ${PRESETS[k].say} |`)].join('\n');
export const partsDoc = () => ['# 零件表', '', '写进 `config.json` 的 `parts` 里，一样东西一项：`"名字": {"type": "种类", …}`。名字自己起，不能重。', '', '| type | 是什么 | 一定要写 | 自己的字段 | 点它能做什么（第一个是默认） | 占地 |', '|---|---|---|---|---|---|', ...Object.entries(PARTS).map(([k, p]) => `| \`${k}\` | ${p.say} | ${p.need.join('、') || '—'} | ${p.own.filter(o => !p.need.includes(o)).join('、') || '—'} | ${[p.click, ...p.verbs.filter(v => v !== p.click)].join('、')} | ${p.foot || '—'} |`), '', '所有零件都能写的 `at`、`yaw`、`size`、`color`、`click`、`sound`、`amount`、`tempo`、`idle`，说明在 `AGENTS.md` 的参数表里。', '', '## 自己的字段', '', '| 字段 | 能写什么 | 做什么 |', '|---|---|---|', ...Object.entries(OWN).map(([k, o]) => `| \`${k}\` | ${o.type === 'number' ? `${o.min}–${o.max}` : o.type === 'enum' ? o.values.join('、') : o.type === 'bool' ? 'true、false' : o.type === 'spots' ? '一串位置' : o.type === 'path' ? '一串 [左右, 前后]' : o.type === 'anchor' ? '名字，或 [左右, 高, 前后]' : '名字'} | ${o.say} |`), '', '## 动作', '', ...Object.entries(VERBS).map(([k, v]) => `- \`${k}\`：${v}`), '', '## 声音', '', ...Object.entries(SOUNDS).filter(([, v]) => v).map(([k, v]) => `- \`${k}\`：${v}`), ''].join('\n');
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const f = at('AGENTS.md'); let s = fs.readFileSync(f, 'utf8'); const a = s.indexOf(START), b = s.indexOf(END); if (a < 0 || b < 0) throw new Error('AGENTS.md 里找不到参数表的起止记号'); s = s.slice(0, a) + table() + s.slice(b + END.length); fs.writeFileSync(f, s); fs.writeFileSync(at('docs/parts.md'), partsDoc()); console.log('写好了：AGENTS.md 的参数表、docs/parts.md，共 ' + s.split('\n').length + ' 行');
}
