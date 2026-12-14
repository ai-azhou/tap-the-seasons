# 给 Agent 的说明

这个工程做出来的是一个网页：一小片精致的天地，拖着能转一整圈，点一下树就换季，点别的东西有动作和声音。断网双击就能打开。
难写的代码都在 `engine/` 里写好了。**你只做四件事：改 `config.json`、出图、把图放进 `inbox/`、跑命令。**

## 0. 先记住这几条

- 能改的只有 `config.json` 和 `inbox/`。`engine/`、`kit.mjs`、`assets/default/`、`examples/` 一个字都不许动，改了 `check` 会报出来。
- 所有命令都在工程文件夹里跑，写法是 `node kit.mjs <命令>`。改配置用 `node kit.mjs set`，别手写 JSON。
- 看命令的最后一行：`通过` 是成了；`没过` 就照它写的「下一步」做。同一个错改了两次还没过，把原话贴给用户，停下来。
- 做完一步、看到 `通过`，才做下一步。
- 要生图就要花钱。**先报要几张、一共多少钱，等用户点头再生。** 改参数、摆东西、检查、打包、导视频都不花钱。
- 没跑过 `node kit.mjs check` 并看到 `通过`，不许说「做完了」。
- 你看不了图，就直说「我看不了图」，请用户打开那张图看，别编。

## 1. 先问用户这几件事

一次问完，用户不答的就用括号里的默认：

1. 想要一处什么样的地方？（先用现成的花船）
2. 只想换个样子，还是要放进自己的东西，比如自己的猫、车、公仔？（只换样子）
3. 有自己的东西的话，有没有清楚的照片，或者 `.glb` 模型？
4. 最多愿意花钱生几张图？（0 张）

按回答走，做到哪一步停下都有完整的成品：

| 用户要的 | 做哪几节 | 要生几张图 |
|---|---|---|
| 换个颜色、气氛、快慢 | 2、3、8 | 0 |
| 换成另一处地方 | 2、3、4、8 | 0 |
| 换一种树、换地面、换瓦 | 2、5、8 | 1–8 |
| 主角换成自己的东西 | 2、6、8 | 1（有 `.glb` 就是 0） |
| 小楼和茶席再像实物一点 | 先做完上面的，再做 7 | 6 |

## 2. 开工

**第 1 步　检查电脑**
- 做什么：看这台电脑能不能用。
- 跑：`node kit.mjs doctor`
- 算过：最后一行是 `通过：可以开工`。
- 没过：照「下一步」做。说没有 Node 就请用户到 nodejs.org 装 LTS 版。

**第 2 步　挑一个底子**
- 做什么：选离用户想要的最近的示例，拿它来改。
- 跑：`node kit.mjs use flower-boat`（夜里的花船）、`node kit.mjs use island`（圆岛，从清晨到夜里），或 `node kit.mjs use plum`（红梅船，主角是一只橘猫）
- 算过：`通过：config.json 换好了`。
- 没过：照「下一步」做。

**第 3 步　看一眼现在的样子**
- 做什么：出一张默认角度的图给用户看。
- 跑：`node kit.mjs preview view`
- 算过：`通过：看 out/preview-view.jpg`。把这张图给用户。
- 没过：照「下一步」做。

## 3. 只改参数（不生图、不花钱）

只想换样子的用户，做完这一节就能停，直接跳到第 8 节。每次只改一两项，照这三步来回做：

**第 1 步　找到该改哪一项**
- 做什么：用用户的原话在下面的表里找，或者让工具找。
- 跑：`node kit.mjs options 灯`（把「灯」换成用户说的词）
- 算过：列出了字段名和范围。
- 没过：换个更短的词再找；还没有就跑 `node kit.mjs options` 看全部。

**第 2 步　先试，不写进去**
- 做什么：出一张「改之前 / 改之后」并排的图给用户看。
- 跑：`node kit.mjs preview lamps light.lamp=1.4`（一次能写好几项，用空格隔开）
- 算过：`通过：看 out/preview-lamps.jpg`。
- 没过：超出范围它会告诉你能写多少。提示「左右几乎一样」就换一个预览，或者把数改大。

