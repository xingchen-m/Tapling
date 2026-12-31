Ran list cat character and engine files
Ran count lines in cat character files
Analyzed renderer.ts:L1-144
Analyzed session.ts:L1-170
Analyzed stations.ts:L1-20
Analyzed options.ts:L1-21
Analyzed brain.ts:L1-420
Analyzed brain.ts:L421-809
Analyzed director.ts:L1-139
Analyzed moments.ts:L1-125
Analyzed surprises.ts:L1-113
Analyzed wardrobe.ts:L1-146
Analyzed index.ts:L1-48
Analyzed computer.ts:L1-91
Analyzed working.ts:L1-67
Analyzed signature.ts:L1-156
Analyzed bend.ts:L1-86
Analyzed presets.ts:L1-120
Analyzed variants.ts:L1-21
Analyzed timeline.ts:L1-78
Analyzed bursts.ts:L1-143
Analyzed companion.ts:L1-83
Analyzed inputSettings.ts:L1-122
Analyzed devices.ts:L1-271
Analyzed stations.ts:L1-121
Analyzed manner.ts:L1-59
Analyzed affection.ts:L1-101
Analyzed skins.ts:L1-120
Ran count cat skins and presets
Analyzed workstation.ts:L1-90
Analyzed reach.ts:L1-66
Analyzed controller.ts:L1-33
Analyzed model.ts:L1-61
Analyzed look.ts:L1-54
Ran check legacy ink, hats, and unused assets
Ran check workspace files and git status
Ran count non-test cat character lines and files

抱歉，刚才审错角色了。这次直接针对 **猫咪（`cat`）** 做一次第一性原理审核——**不默认任何已实现的功能应该留下，逐项拷问它的存在价值与真实代价。**

先给一个直观体量：`src/characters/cat/` 目前有 **77 个生产源码文件、9,150 行代码**（含测试 88 文件、10,917 行）。它膨胀到这个体量，不是因为“桌宠必须这么复杂”，而是因为经历了「老程序化邦戈猫 → P0 位图图集 → 多工位 → 多角色」几轮演进后，**每次只加新方案，几乎没删旧包袱**。

下面按“最值得质疑和砍掉的 6 块”逐一拆开：

---

### 1. 两套并行电脑桌管线 + 4 种工位 + 13 张桌子——最大的历史包袱

