# 猫咪动作对照

在仓库根目录运行 `bun run review` 后打开 `dist/review.html`。需要把文件放到其他位置时，运行 `bun prototypes/review/build.mjs /路径/Tapling-Review.html`。页面内嵌图集、许可和代码，离线可用。键鼠试玩只接收页面事件。

- 在「基础对照」同步看白猫和桃桃使用原木桌、邦戈鼓、经典电脑桌。切换演示动作可对比同一时刻的轮廓。
- 在「桌面」中放大桃桃电脑桌，键鼠联动的第一拍是 Esc。放慢到 0.25 倍可以看弯腰、按住和收回。鼠标换边后，远端随键盘布局改变。
- 在「动作」切到电脑桌，勾选「中途打断」，观察手、道具、键帽三者何时交接。点卡片放大，左右键逐帧，Esc 返回。
- 在「皮肤」「装扮」「套装」选择同一个动作，检查肩根毛色、衣领、脸饰和遮挡。低速播放适合查手型，原速播放适合看节奏。

页面通过 [Scene](scene.ts) 创建实际角色和动作调度器。[回放](playback.ts) 只提供演示时钟、输入和动作起点。回看时从头重放输入，避免直接跳时间遗漏松键。默认显示桃桃，演示用键帽与全特效独立于桌宠偏好。

## 修改入口

| 要改什么 | 先看哪里 | 需要保留的行为 |
| --- | --- | --- |
| 键鼠与其他桌面 | [桌面接口](../../src/characters/cat/surfaces/types.ts)、[落爪选择](../../src/characters/cat/anatomy/arms/index.ts) | 桌面提供左右目标和反馈。鼠标按原行程移动。经典桌保留 P0 拍击帧，远端琴键靠高亮表达。 |
| 全键盘弯腰 | [按压时间线](../../src/characters/cat/desktop/reach.ts)、[外轮廓和爪尖](../../src/characters/cat/anatomy/bend.ts) | 精确输入按键心选姿势。左爪留在鼠标上，耳根、脸和装扮随身体移动。命中复用同一帧的轮廓。 |
| 持物、擦汗、哈欠 | [手型](../../src/characters/cat/anatomy/arms/posed.ts)、[动作目录](../../src/characters/cat/actions/pastimes.ts) | 持物基准来自 P0 的鼠标爪和按键爪。宽度收至 92%，长度保留。动作只定义平移、旋转和道具关键帧。肩根留开口，按身体坐标取毛色。 |
| 道具与输入抢占 | [动作归属](../../src/characters/cat/actions/intent.ts)、[时间线](../../src/characters/cat/actions/pastimes/timeline.ts)、[道具绘制](../../src/characters/cat/standard/props.ts) | 真实输入接管时，道具冻结进度、淡出并立即交还命中区域。道具、手、表情共用一次姿态采样。 |
| 毛色和装扮 | [毛色](../../src/characters/cat/standard/coat.ts)、[衣橱](../../src/characters/cat/outfits/wardrobe.ts) | 头、爪和配件共用同一个身体变换。持物时肩根衔接花纹，掌端保留本色。半透明角色在合成后统一调透明度。 |

## 上游依据

- [Mver 标准模式](https://github.com/MMmmmoko/Bongo-Cat-Mver/blob/4da0b9468ad3b6ffaa096eba3f080501d6ab0b5c/BongoCatMver/src/mode/mode1_standard.cpp#L244-L352)和[鼠标爪算法](https://github.com/MMmmmoko/Bongo-Cat-Mver/blob/4da0b9468ad3b6ffaa096eba3f080501d6ab0b5c/BongoCatMver/src/catfunc.cpp#L518-L670)分别使用独立按键帧和按鼠标位置采样的曲线。Tapling 保留两种手型来源。图层来源和原始配置见 [P0](../p0/README.md) 与 [MIT 声明](../../public/Bongo-Cat-Mver-LICENSE.txt)。
- [按键偏移 #1129](https://github.com/ayangweb/BongoCat/issues/1129)与[修复 #1131](https://github.com/ayangweb/BongoCat/pull/1131/files)说明图层留白会影响坐标。[另一侧按键图 #1193](https://github.com/ayangweb/BongoCat/issues/1193)与[修复 #1210](https://github.com/ayangweb/BongoCat/pull/1210/files)涉及左右手资源选择。这里保留裁剪前的图层原点，双向检查绘制和点击位置。
- [kuroni #88](https://github.com/kuroni/bongocat-osu/pull/88/files)允许独立配置鼠标手位置，[#161](https://github.com/kuroni/bongocat-osu/issues/161)与[#174](https://github.com/kuroni/bongocat-osu/issues/174)记录了调整轮廓和换肤时遇到的问题。Tapling 将手型、朝向和毛色分开处理。
- [动作共存 #1107](https://github.com/ayangweb/BongoCat/issues/1107)和[方案 #1137](https://github.com/ayangweb/BongoCat/pull/1137/files)采用独立计时、共享参数按顺序覆盖。这里按部位明确优先级，键鼠优先，眼神、呼吸和特效可以并行。
- VPet 的 [FoodAnimation](https://github.com/LorisYounger/VPet/blob/e75f3794f6eff639c491ad47b948e8098177ebaa/VPet-Simulator.Core/Graph/FoodAnimation.cs#L190-L214)、[喝水配置](https://github.com/LorisYounger/VPet/blob/e75f3794f6eff639c491ad47b948e8098177ebaa/VPet-Simulator.Windows/mod/0000_core/pet/vup/Drink/info.lps)和[夹层错位修复](https://github.com/LorisYounger/VPet/commit/c23eb52bc23576e2ca1afaeab77d6b848996d6da)展示了把道具夹在前后景之间的做法。Tapling 的鱼、杯子等道具用 Canvas 绘制，双爪各自定位。