**第 3 步　用户满意了再写进去**
- 做什么：存进 `config.json`。
- 跑：`node kit.mjs set light.lamp 1.4`。一次改好几项用等号：`node kit.mjs set light.lamp=1.4 time.change=6 look.preset=dusk`
- 算过：`通过：写进 config.json 了`。
- 没过：照「下一步」做。改坏了跑 `node kit.mjs undo` 回到上一份。

### 一个词换一整套

`look.preset` 一个词就换掉天色、光、水、光带和飘落物，换完还能再单独改某一项。缩略图在 `docs/presets.jpg`，可以直接给用户挑。

| 名字 | 样子 |
|---|---|
| `starry` 星河夜 | 深蓝夜空、圆月、暖灯，金色光带绕着走（原版） |
| `dawn` 清晨薄雾 | 灰蓝亮天、淡粉晨光、灯快灭了，水面泛银 |
| `noon` 晴天正午 | 明亮的淡青天、太阳、清清楚楚的影子，灯不亮 |
| `dusk` 落日黄昏 | 紫红天、低低的大太阳，橙光从后面斜着打过来 |
| `ink` 淡墨 | 像宣纸上的水墨：灰白的天、颜色收到很淡，只剩花和灯有一点色 |
| `festival` 朱红灯会 | 暗红的夜、满河红金灯火、橙色大月亮 |
| `glow` 幽蓝萤光 | 墨绿的深夜、青蓝色的光带和灯，一年四季都有萤火 |

- 先试：`node kit.mjs preview seasons look.preset=dusk`。写进去：`node kit.mjs set look.preset dusk`。
- 四季不一定是春夏秋冬。想要「清晨、正午、黄昏、夜里」，就给每一季单独选一套、改个名字。好几项一起写用等号：`node kit.mjs set seasons.1.look=dawn seasons.1.name=清晨 seasons.2.look=noon seasons.2.name=正午`。也可以少于四季：`node kit.mjs unset seasons.冬` 删掉一季（也可以写第几个：`unset seasons.4`），最少留 1 个，最多 4 个。

### 全部参数

`季` 写第几个或者名字，例如 `seasons.2.sky`、`seasons.秋.sky`。`名`、`树` 写 `config.json` 里那样东西的名字，例如 `parts.rabbit.click`。颜色写 `"#3a6ea5"` 这样六位的，写 `auto` 就是恢复自动。最后一列是最快看到效果的预览：`node kit.mjs preview <它> 字段=值`。

