# Tapling P1 · 白猫与桃桃

独立离线对比页。两种皮肤与原木桌、邦戈鼓、经典电脑桌共用同一份输入。拿[原 P0](../p0/README.md)作为基准，保留 612 × 352 画布、猫咪的身体和五官。页面只响应本窗口的键鼠，不读写桌宠配置。

## 体验

- 演示循环 12 秒。点击八个姿态按钮定格，方向键逐个切换，拖动时间轴查看动作。系统启用减少动态效果时从静帧开始。
- 点击画面或列名放大同桌的两种皮肤。再点一次或按 Esc 返回。打开「P0 轮廓」可对照头部和五官，「桌宠尺寸」显示 260 × 220 的窗口范围。
- 点「键鼠试玩」或直接按 A、D、空格进入实时模式。按画面方向，木桌和鼓面分别为左拍、右拍、双拍。电脑桌沿用 P0 的鼠标手、键盘手与按键高亮。Esc 退出试玩。

## 构建与检查

在项目根目录执行。若要与以前保存的 P0 页面比较，最后一条命令的第二个路径参数可直接传入那份 HTML。

```sh
bun prototypes/p0/build.mjs
bun prototypes/p1/build.mjs
node_modules/.bin/tsc --noEmit --module esnext --target es2023 --moduleResolution bundler --skipLibCheck --strict prototypes/p1/main.ts
node prototypes/p1/check.mjs dist/p1.html dist/p0.html
```

检查只启动 Chromium Headless Shell。分别在 WebGL 和 Canvas 2D 下回放输入，对比两版电脑桌的完整画布，同时检查其他桌面未被手掌和鼓面覆盖的头部、肩部缺口、输入释放和预览控件。造型和遮挡效果留给看图的人判断。

## 代码边界

- [cat.ts](cat.ts) 读取 P0 素材并沿桌沿分离猫身，复用原有毛色、抬爪图及手臂曲线。原素材的 [MIT 声明](../p0/mver/LICENSE) 随构建嵌入 HTML。
- [tables.ts](tables.ts) 负责原木桌和邦戈鼓及按压反馈。[scene.ts](scene.ts) 选择落爪和图层顺序，电脑桌直接调用 [P0 渲染器](../p0/render.ts)。
- [playback.ts](playback.ts) 统一生成演示和实时输入的动作快照。[main.ts](main.ts) 管理播放与按键状态，[view.ts](view.ts) 管理对比布局、放大和轮廓叠加。
