// 改过引擎以后跑一次：重新生成参数表和校验值。给用户的包里放在 dev/。
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {at} from '../engine/page.mjs';
import {fingerprints} from '../engine/project.mjs';
console.log(execFileSync(process.execPath, [at('engine/docs.mjs')], {encoding: 'utf8'}).trim());
const f = fingerprints(); fs.writeFileSync(at('engine/checksums.json'), JSON.stringify(f, null, 1) + '\n'); console.log('校验值 ' + Object.keys(f).length + ' 个文件');