<!-- 参数表开始：由引擎生成，别手改 -->
| 用户可能怎么说 | 改哪个字段 | 默认，范围 | 改了会怎样 | 预览 |
|---|---|---|---|---|
| **整套换样子**：换个氛围 / 换成白天 / 黄昏 / 水墨 | `look.preset` | starry；starry/dawn/noon/dusk/ink/festival/glow | 一个词换掉天色、光、水、光带、飘落物 | `look` |
| 换成红梅 / 换棵树但不想花钱生图 | `look.art` | auto；auto/plum | 花叶和地面换成一套现成的图；plum 是红梅 | `tree` |
| **季节**：季节改叫清晨、正午 | `seasons.季.name` | 文字 | 只是名字，命令里可以用它指这一季 | `seasons` |
| 这一季要开花 / 绿叶 / 红叶 / 下雪 | `seasons.季.like` | spring；spring/summer/autumn/winter | 这一季树上长什么、地上是草是雪 | `seasons` |
| 第三季换成黄昏的光 | `seasons.季.look` | auto；auto/starry/dawn/noon/dusk/ink/festival/glow | 只给这一季单独换一套光和天色 | `seasons` |
| 天再蓝一点 | `seasons.季.sky` | 自动，"#rrggbb" | 这一季的天色 | `seasons` |
| 水再绿一点 | `seasons.季.water` | 自动，"#rrggbb" | 这一季的水面和池水颜色 | `water` |
| 草地换成紫色 | `seasons.季.ground` | 自动，"#rrggbb" | 这一季的地面和矮草颜色 | `ground` |
| 花换成蓝色 / 叶子换成金色 | `seasons.季.leaf` | 自动，"#rrggbb" | 这一季的花或叶颜色，落下来的也跟着变 | `tree` |
| 灯换成青色 | `seasons.季.lamp` | 自动，"#rrggbb" | 这一季的灯色 | `lamps` |
| 光带换成蓝色 | `seasons.季.flow` | 自动，"#rrggbb" | 这一季绕着底座的光带颜色 | `water` |
| 夏天别飘萤火虫 | `seasons.季.drift` | auto；auto/petal/leaf/firefly/snow/none | 这一季空中飘什么 | `drift` |
| 冬天雪少一点 / 不要雪 | `seasons.季.snow` | 自动，0–1 | 这一季积多少雪，0 没有，1 铺满 | `ground` |
| **时间**：换季慢一点 | `time.change` | 4，1.5–12 秒 | 换一季从树根长到枝头要几秒 | `change` |
| 每一季多停一会儿 | `time.stay` | 2.4，0.5–12 秒 | 自动演示时每季停几秒 | `timeline` |
| 转一圈慢一点 | `time.turn` | 12，5–60 秒 | 自动演示里转一整圈几秒 | `timeline` |
| 从秋天开始 | `time.start` | 1；季名或第几个 | 打开网页先看到哪一季，写名字或第几个 | `seasons` |
| **光影**：灯太亮 / 把灯关暗 | `light.lamp` | 1，0–2.2 | 所有灯的亮度，0 是全灭 | `lamps` |
| 灯太黄 / 再暖一点 | `light.warmth` | 0，-1–1 | 灯的冷暖，-1 冷白，1 橙红 | `lamps` |
| 灯的光晕大一点 | `light.glow` | 1，0–3 | 灯周围那圈光晕的强弱 | `lamps` |
| 夜太黑 / 再暗一点 | `light.ambient` | 1，0.35–2.4 | 没有灯照到的地方有多亮 | `look` |
| 月光强一点 | `light.moonlight` | 1，0–2.6 | 月亮（白天是太阳）照在东西上的强弱 | `look` |
| 影子淡一点 | `light.shadow` | 1，0–1.25 | 影子深浅，0 没有影子 | `ground` |
| 影子软一点 | `light.shadowSoft` | 1，0.3–5 | 影子边缘的软硬 | `ground` |
| 花瓣透光强一点 | `light.translucency` | 1，0–2 | 灯从花叶后面透过来的强弱 | `tree` |
| 倒影清楚一点 / 不要倒影 | `light.reflection` | 1，0–2.5 | 水里倒影的强弱 | `water` |
| **天空**：月亮大一点 / 不要月亮 | `sky.moon` | 1，0–4 | 月亮（白天是太阳）的大小，0 没有 | `sky` |
| 月亮放右边 | `sky.moonX` | 自动，0.03–0.97 | 月亮的左右位置，0 左 1 右 | `sky` |
| 月亮低一点 | `sky.moonY` | 自动，0.55–0.97 | 月亮的高低，1 在最上面 | `sky` |
| 星星多一点 / 不要星星 | `sky.stars` | 1，0–4 | 星星的亮度和多少 | `sky` |
| 雾气重一点 | `sky.haze` | 1，0–2.5 | 天上那层云雾的浓淡 | `sky` |
| **水和光带**：不要光带 / 光带亮一点 | `water.flow` | 1，0–2.5 | 绕着底座流的光带有多亮，0 没有 | `water` |
| 光带宽一点 | `water.flowWidth` | 1，0.4–2.6 | 光带铺开多宽 | `water` |
| 水流快一点 / 反着流 | `water.flowSpeed` | 1，-3–4 | 流动快慢，负数反着流，0 停住 | `water` |
| 金沙多一点 | `water.dust` | 1，0–1.8 | 光带里细沙的多少 | `water` |
| 水面晃得厉害一点 | `water.ripple` | 1，1–24 | 水面波纹把倒影揉碎多少 | `water` |
| 船晃得大一点 / 别晃 | `water.bob` | 1，0–4 | 底座在水上起伏的幅度 | `motion` |
| **飘落物**：花瓣多一点 / 不要飘东西 | `drift.amount` | 1，0–3 | 空中飘的东西有多少 | `drift` |
| 飘慢一点 | `drift.speed` | 1，0.15–3 | 飘落快慢 | `drift` |
| 往左飘 | `drift.wind` | 1，-4–4 | 风往哪边吹，负数往左，0 直着落 | `drift` |
| 花瓣大一点 | `drift.size` | 1，0.4–2.6 | 飘的东西多大 | `drift` |
| **材质颜色**：木头换成红漆 | `colors.wood` | 自动，"#rrggbb" | 楼、桥、桌子的木头 | `house` |
| 瓦换成青绿色 | `colors.roof` | 自动，"#rrggbb" | 屋顶的瓦 | `house` |
| 地板换浅一点 | `colors.deck` | 自动，"#rrggbb" | 甲板和桥面的木板 | `ground` |
| 船身换成白色 | `colors.hull` | 自动，"#rrggbb" | 船身外侧的木板 | `water` |
| 树干换白一点 | `colors.bark` | 自动，"#rrggbb" | 树干和枝条 | `tree` |
| 石头换成黑的 | `colors.stone` | 自动，"#rrggbb" | 石板、石头、岸边的山石 | `ground` |
| 栏杆换成金色 | `colors.rail` | 自动，"#rrggbb" | 雕花栏杆 | `ground` |
| **镜头**：从另一边看 | `camera.yaw` | 0，-180–180 度 | 开场角度往右转多少 | `view` |
| 再俯视一点 | `camera.tilt` | 0，-14–34 度 | 开场机位抬高多少 | `view` |
| 拉近一点 | `camera.zoom` | 1，0.55–2.4 | 开场远近，越大越近 | `view` |
| 别让人转到背面 | `camera.turnRange` | 360，0–360 度 | 手能拖着转多大范围 | `view` |
| 自己慢慢转 | `camera.autoTurn` | 0，-30–30 度/秒 | 没人碰的时候每秒自己转几度，0 不转 | `turn` |
| **声音**：不要声音 | `sound.on` | true | 整页静音 | `sound` |
| 声音小一点 | `sound.volume` | 1，0–2 | 总音量 | `sound` |
| 不要背景音乐 | `sound.music` | true | 底下那层慢悠悠的音乐 | `sound` |
| 音乐轻一点 | `sound.musicVolume` | 1，0–2.5 | 背景音乐的音量 | `sound` |
| 音调低一点 | `sound.key` | 0，-12–12 半音 | 整体升降几个半音 | `sound` |
| 调子忧伤一点 | `sound.mode` | gong；gong/shang/jue/zhi/yu | 五声音阶的调式：gong 明亮、shang 清冷、jue 幽、zhi 开阔、yu 忧伤 | `sound` |
| **画面质感**：整体亮一点 | `finish.exposure` | 1，0.55–1.7 | 整张画面的明暗 | `look` |
| 对比强一点 | `finish.contrast` | 1，0.7–1.45 | 明暗反差 | `look` |
| 颜色淡一点 / 变黑白 | `finish.saturation` | 1，0–1.7 | 颜色浓淡，0 是黑白 | `look` |
| 加点胶片颗粒 | `finish.grain` | 1，0–6 | 颗粒的多少 | `finish` |
| 四角别那么暗 | `finish.vignette` | 1，0–2.6 | 四角压暗多少 | `finish` |
| 背景虚一点 | `finish.depthBlur` | 1，1–5 | 离得远的地方虚掉多少，大于 1 像微距照片 | `finish` |
| 手机上卡 | `finish.quality` | high；high/medium/low | 画质档位，卡的话换 medium 或 low | `speed` |
| **底座**：换成小岛 / 院子 | `base.shape` | boat；boat/island/yard | 船、圆岛、方院子；换完要重新摆零件，用 use 命令拿现成示例更省事 | `layout` |
| 底座长一点 | `base.length` | 自动，6–20 | 左右多长 | `layout` |
| 底座宽一点 | `base.width` | 自动，4–14 | 前后多宽 | `layout` |
| 不要栏杆 | `base.rail` | all；all/back/none | 四周的栏杆：全围、只围后面、不要 | `layout` |
| 岛再鼓一点 | `base.hill` | 1，0–2.2 | 圆岛中间隆起多高（只对 island 有用） | `layout` |
| 院子不要石板 | `base.ground` | paving；paving/moss | 院子地面：石板或苔地（只对 yard 有用） | `ground` |
| 不要台阶 | `base.steps` | true | 院子前面下水的台阶（只对 yard 有用） | `layout` |
| **导出视频**：要横屏的 | `video.shape` | portrait；portrait/landscape/square | 竖屏、横屏、方形 | `timeline` |
| 视频再清楚一点 | `video.height` | 1920，480–2560 像素 | 长边多少像素 | `timeline` |
| 再流畅一点 | `video.fps` | 30，24–60 | 每秒几张画面 | `timeline` |
| 文件小一点 | `video.mbps` | 16，2–60 Mbps | 每秒多少兆比特，按 1080×1920 算；越大越清楚、文件越大 | `timeline` |
| 多放几遍 | `video.laps` | 1，1–4 遍 | 整套演示重复几遍，首尾接得上 | `timeline` |
| **每样东西**：猫挪到桥边 | `parts.名.at` | [左右, 前后] | 放在哪：[左右, 前后]，右和近处是正数 | `layout` |
| 楼转个方向 | `parts.名.yaw` | 0，-360–360 度 | 转向，0 朝着自己，正数往右转 | `layout` |
| 楼小一点 / 猫大一点 | `parts.名.size` | 1，0.3–2.5 倍 | 放大缩小 | `layout` |
| 猫高一点 | `parts.名.height` | 1，0.2–5 | 自己的东西有多高（figure 和 glb 用）；小楼约 3.9，兔子约 1 | `layout` |
| 让它浮起来 | `parts.名.lift` | 0，0–4 | 离地多高 | `layout` |
| 茶壶换成白的 | `parts.名.color` | 自动，"#rrggbb" | 给这一件染个色 | `parts` |
| 点猫要蹦一下 | `parts.名.click` | 看零件 | 点它有什么反应，能用的词见零件表 | `parts` |
| 点它响一声铃 | `parts.名.sound` | 看零件 | 点它发什么声音，能用的词见下面 | `sound` |
| 蹦高一点 / 晃轻一点 | `parts.名.amount` | 1，0.2–2.5 | 动作幅度 | `parts` |
| 动作慢一点 | `parts.名.tempo` | 1，0.3–3 | 动作快慢 | `parts` |
| 没点的时候也会呼吸 | `parts.名.idle` | none；none/breathe/steam | 平时自己有没有小动作 | `motion` |
| **树和花**：树换成圆的 / 垂下来的 | `parts.树.form` | leaning；leaning/round/weeping | 树形：斜着盘出去、圆冠、垂枝 | `tree` |
| 花密一点 / 疏一点 | `parts.树.density` | 1，0.25–1.6 | 花叶的疏密 | `tree` |
| 花朵大一点 | `parts.树.bloomSize` | 1，0.5–1.9 | 花朵大小 | `tree` |
| 叶子小一点 | `parts.树.leafSize` | 1，0.5–1.7 | 枝叶大小 | `tree` |
| 换成樱花那样的五瓣 | `parts.树.petals` | cup；cup/flat/layered/slender/none | 立体花瓣的形状：玉兰那样合拢、樱梅那样平开五瓣、牡丹那样层层叠、菊那样细长、不要立体花只用照片 | `tree` |
<!-- 参数表结束 -->

