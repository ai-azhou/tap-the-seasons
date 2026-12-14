#!/usr/bin/env node
// 入口。用法：node kit.mjs <命令>。不写命令会列出全部命令。
const major = +process.versions.node.split('.')[0];
if (major < 20) { console.log('没过：Node 版本是 ' + process.versions.node + '，要 20 以上。\n下一步：到 https://nodejs.org 装最新的 LTS 版，再运行一次。'); process.exit(1) }
let main;
try { ({main} = await import('./engine/cli.mjs')) } catch { console.log('没过：engine/ 里的文件少了或者被改坏了，跑不起来。\n下一步：从原始压缩包里把 engine/ 整个文件夹复制回来盖掉（有 git 就 git checkout -- engine）。想改样子只改 config.json。'); process.exit(1) }
process.exitCode = await main(process.argv.slice(2));
