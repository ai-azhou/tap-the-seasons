# 零件表

写进 `config.json` 的 `parts` 里，一样东西一项：`"名字": {"type": "种类", …}`。名字自己起，不能重。

| type | 是什么 | 一定要写 | 自己的字段 | 点它能做什么（第一个是默认） | 占地 |
|---|---|---|---|---|---|
| `tree` | 树 | at | form、density、bloomSize、leafSize、petals、lanterns、flip | season、sway、shake、none | r 约 0.6，树冠宽约 12 × size（leaning）或 6 × size |
| `house` | 两层小木楼 | at | floors、walls、eaveLamps | blink、shake、hop、none、season | 3 × 4.2 |
| `pond` | 荷花池 | at | lotus | ripple、none、season | 2.6 × 4.3 |
| `bridge` | 小拱桥，架在池子上 | at | — | none、shake、hop、season | 2.8 × 0.9 |
| `tea` | 茶桌和两个蒲团 | at | — | steam、shake、hop、none、season | 1.2 × 2 |
| `rabbit` | 自带的白兔 | at | — | hop、spin、shake、none、season | r 0.35 |
| `swing` | 秋千。不写 at 就挂在 leaning 树的横枝上，写了就自带木架 | — | — | swing、spin、none、season | r 0.7 |
| `bell` | 铜铃。船上不写 at 就挂船头，写了就自带木架 | — | — | ring、none、season | r 0.2 |
| `lanterns` | 灯笼串，从一头拉到另一头 | — | from、to、count、sag、bow | chain、none、season | — |
| `lamps` | 落地小灯，spots 里一盏一项：[左右, 前后, 高] | spots | — | none、flare、blink、season | r 0.15 |
| `steps` | 踏石，写 path 按路线自动铺，或写 spots 一块块放 | — | path、spots、gap | none | — |
| `bushes` | 花草石丛，spots 里一丛一项：[左右, 前后, 大小, "flower"]，最后一项可不写 | spots | rocks | none | — |
| `bamboo` | 竹丛，spots 里一丛一项：[左右, 前后, 长, 朝向] | spots | — | none | — |
| `shrub` | 一棵小花树 | at | — | none、sway、shake、season | r 0.5 |
| `ferns` | 蕨草，spots 里一丛一项：[左右, 前后] | spots | — | none | — |
| `rocks` | 石头，spots 里一块一项：[左右, 前后, 大小] | spots | — | none | — |
| `rail` | 一段栏杆，path 写经过的点 | path | — | none | — |
| `figure` | 你自己的东西（八个方向的转身图） | at、image | reverse | hop、shake、sway、spin、nod、steam、none、season | 看图自动量 |
| `glb` | 你自己的东西（.glb 模型） | at、model | glow、glowAt | hop、shake、sway、spin、nod、steam、none、season、flare、blink | 看模型自动量 |

所有零件都能写的 `at`、`yaw`、`size`、`color`、`click`、`sound`、`amount`、`tempo`、`idle`，说明在 `AGENTS.md` 的参数表里。

## 自己的字段

| 字段 | 能写什么 | 做什么 |
|---|---|---|
| `form` | leaning、round、weeping | 树形：斜着盘出去、圆冠、垂枝 |
| `density` | 0.25–1.6 | 花叶疏密，默认 1 |
| `bloomSize` | 0.5–1.9 | 花朵大小，默认 1 |
| `leafSize` | 0.5–1.7 | 枝叶大小，默认 1 |
| `petals` | cup、flat、layered、slender、none | 立体花瓣的形状：合拢、平开五瓣、层层叠、细长、不要 |
| `lanterns` | true、false | 树枝下单挂的两盏灯笼，默认 true |
| `flip` | true、false | 左右翻过来，树往另一边长 |
| `floors` | 1–2 | 几层楼，默认 2 |
| `walls` | built、picture | built 用自带的木楼，picture 用你画的墙面图。换过 wall_front 会自动用 picture |
| `eaveLamps` | true、false | 屋檐下的两盏灯笼，默认 true |
| `lotus` | true、false | 池子里的荷花荷叶，默认 true |
| `from` | 名字，或 [左右, 高, 前后] | 灯笼串的一头，默认 "tree"。写位置会自动立一根杆子 |
| `to` | 名字，或 [左右, 高, 前后] | 灯笼串的另一头，默认 "house" |
| `count` | 1–14 | 几盏灯笼，默认 8 |
| `sag` | 0–2.5 | 灯笼串中间垂下来多少，默认 0.5 |
| `bow` | -3–3 | 灯笼串往旁边弯多少，默认 0 |
| `spots` | 一串位置 | 一项一个，写法看上面那张表 |
| `path` | 一串 [左右, 前后] | 踏石的路线，或栏杆经过的点 |
| `gap` | 0.3–1.5 | 两块踏石之间多远，默认 0.5 |
| `rocks` | true、false | 花丛底下要不要垫石头，默认 true |
| `image` | 名字 | 用哪张转身图，写 figure_ 后面的名字 |
| `reverse` | true、false | 转起来方向反了就写 true |
| `model` | 名字 | 用哪个模型，写 glb_ 后面的名字 |
| `glow` | 0–2 | 自己发光多亮，火把、灯这类用，默认 0 |
| `glowAt` | 0–1.3 | 光从多高的地方发出来，1 是顶上，默认 0.95 |
| `foot` | 0.1–5 | 占地半径，自动量得不准时手动写 |

## 动作

- `season`：换季
- `shake`：摇晃
- `hop`：蹦一下
- `steam`：冒热气
- `swing`：荡起来
- `sway`：慢慢摇
- `ripple`：起涟漪，荷花开合
- `blink`：灯灭了再亮
- `chain`：挨个亮
- `flare`：一下子变亮
- `spin`：转一圈
- `nod`：前后点头
- `ring`：摇响
- `none`：没反应

## 声音

- `bell`：铜铃
- `porcelain`：瓷器
- `water`：水滴
- `wood`：敲木头
- `stone`：石头
- `pluck`：拨弦
- `scale`：五声音阶跑一遍
- `windows`：低音阶
- `sway`：两个音来回
- `hop`：往上滑一下
- `chirp`：鸟叫
- `wind`：风声
- `season`：换季那串音
- `note-1`：五声音阶第 1 个音，依此类推到 note-10
- `none`：没声音