点的反应（`click`）和声音（`sound`）能写哪些词：跑 `node kit.mjs options click`、`node kit.mjs options 声音`。每种零件能用哪些动作、有哪些自己的字段，在 `docs/parts.md`。

## 4. 换一处地方：底座和摆放（不花钱）

底座有三种：`boat` 船、`island` 圆岛、`yard` 方院子。位置写 `[左右, 前后]`，右边和近处是正数，中间是 `[0, 0]`。

**第 1 步　换底座**
- 做什么：圆岛直接拿示例最省事；方院子改一个词，再重新摆。
- 跑：`node kit.mjs use island`，或 `node kit.mjs set base.shape yard`
- 算过：`通过`。
- 没过：照「下一步」做。

**第 2 步　增减东西**
- 做什么：不要的删掉。要加的照 `docs/parts.md` 在 `config.json` 的 `parts` 里加一项，先写 `"at": [0, 0]`。
- 跑：`node kit.mjs unset parts.swing`（删掉秋千）
- 算过：`通过`。
- 没过：如果说别的东西用到了它，先改那一样。

**第 3 步　摆放**
- 做什么：一样一样挪。`auto` 会自己找空地，不压别人、不被挡住。
- 跑：`node kit.mjs place tea auto`，或指定位置 `node kit.mjs place tea 1.2 -0.5`
- 算过：`通过：tea 现在在 […]`。
- 没过：没有空位就缩小它，或先删掉一样别的。用户想自己用鼠标摆，请用户运行 `node kit.mjs mark`（它会一直开着，你自己别跑）。

