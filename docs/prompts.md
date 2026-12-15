# 原始提示词

这里放的是我们从零做花船时用的提示词：在 Codex 里发给 GPT-6.3-Astra 的话（思考档 xhigh），和出图用的英文提示词。

直接用这个工程不需要它们。它和 `node kit.mjs prompts` 打印的也不是一回事：那个是给这个工程换图用的，这里是我们当时从零做用的。想自己从头做一遍，或者想看看话是怎么说的，再往下看。

**[来历](#先说清来历) · [只用代码的版本](#只用代码的版本) · [拆组件的版本](#拆组件的版本)**

## 先说清来历

每段前面都标了「原文」或「整理」：

- **原文**：当时真跑过的英文出图提示词。〔 〕是后来加的记号，提醒你换成自己的。只有春天那张改了一处画幅，写在那一段前面。
- **整理**：发给 GPT-6.3-Astra 的中文都是这一类。做完以后，把当时写给它的详细要求和几轮修改意见合起来写的。要求都是当时提过的，但**合成后的整段还没从头单独跑过**。第一遍不满意很正常，照后面的「哪里不对，补哪句」接着改。

| | 只用代码 | 先拆组件，再贴回去 |
|---|---|---|
| 成品 | 能转、能点、能换季，近看像塑料 | 花瓣、瓦片、木头、兔子都是从原图拆出来贴回去的，近看也耐看 |
| 用了哪些图 | 四张参考图：春天是 Midjourney v9 出的，夏、秋、冬是 Nano Banana 3 照着春天改的 | 同样四张，Nano Banana 3 另外一共出了 38 张 |
| 我们花的时间 | 约 18 分钟，一轮，不含出那四张图 | 约 1 小时，两轮 |
| 出图费 | 只有那四张参考图，没单独算 | 约 2.9 美元，不含那四张参考图 |

出图费按官方价目表估，不含 GPT-6.3-Astra 的额度。拆组件的版本用掉的读入量是只用代码的三到四倍，额度紧的话先别急着上。

〔 〕里换成你图里有的。能点的东西挑五到八样彼此分开的，一样配一个动作、一个声音。

## 只用代码的版本

四张图当参考，一段话，做出一艘能转着看、能点的花船。打开就是一个网页。

### 1. 出春天那张

**原文，改了一处**，用的 Midjourney v9。我们写的是竖图 `--ar 9:16`，最后用的那张是横图，所以这里改成了 `16:9`，别的没动。

```text
Wide establishing view of an exquisite miniature world, a graceful old Chinese flower boat sailing through a river of stars, its long deck a complete garden with room to wander, one large blossoming magnolia tree growing where the mast should be, a small two-story wooden house with glowing paper windows at the stern, a rope swing hanging from a branch, a little arched bridge over a lotus pool in the middle of the deck, a white jade rabbit beside a low tea table near the bow, a bronze wind bell at the prow, strings of round silk lanterns linking tree and house, winding stepping stones between them, petals streaming behind the boat like a glowing wake, lacquered wood, gold filigree railings, translucent glass leaves, warm lantern light against deep violet blue, lively, enchanted, immaculate craftsmanship, three-quarter view from slightly above, the entire boat visible and centered with open sky around it --ar 16:9 --v 9 --thinking --s 250 --no text, people, fog, island, ocean waves, modern ship, plastic, cartoon
```

### 2. 改出另外三季

**原文**，用的 Nano Banana 3。每次都拿春天那张当底图，各改一次，不要拿改过的接着改。船、楼、机位都不动，只换季节，后面四季才对得上。

夏：

```text
Edit this image. Keep the boat, the wooden house, the arched bridge, the pond outline, the golden railings, the white rabbit, the tea table, the swing, the bell, every lantern, the stepping stones, the camera angle, the framing and the warm lantern lighting exactly where and how they are. Change only the season, to a midsummer night. The large tree keeps the same trunk and branch shape but is now full of dense fresh green leaves with no blossoms, the leaves glowing translucent where lantern light passes through. The pond has taller lotus leaves and more open pink lotus flowers. Moss and shrubs are lush. Instead of petals, dozens of soft yellow-green fireflies float around the tree and along the glowing wake. The night sky shifts slightly toward deep teal. Enchanted, delicate, immaculate craftsmanship. No text.
```

秋：

```text
Edit this image. Keep the boat, the wooden house, the arched bridge, the pond outline, the golden railings, the white rabbit, the tea table, the swing, the bell, every lantern, the stepping stones, the camera angle, the framing and the warm lantern lighting exactly where and how they are. Change only the season, to a late autumn night. The large tree keeps the same trunk and branch shape but is now covered in golden, amber and copper leaves with no blossoms, the leaves glowing where lantern light passes through. The pond has a few curled bronze lotus leaves and brown seed pods. Fallen golden leaves rest on the moss, the stepping stones, the roof and the deck. Instead of petals, golden leaves drift in the air and stream along the glowing wake. The night sky shifts slightly toward deep violet. Enchanted, delicate, immaculate craftsmanship. No text.
```

冬：

```text
Edit this image. Keep the boat, the wooden house, the arched bridge, the pond outline, the golden railings, the white rabbit, the tea table, the swing, the bell, every lantern, the stepping stones, the camera angle, the framing and the warm lantern lighting exactly where and how they are. Change only the season, to a quiet winter night after snowfall. The large tree keeps the same trunk and branch shape but has no leaves or blossoms, its bare branches carry soft snow and sparkling silver frost, with small velvety buds at the tips. Snow rests on the roof tiles, the railings, the bridge, the shrubs, the swing seat and the edges of the deck. The pond is covered by clear ice reflecting the lanterns. Instead of petals, large soft snowflakes fall, and the glowing wake turns to silver and pale gold sparkles. The night sky shifts slightly toward cool midnight blue. Warm light from the house feels cozy. Enchanted, delicate, immaculate craftsmanship. No text.
```

### 3. 四张图和这段话一起发给 GPT-6.3-Astra

**整理。**

```text
这四张图是同一艘船的春、夏、秋、冬。用 Three.js 把它搭成一个能玩的三维网页。图只当参考，不要把图贴上去，船、树、楼、桥、水池、兔子全部用代码搭。

要认得出是同一艘船：树的走向、船的比例、灯光的气氛，先照着图对准。横着拖能转一整圈，背面也要有东西。

点花树，换一个季节，春、夏、秋、冬轮着来。变化从树根沿着树枝长到枝头，再漫过甲板，最后是天色和船尾的光，大约 4 秒。不要整个画面一起淡入淡出。换到一半又点一下，也不能坏。

另外七样，点了都要有动作、有声音：
〔船头的铜铃〕晃一晃，响一声，船尾的光跟着亮一下。
〔兔子〕抖抖耳朵，轻轻跳一下。
〔茶壶〕冒热气。
〔秋千〕荡起来，慢慢停。
〔荷花池〕荷花开合，水面起涟漪；冬天换成冰面闪一道光。
〔小楼〕的窗户一扇扇灭掉，再一扇扇亮起来。
〔灯笼〕挨个亮一下，每个是一个音，连起来好听。

没人碰的时候它也活着：船轻轻起伏，花瓣、萤火、落叶、雪顺着船尾往后流，灯笼微微晃。

光：暖灯是主光，灯下暖，走开几步就沉进蓝色的夜里。不要整屏打亮，不要糖果色，不要塑料一样的反光。

竖屏和横屏都要好看。竖屏把镜头转到船头斜前方，往里看，整艘船都在画面里，花不要挡住桥和灯。

做成一个网页文件，断网也能双击打开。声音用代码合成，第一次点了才响。

做完自己检查：每一季截一张图，和参考图并排放，比树的轮廓、船的比例、灯光和天色；八样东西各点一次；转一整圈看有没有穿帮。至少改三轮再给我。
```

### 4. 哪里不对，补哪句

**整理。** 挑对应的一句发过去。

竖屏里树挡住了东西：

```text
竖屏的树冠收窄一点，树往远的那侧挪。桥、灯笼、秋千在开场那一帧都要看得见。
```

灯光发黄发绿，整船一样亮：

```text
灯光改成暖琥珀色，最亮的地方往暖白走，不要往黄绿走。甲板离灯远的地方压回深褐色，暗的地方真的暗下去，但还看得见东西。
```

船边的光点像一圈小灯泡：

```text
船边的金光改成水流带着的细尘：大多数又小又暗，只有少数亮。成股，会分叉，会断开，从船头往船尾流。不要一圈均匀的亮点围着船。
```

## 拆组件的版本

上面那艘船已经能玩了，差的是质感。用 Nano Banana 3 从原图里把花瓣、瓦片、木头、兔子一样样拆出来，贴回船上。

先跑完「只用代码的版本」，在同一个任务里接着发下面几段。怎么转、点什么、换季怎么走，都不变。

另外要一把开了计费的 Nano Banana 3 API key。把它设成环境变量 `GEMINI_API_KEY`，不要贴进聊天框。

### 1. 拆组件

**整理。** 这段发给 GPT-6.3-Astra，后面接着贴下面的四段英文。

```text
这艘船现在像塑料，因为木头、瓦、花都是纯色加噪点。玩法全部不变，这次把材质换成真的。

用 Nano Banana 3 的 Gemini API，从参考图里把组件一样样拆出来，密钥在环境变量 GEMINI_API_KEY 里，不要打印出来。先列清单给我，报一下几张图、大概多少钱，我点头再开始。分四类：
1. 会重复很多次的小东西，一张图里排成整齐的格子，每个都不一样：〔花、带叶的短枝、夏叶、秋叶、带雪的枯枝、落花落叶、花草、石头、荷叶荷花、茶具〕。
2. 铺满一大片的材质，正对着拍、能无缝拼接：〔树皮、屋瓦、甲板、苔地、船壳、雪〕。
3. 平的墙面，画成没有透视的正面图：〔小楼的正面、侧面、背面，栏杆〕。
4. 会从各个方向看到的活物，画一圈转身图：〔兔子，八个方向，每格转 45 度〕。

四类各有一段英文模板，我贴在下面，照着改成别的东西。所有组件都用均匀的柔光，不带影子，灯光等贴回船上再打。出来的图先放大看，有像字的东西就抹掉。
```

### 2. 四类组件的英文模板

**原文。** 照着改成别的东西。

会重复的小东西，例子是花，4K，透明底：

```text
Image 1 shows a magnolia tree. Make a sprite sheet of 16 single magnolia blossoms from this tree, all different individuals, seen from many directions: facing us fully open, three-quarter left, three-quarter right, from the side, from slightly above, from slightly below, from behind with the sepals visible, half open, and cupped. Thick waxy petals that turn translucent at the thin edge, pale cream to blush white with a deeper rose flush at the base and fine veins; small bruises, curls and folds, no two petals alike. Arrange them in a strict 4 by 4 grid, one per cell, centred, the same scale, with generous empty space between them; nothing touches or overlaps.
Match the material quality of the reference exactly: a finely crafted miniature photographed with a macro lens; real wood fibre, real petals, real ceramics, tiny irregularities, wear and dust.
Light it with even, soft, shadowless daylight so the sheet can be re-lit later; neutral white balance, no coloured lamp light, no strong highlights.

Output: a PNG with a completely transparent background and a true alpha channel. Everything outside the objects is fully transparent (alpha 0). Clean natural edges, no drop shadow, no frame, no text.
```

铺满一片的材质，例子是屋瓦，2K：

```text
Make a seamless, tileable material photograph of the dark grey clay roof tiles of the house in Image 1, seen exactly straight on and filling the square edge to edge: 10 columns of half-round cover tiles with 8 overlapping courses each, slightly uneven hand-laid rows, chipped lips, faint lichen, dust in the channels, two or three fallen petals.
Match the material quality of the reference exactly: a finely crafted miniature photographed with a macro lens; real wood fibre, real petals, real ceramics, tiny irregularities, wear and dust.
Light it with even, soft, shadowless daylight so the sheet can be re-lit later; neutral white balance, no coloured lamp light, no strong highlights.
```

平的墙面，例子是小楼正面，4K，透明底：

```text
Image 1 shows a small two-storey Chinese timber tea house. Draw its long FRONT side as a flat architectural elevation: exactly straight on, no perspective, walls only, without the roof. Upper floor: carved balcony railing, timber posts and lattice windows. Ground floor: open folding lattice doors with the warm lit room visible behind them, a step, posts and brackets. Aged brown timber with visible grain, joints, worn edges. Plain panels carry no writing.
Match the material quality of the reference exactly: a finely crafted miniature photographed with a macro lens; real wood fibre, real petals, real ceramics, tiny irregularities, wear and dust.
Light it with even, soft, shadowless daylight so the sheet can be re-lit later; neutral white balance, no coloured lamp light, no strong highlights.

Output: a PNG with a completely transparent background and a true alpha channel. Everything outside the objects is fully transparent (alpha 0). Clean natural edges, no drop shadow, no frame, no text.
```

转身图，例子是兔子，4K，透明底：

```text
Image 1 shows a small white rabbit. Make a turnaround sheet of the same living rabbit sitting still: 8 views in a 4 by 2 grid, turning by 45 degrees from cell to cell: front, front-left, left side, back-left, back, back-right, right side, front-right. The camera is slightly above its eye level and does not change. Soft dense fur with fine single hairs, pink translucent ears, dark moist eyes. Same size, same pose and ground line in every cell.
Match the material quality of the reference exactly: a finely crafted miniature photographed with a macro lens; real wood fibre, real petals, real ceramics, tiny irregularities, wear and dust.
Light it with even, soft, shadowless daylight so the sheet can be re-lit later; neutral white balance, no coloured lamp light, no strong highlights.

Output: a PNG with a completely transparent background and a true alpha channel. Everything outside the objects is fully transparent (alpha 0). Clean natural edges, no drop shadow, no frame, no text.
```

### 3. 贴回去，重新打光

**整理。** 发给 GPT-6.3-Astra。

```text
把拆好的组件用到船上。贴图只是起点，大的起伏要有真的形状，不要像墙纸一样一贴了事。

1. 花树最重要。花瓣要薄、要软、透光，每朵都不一样，灯笼旁边的花瓣被照透，外圈是冷的夜色。从哪个角度看都有体积，转一整圈不许看出是纸片，不许突然跳图。
2. 瓦一片压一片，有檐口和屋脊。木头有纤维、拼缝和磨损，颜色压回深褐。窗户里看得见屋子。苔地有厚有薄。兔子是软毛。
3. 灯是主光，要有真的影子，东西和地面接触的地方要暗。灯下暖，三步以外沉进蓝夜。除了水、釉面、湿石头和铜，别的地方不要亮闪闪的。
4. 水里有完整、安静的倒影。船尾的金光是极细的光尘，成股、会断、有明有暗。
5. 冬天的雪是积在上面的厚度，不是刷一层白。

先只做春天竖屏的一张定帧，和原图并排给我看。还像游戏截图，就先别往下做。然后转一整圈，每 30 度看一张；花、楼、兔子、甲板、水池各放大看一处。

最后还是一个断网能打开的网页文件，八样互动和换季全部重新试一遍。
```

### 4. 近看还像塑料，就重画再投回

给船从几个方向各截一张图，让 Nano Banana 3 只换材质、不动轮廓地重画，再按同一个方向投回船上。瓦片、木头和兔子毛就是这么变真的。

**整理。** 这段发给 GPT-6.3-Astra，后面接着贴下面那段英文。

```text
去掉树、灯绳和会随季节变的东西，从〔船头斜前、侧面、船尾斜后、背面、正上方、船头近处〕各截一张图，按我给的英文模板用 Nano Banana 3 重画。每张只改主体和要换的材质，轮廓一个像素都不要动。第 1 张图放截图，第 2、3 张放参考图里对应的局部，4K。

重画好的图，按各自的机位投回同一套模型上，按朝向和遮挡混合，烘进贴图。灯灭的时候，投上去的亮度也要跟着暗下来。

先拿小楼正面试一张。对得上、确实更好，再铺开；对不齐或者看得出接缝，就退回去用原来的组件。
```

重画用的英文，例子是小楼正面，**原文**：

```text
Do a pixel-aligned MATERIAL RETOUCH of image 1 only. This is a texture projection plate. Preserve image 1's square crop, every edge, silhouette, camera angle, object position, size, framing and plain dark navy background EXACTLY. Do not zoom or recompose. Images 2 and 3 are MATERIALS AND LIGHTING REFERENCES ONLY. Retouch image 1 to match the fine photographic realism of the real handmade miniature in images 2 and 3. 〔Two storey Chinese timber tea house.〕 Keep every post, window lattice, room opening, table, door, step, railing, and each tile row and column exactly registered to image 1. Make the old clay tiles distinct overlapping grey half cylinders with thick chipped round lips, weathered grey ceramic ridge, a few tiny spots of moss. Carved deep brown openwork railing, golden pinheads, old wood with fine grain and worn joints, soft warm amber rice paper lit from within, warm white cores. Retain every item visible inside. No flowers, no tree, no lantern strings, no extra subjects. Soft local pools of amber light in blue night, small contact shadows. Matte surfaces, natural wear, tactile detail, sharp focus throughout the plate. No lettering, writing, signs, logos or markings.
```

### 5. 哪里不对，补哪句

**整理。**

花看着脏、发灰：

```text
树冠外圈的花现在发灰发褐。外圈应该是月光下偏冷的淡粉白，里圈才是灯照透的暖色。特别大的那几朵收小。
```

换季时冒出白条：

```text
换季的时候，船底下会冒出竖着的白光。没落下来的雪直接不画，不要把它挪到很远的地方藏起来。改完把四次换季逐帧看一遍。
```