- **现状**：[stations.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/stations.ts#L12-L19) 和 [wardrobe.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/outfits/wardrobe.ts#L130-L145) 塞进了 4 种玩法、13 张桌子。其中光「电脑桌」内部就分裂成**两套完全不同的渲染与交互架构**：
  1. `computer`：走 P0 位图图集（[surfaces/index.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/surfaces/index.ts#L12-L38) + `standard/devices.ts`，15 键手绘位图）。
  2. `rose / office / gaming / terminal`：另起一套 60 键程序化全键盘（[desktop/computer.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/desktop/computer.ts#L20-L50) + [surfaces/workstation.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/surfaces/workstation.ts)），并且为了够到边缘键，专门写了 86 行身体弯腰贝塞尔形变（[anatomy/bend.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/anatomy/bend.ts)）和探身状态机（[desktop/reach.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/desktop/reach.ts)）。
  3. 除此之外还挂着 6 张主题玩具桌（`bongo / wood / piano / dj / arcade / mahjong`），为了给 DJ 盘和钢琴供数，连核心状态机 [brain.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/brain.ts#L50-L57) 都长出了 `discAngle`、`sweep`、`spin`、`pianoKey` 这种只服务单张桌子的脏字段。

- **质疑**：
  - **为什么两套电脑桌共存？** P0 15 键手绘质感最好但键少；程序化 60 键能按全键但视觉像矢量贴图，还拖出一整套 `bend.ts` 形变补丁。两者并存让“电脑桌”体验割裂、测试和维护翻倍。**应该二选一**，而不是两个都留。
  - **「双爪打字 (`typing`)」和「节奏拍击 (`rhythm`)」真的需要拆成两个工位吗？** 用户在日常打字时根本不关心“回车是双爪拍还是右爪拍”。
  - **`dj`、`arcade`、`mahjong`（茶桌）、`piano` 有留下的必要吗？** 在桌面角落 200px 窗口里，这几张桌子的实际长期使用率极低，属于“展示页撑数量、日常没人用”的典型，却贡献了大量特判渲染和碰撞代码。

- **建议**：工位收敛为 **「键鼠」+「纯拍桌/打字」+「无桌陪伴」** 3 档；桌子只留 **3–4 张高辨识度核心桌**（1 套统一架构的电脑桌换 2–3 套配色 + 1 张经典邦戈鼓/木桌），砍掉 `dj / arcade / mahjong / piano / rgb / hacker` 以及 `bend.ts`（如果选 P0 路线）或 P0 位图桌（如果选程序化路线）。

---

### 2. 六套互相打架的行为状态机，把 `brain.ts` 撑到了 809 行

- **现状**：猫身上同时跑着 6 套独立行为系统：
  1. `Pastimes`（6 个闲置道具表演：[actions/pastimes/timeline.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/pastimes/timeline.ts)）
  2. `Surprises`（装扮彩蛋：[actions/surprises.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/surprises.ts)）
  3. `Moments`（每日挥爪 / 深夜哈欠 / 睡着做梦 / 退格问号 / 复制打印机：[actions/moments.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/moments.ts)）
  4. `WorkRhythm`（打字微点头、退格 3 次歪头、连打 45 秒眨眼：[actions/working.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/working.ts)）
  5. `CatReaction + Manner`（躲猫猫 / 击掌 / 6 种性格招牌动作：[actions/signature.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/signature.ts)、[actions/manner.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/manner.ts)）
  6. `Affection`（按额头/脸颊/耳朵/鼻子/帽子 5 个部位区分的摸头状态机：[actions/affection.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/affection.ts)）
  - 因为它们互相冲突，[brain.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/brain.ts#L728-L742) 和 [director.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/actions/director.ts#L67-L133) 写满了 10+ 条件的互斥布尔墙（甚至专门写“退格微歪头升级为退格问号时的交叉淡化”）。

- **逐项质疑**：
  - **`WorkRhythm`（直接砍）**：做的是 `tilt: 0.09 rad / lift: 0.08` 级别极微弱的晃动。用户在敲键盘时盯着自己的编辑器，根本看不到角落 200px 猫咪微微点了一下头，但它却和 `Moments`、`Pastimes` 强耦合。
  - **`Surprises`（直接砍）**：20 顶帽子里只给 7 顶配了彩蛋，触发门槛极苛刻（空闲 5–42 秒 + 没开安静模式 + 没其他动作 + 掷骰子 24%–40% + 100 秒冷却），大多数用户一辈子都触发不到，却在设置里多占一个独立开关、在 `brain` / `director` / `renderer` / `posture` 全链路留钩子。
  - **`Moments`（大幅精简或砍掉半数）**：连按 6 次退格出问号、复制出打印机，实际用起来很莫名其妙（尤其隐私模式下用户不知道它在响应什么）；而 `Moments` 自己直接读写 `localStorage('app.greeted')` 又挂着 `runtime/rhythm` 连击火苗，职责非常混乱。
  - **6 种性格（`playful / curious / laidBack / lively / shy / aloof`）**：在无台词的 200px 桌宠上，用户根本分不清「俏皮」和「好奇」、「慵懒」和「高冷」的区别。压缩成 **2–3 个性格反差极大** 的选项（甚至直接取消抽象性格，只留“活跃 / 安静”节奏），比 6 个似是而非的标签更有感知。
  - **6 个 `Pastimes` 道具表演**：喝咖啡 vs 吃小鱼干、画画 vs 翻漫画明显同质化；而且为了播它们，[renderer.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/renderer.ts#L118-L130) 必须把整张电脑桌透明淡出、退场再淡回。精简到 **2–3 个最有记忆点的闲置动作**（例如：玩毛线球、喝咖啡/打盹）就够了。
  - **5 部位摸头 (`forehead / cheek / ear / nose / hat`)**：在 200px 窗口里判定区极小，用户只想“摸猫”，分不出也记不住“戳鼻子会瞪眼、摸耳朵会抖耳、连摸额头 3 次才抱手”。简化成 **摸头（开心眯眼）+ 连戳身体（晕/反应）** 更直觉。

---

### 3. 装扮槽位与内容极度膨胀：~3,000 行手写矢量坐标

- **现状**：[wardrobe.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/outfits/wardrobe.ts) + [skins.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/skins.ts) + [presets.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/presets.ts) 堆了 **20 套皮肤、20 顶帽子、8 脸饰、8 颈饰、8 披风、30 套热门预设（分 5 类）**。
- **质疑**：
  - **`cape`（披风）槽位真的值得存在吗？** 猫咪大部分时间是半身趴在桌后，下半身被桌面挡死，披风只露出肩膀边角，视觉收益极低；而且在 [definition.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/definition.ts#L86-L90) 里还不得不靠 `styleMix` 硬编码互斥规则（喷气背包必须配宇航头盔、兜帽/蛙蛙头套强制脱围巾、宇航头盔/纸箱强制脱脸饰）——这本身就是槽位设计过细的信号。
  - **数量多 ≠ 质量高，反而拉高多角色门槛**：很多皮肤只是微调渐变色，30 套预设还要配搜索框、收藏、最近使用、5 个分类 Tab。在多角色时代，猫咪这 60+ 件纯代码矢量配饰会让新角色（比如 `puff`）天然显得单薄，也让未来每次调整猫咪头部比例变成灾难（44 件硬编码坐标全要重调）。
- **建议**：砍掉 `cape`（甚至评估是否砍掉大部分遮挡严重的 `scarf`），装扮聚焦在桌宠最显眼的 **「头饰（帽子）+ 脸饰」**；皮肤精简到 **6–8 套辨识度高的**（白猫、桃桃、大橘、三花、奶牛、黑猫、赛博），预设收敛到 **6–8 套精品**，干掉预设搜索框和 5 个分类 Tab。

---

### 4. 三套重叠的特效系统 + 把内部常量暴露成了 UI 滑块

- **现状**：敲一下键盘，猫咪背后同时存在 3 套互相重叠的视觉反馈：
  1. [bursts.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/bursts.ts) + `effects.ts`：拍键喷星星、彩虹、金币、火花、01 矩阵、喷射尾焰；
  2. [devices.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/settings/devices.ts#L28-L62)：电脑桌 5 个特效开关（浮动键帽、键盘波纹、拍击火花、鼠标点击光环、连击增强）+ 4 个键帽配色 + 字号/速度 2 个滑块；
  3. `runtime/rhythm` 连击火苗（又在键鼠页多占一个开关）+ `ink`（5 种爱心/粒子描边色：[shared/model.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/shared/model.ts#L39)）。
- **质疑**：
  - 200px 的桌面小宠，同时喷金币、出波纹、冒火花、飘键帽、烧连击火苗，只会让屏幕角落非常廉价吵闹。
  - **「浮动键帽字号 75%–150%」「飘动速度 75%–150%」「4 种键帽配色」「5 种 `ink` 描边色」「6 种粒子主题」**——没有任何普通用户想为了一个桌宠调十几个特效微调滑块，这些全是开发期把内部调参直接做成设置的产物。
- **建议**：直接砍掉 `BurstPool`（掉金币/黑客 01 矩阵）和 `ink` 配色体系，以及字号/速度/配色微调；整个特效层收敛为 **「简洁 / 关」**（或保留干净的按键高光 + 极简键帽提示），代码和设置页立刻清爽一半。

---

### 5. 猫咪的私有历史债，反向污染了共享层和多角色抽象

- [shared/model.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/shared/model.ts#L1-L61) 把猫咪专属的 20 顶帽子、8 条围巾、8 件披风、13 张桌子、5 种 `ink`、6 种性格全部写进了 `shared` 全局联合类型（连多角色后 `puff` 加新发夹都得去改共享 `MascotHat`）；
- [cat/definition.ts](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/characters/cat/definition.ts#L91-L103) 还背着远古 `peach.` 键名迁移逻辑；
- [src/settings/meadow.svg](file:///Users/xingchen/Personal/Projects/Playground/Backend/pet/src/settings/meadow.svg) 已弃用但仍在仓库里。

---

### 总结：如果按「只留用户真正在意的核心体验」做一次瘦身

| 模块 | 当前状态 | 质疑后的去留建议 |
|---|---|---|
| **工位 & 桌子** | 4 工位 × 13 桌，两套电脑桌管线并行 + `bend.ts` | **大砍**：统一成 1 套电脑桌管线，收敛为 3 工位 × 3–4 张桌，砍掉 `dj/arcade/mahjong/piano` |
| **行为系统** | 6 套并行状态机（`brain.ts` 809 行 + `director.ts`） | **砍半**：删 `WorkRhythm`、`Surprises`、`Moments` 中的怪异彩蛋；6 性格缩成 2–3 个或取消；6 道具缩成 2–3 个；5 部位摸头合并成 2 种互动 |
| **装扮 & 皮肤** | 20 皮肤 + 44 配饰 + 30 预设（~3,000 行） | **大减法**：砍掉 `cape` 槽位，精选 6–8 皮肤 + 10 件左右高辨识度头/脸饰 + 6–8 预设 |
| **特效系统** | `BurstPool` + 电脑桌 5 开关 + 2 滑块 + `ink` + 火苗 | **大砍**：删 `BurstPool`、`ink`、字号/速度滑块，收敛成 1–2 个干净开关 |
| **代码体量预期** | **77 文件 / 9,150 行** | 可压到 **~25–30 文件 / 3,000 行左右**，核心手感（P0 键鼠拍打、摸头、打盹、换装）一点不丢，反而更精致、好维护 |

你现在正好也在重构，如果对上面哪几刀有共鸣（比如先决定**电脑桌留 P0 位图还是 60 键程序化**、**砍不砍 `WorkRhythm / Surprises / BurstPool / cape / 主题玩具桌`**），告诉我你的取舍边界，我可以按你划的线整理一份精确的删减重构方案。