**第 4 步　查摆放**
- 做什么：查有没有叠在一起、伸出底座、被挡住。
- 跑：`node kit.mjs check quick`
- 算过：`通过：检查都过了`。看 `out/preview-layout.jpg`。
- 没过：它会写出哪一件、该挪到哪。改完再跑，直到 `通过`。

## 5. 换图：花叶、材质、墙面（要生图）

只想要红梅就不用生图：`node kit.mjs set look.art=plum parts.tree.petals=flat parts.tree.leafSize=1.4`。一次换一张也行，没换的继续用自带的，任何时候都能出成品。换树一般要换 `blossom`、`twig_spring`、`twig_summer`、`twig_autumn`、`twig_winter`、`fallen` 六张；地面是 `ground`，瓦是 `roof`，木板是 `deck`、`hull`，树皮是 `bark`；小楼的墙是 `wall_front`、`wall_gable`、`wall_back`。

**第 1 步　写清要什么**
- 做什么：把用户想要的写成英文，提示词会自动带上。**换树要三项一起写：什么树、春天开什么花、秋天的叶子什么样**；不开显眼花的树，花那一项写春天的嫩叶。
- 跑（换成银杏）：`node kit.mjs set prompts.tree="an old ginkgo tree" prompts.blossom="small clusters of fresh light-green fan-shaped young leaves" prompts.autumn="golden-yellow fan-shaped leaves" parts.tree.petals=none`。`petals` 是立体花瓣的形状，樱、梅、桃写 `flat`。地面、楼、画风写 `prompts.place`、`prompts.building`、`prompts.style`
- 算过：`通过`。
- 没过：照「下一步」做。

