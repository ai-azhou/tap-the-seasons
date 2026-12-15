# 点一下，换季节 · tap-the-seasons

*Tap the tree and the season grows from its roots, along the branches, and across the whole little world. A tiny interactive 3D diorama, packed into one HTML file that opens offline, and built for coding agents.*

<p align="center"><img src="docs/demo.gif" width="340" alt="点一下树，花船从春天换到夏天、秋天"></p>

**[交给 Agent 做](#把这段话发给你的-agent) · [自己动手](#自己动手) · [能换什么](#能换什么) · [七套样子](#七套样子) · [常见问题](#常见问题) · [全部参数](AGENTS.md)**

想看我们从零做的时候用的原始提示词，在 [docs/prompts.md](docs/prompts.md)。用这个工程不需要它。

## 能做什么

一片小小的天地：能拖着转一整圈，点一下树，季节从树根长到枝头，再漫过整块地面；点楼、点灯、点池子，各有各的动作和声音。

成品是一个网页文件，断网双击就能打开，也能导出成带声音的视频。

你可以只换颜色和气氛，也可以把花、瓦、地面换成自己画的，把主角换成自己的猫、车、公仔。**做到哪一步停下，都有完整的成品。**

![花船、红梅船、圆岛、傍晚的岛，都是同一套代码](docs/gallery.jpg)

难写的代码都写好了，在 `engine/` 里。你的 AI 助手（Agent）只管改配置、出图、放图、跑检查，不用会写三维代码。我们拿免费的小模型（DeepSeek V4.1 Flash、Hy4 Flash）试过，只看 [`AGENTS.md`](AGENTS.md)，几分钟就能自己换出一套。

## 把这段话发给你的 Agent

```text
帮我用 tap-the-seasons 做一个能点、能转、会换季的小天地网页：https://github.com/ai-azhou/tap-the-seasons
先把仓库下载到本地，读里面的 AGENTS.md，照着它一步一步来：先问我想要一处什么样的地方、主角是谁，再动手。凡是要花钱生图的，先告诉我要几张、花多少，我同意了再做。
```

想要什么直接说就行，例如：

> 一处傍晚的圆岛，主角是我的骑士公仔（模型在这个文件夹里），点他会转一圈、响一声铃。灯再暖一点，换季慢一点。

要用能在你电脑上读写文件、跑命令的 Agent（Claude Code、Codex、Cursor 这类）；网页里的对话模式做不了。

## 需要什么

- [Node.js](https://nodejs.org) 20 以上（装 LTS 版，一路下一步）。
- Chrome 或 Edge。

就这两样，不用 `npm install`，也不用装 Python 或 ffmpeg。

## 自己动手

```bash
git clone https://github.com/ai-azhou/tap-the-seasons.git
cd tap-the-seasons
node kit.mjs doctor                              # 看电脑能不能用
node kit.mjs build                               # 打包自带的花船，双击 dist/index.html
```

改着玩：

```bash
node kit.mjs use island                          # 换成圆岛；红梅船是 plum，花船是 flower-boat
node kit.mjs preview seasons look.preset=dusk    # 先看看黄昏什么样，不会改文件
node kit.mjs set look.preset dusk                # 满意了再写进去
node kit.mjs mark                                # 用鼠标摆东西
node kit.mjs check                               # 每样东西真点一遍，四季和转一圈拼成一张图
node kit.mjs build                               # 打包成 dist/index.html
node kit.mjs video                               # 导出竖屏视频；横屏写 video landscape
```

## 能换什么

| 想换的 | 怎么换 | 要生几张图 |
|---|---|---|
| 颜色、光影、快慢、飘落的东西、声音 | 改 `config.json`，九十来个参数都在 [`AGENTS.md`](AGENTS.md) 的表里，按「你会怎么说 → 改哪个字段」排好了 | 0 |
| 季节 | 1 到 4 个，名字随便起，比如清晨、正午、黄昏、夜里 | 0 |
| 地方 | 底座有船、圆岛、方院子；树、楼、桥、池子、茶席、秋千、灯都能挪、能删 | 0 |
| 主角换成自己的东西 | 一个 `.glb` 模型，或者一张八个方向的转身图 | 0 或 1 |
| 换一种树 | 花、春夏秋冬的枝叶、落花 | 6 |
| 地面、瓦、木板、墙 | 一次换一张也行，没换的继续用自带的 | 每样 1 |

要生图时，跑 `node kit.mjs prompts blossom`（写你要换的那几张），它会打印完整的提示词、尺寸和文件名。图存进 `inbox/`，再跑 `node kit.mjs intake`。抠底、切格、对齐、去影子、做无缝都由它做。

提示词用 Seedream 5.5 实测过，能直接出透明底和 4K，生图时把背景设成 `transparent`。别的模型可以试，纯绿底、纯紫底、白底也能收。

## 七套样子

一个词换掉天色、光、水和飘落物：`node kit.mjs set look.preset dusk`

![星河夜、清晨薄雾、晴天正午、落日黄昏、淡墨、朱红灯会、幽蓝萤光](docs/presets.jpg)

## 常见问题

- **手机上卡？** `node kit.mjs set finish.quality medium`，再卡就 `low`，然后重新 `build`。
- **没有声音？** 浏览器要你先点一下画面，声音才会响。
- **改坏了？** `node kit.mjs undo` 回到上一份；`node kit.mjs use flower-boat` 从头来。
- **自己的东西转起来脸朝反了？** `node kit.mjs set parts.<名字>.reverse true`。
- **Windows 命令行里中文是乱码？** 先跑一次 `chcp 65001`。

## 已知限制

- Windows、Edge 和手机还没实测，遇到问题欢迎提 Issue。
- 树的枝干只有三种：斜盘、圆冠、垂枝。换开花的树、阔叶树合适；棕榈、松树这类轮廓就不像了，可以放一个 `.glb`。
- 用转身图放进来的东西，八个方向要画得一致，不然转到两个方向中间，脸会有点虚。

## 里面有什么

| | |
|---|---|
| `AGENTS.md` | 给 Agent 的操作说明和全部参数 |
| `config.json` | 唯一要改的配置 |
| `inbox/` | 放新图和模型；收好的在 `assets/mine/`，默认都不会被 git 提交 |
| `dist/`、`out/` | 成品；预览和检查图 |
| `examples/` | 花船、圆岛、红梅船 |
| `docs/` | 零件说明、样子总览 |
| `engine/` | 引擎，不用动。改了要跑 `node dev/seal.mjs`，不然检查会提示引擎被改过 |

## 协议

代码 MIT（见 [LICENSE](LICENSE)），用到的第三方代码见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。自带的贴图由阿舟用 Midjourney、Nano Banana 3 和 Seedream 5.5 生成，可以跟着工程一起用；示例里的小猫只作演示。