**第 2 步　拿提示词，报价**
- 做什么：打印每张图的整段提示词、尺寸、参考图、存成什么名字。
- 跑：`node kit.mjs prompts blossom twig_summer ground`（写要换的那几张）
- 算过：最后一行写着要生几张。**把张数和价格告诉用户，等用户点头。**
- 没过：名字写错了，照它列出来的写；说花或秋叶没写，把它给的那条 `set` 跑了再打印一次。

**第 3 步　生图**
- 做什么：提示词整段复制给生图模型，一字不改。实测过的是 Seedream 5.5，能直接出真透明底和 4K：除了地面、木板这类铺满的材质图，生图时都把背景参数设成 `transparent`。Nano Banana 3、GPT Image 没实测，都能试。没有生图工具就把提示词给用户，请用户在网页上生。先生 `blossom`，再拿它当参考图生其他几张，树才像同一棵。
- 存到：`inbox/`，名字照提示词上面写的，例如 `inbox/blossom.png`。
- 算过：文件在 `inbox/` 里。
- 没过：模型没给透明底也没关系，纯绿底、纯紫底、白底都能收，画出来的棋盘格不行。

**第 4 步　收图**
- 做什么：工具自己抠底、去影子、切格、摆正、做成无缝。你不要动手修图。
- 跑：`node kit.mjs intake`
- 算过：`通过：收好 N 个`。把 `out/intake.jpg` 给用户看。
- 没过：照「下一步」重出那一张，别的不用动。重出也要算进花费里。

换了 `wall_front`，小楼会自动改用你画的墙。不喜欢新图，`node kit.mjs drop blossom` 换回自带的。

## 6. 放进用户自己的东西

两条路，有 `.glb` 模型就走第二条。名字只用英文字母和数字，下面用 `mycat` 举例。

**第 1 步　一张转身图**（要生 1 张）
- 做什么：拿用户的照片当参考图，生一张八个方向的转身图。
- 跑：`node kit.mjs prompts figure_mycat`，照着生，存成 `inbox/figure_mycat.png`
- 算过：文件在 `inbox/` 里。
- 没过：参考照片要清楚、整个身子都在画面里。

**或者　一个 `.glb` 模型**（不花钱）
- 做什么：把模型改名成 `glb_mycat.glb` 放进 `inbox/`。大小、落地、面数工具会自己处理。

**第 2 步　收进来**
- 跑：`node kit.mjs intake`
- 算过：`通过：收好 1 个`。
- 没过：说不是正好 8 个，就照「下一步」重出一次。

**第 3 步　放进场景**
- 做什么：自动找一块空地放下去。
- 跑：`node kit.mjs add mycat height=1.5`（小楼约高 3.9，自带的兔子约高 1）
- 算过：`通过：mycat 现在在 […]`。
- 没过：没有空位就把 `height` 调小，或先删掉一样东西。想让它当主角，先 `node kit.mjs unset parts.rabbit` 拿掉自带的兔子，再 `node kit.mjs place mycat auto`。

**第 4 步　转一圈看看**
- 跑：`node kit.mjs preview mine`
- 算过：东西一直站稳，没有忽大忽小，脸的方向跟着转。把 `out/preview-mine.jpg` 给用户看。
- 没过：脸转反了，`node kit.mjs set parts.mycat.reverse true`（只有转身图有这一项）；脸朝错了方向，`node kit.mjs set parts.mycat.yaw 90`。

## 7. 重画再投回（可选，最后才做，6 张图）

让自带的小楼和茶席更像实物。只换了颜色、摆放的，自带的重画照样贴着，**不用做这一节**。换过 `roof`、`hull`、`deck` 或墙面的图才有必要。

**第 1 步　截底图**
- 跑：`node kit.mjs redraw`
- 算过：`通过：要重画 N 张`。底图在 `out/redraw/`。把张数和价格告诉用户，等点头。
- 没过：说用不上，就跳过这一节。

**第 2 步　重画、收回来**
- 做什么：每张底图当参考图，配上打印出来的那段提示词，出 1:1 方图，存成 `inbox/plate_front.png` 这样的同名文件。
- 跑：`node kit.mjs intake`
- 算过：每张都写着「对得上，收好了」。
- 没过：轮廓没对上的不会用，只重出那一张。不想用了，跑 `node kit.mjs redraw off`。

## 8. 检查、打包、导出

**第 1 步　全面检查**（约 1 分钟，会顺便打包）
- 跑：`node kit.mjs check`
- 算过：`通过：检查都过了`。把 `out/check.jpg` 和 `out/check-parts.jpg` 给用户看。
- 没过：照每一条的「下一步」改，改完重跑，直到 `通过`。`注意` 开头的不改也能用，告诉用户就行。

**第 2 步　交给用户**
- 成品是 `dist/index.html` 这一个文件，发给谁都能双击打开。手机上看要放到网上或发到能打开网页的地方。

**第 3 步　要视频的话**（几分钟，别中途关掉；断了再跑一次会接着录）
- 跑：`node kit.mjs video`，横屏写 `node kit.mjs video landscape`
- 算过：`通过：dist/demo.mp4`。
- 没过：照「下一步」做。

## 9. 交付时这样说

- 说清做到了哪一步、换了哪几张图、花了几张图的钱。
- 列出还在用自带素材的地方（跑 `node kit.mjs status`，照抄），附上 `dist/index.html`、`out/check.jpg`。
- 没试过的别说试过，没看过图就说没看过。
