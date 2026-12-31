# P0 · Bongo Cat Mver 标准键鼠模式

独立的离线浏览器预览。左栏是原版模式 1，右栏套用 Tapling 的桃桃皮肤。两栏共用一次输入采样、同一组手臂顶点和同一套图层顺序。无需启动 Tauri，不会读取或保存 Tapling 的设置，也不监听其他窗口。

[peach.ts](peach.ts) 在载入时使用项目里的 `catSkins.peach`、`coatPaint` 和 `markings` 生成毛色图。内耳和腮红按原版五官位置对齐，原始底图和每张爪子图的透明度保持不变。鼠标手在身体坐标中取色，肩膀两侧的渐变连续。键鼠、按键灯光和表情仍使用原图。

## 构建和检查

在项目根目录执行以下命令。构建与检查都可在最后传入同一个自定义 HTML 路径，默认使用 `dist/p0.html`。

```sh
bun prototypes/p0/build.mjs
node_modules/.bin/tsc --noEmit --module esnext --target es2023 --moduleResolution bundler --skipLibCheck --strict prototypes/p0/main.ts
node prototypes/p0/check.mjs
```

检查使用 Chromium Headless Shell，在 WebGL 和 Canvas 2D 下逐像素对照两栏的透明度和未被爪子遮挡的键盘区域，覆盖组合输入、松键回退、表情、鼠标、失焦和窗口缩放。两种渲染方式都要求透明边界一致，Canvas 2D 的抗锯齿像素允许 1/255 的透明度舍入差。另从两栏的 WebGL 顶点缓冲读取采样点，核对四角和中心的手臂坐标、肩根和描边宽度。

## 原始参数与资源

基准为 [MMmmmoko/Bongo-Cat-Mver](https://github.com/MMmmmoko/Bongo-Cat-Mver/tree/4da0b9468ad3b6ffaa096eba3f080501d6ab0b5c) 的 `4da0b946`。仓库标签为 `v1.6.0`，`include/header.hpp` 的程序版本为 `v0.1.4`。保留原项目的 [MIT 声明](mver/LICENSE)，构建时一并写入 HTML。

- [启动器配置](https://github.com/MMmmmoko/Bongo-Cat-Mver/blob/4da0b9468ad3b6ffaa096eba3f080501d6ab0b5c/CatUILauncher/config.json) 原样保存在 `mver/config.json`。选用其中明确指定的模式 1，启用鼠标、左手模式、相对移动和表情保持。它与缺少配置文件时的四键回退值及发行包默认打开的模式 98 不同。
- [标准模式图层](https://github.com/MMmmmoko/Bongo-Cat-Mver/tree/4da0b9468ad3b6ffaa096eba3f080501d6ab0b5c/BongoCatMver/img/standard) 按原文件名放在 `mver/img/standard`。来自 [0.1.4 发行包](https://github.com/MMmmmoko/Bongo-Cat-Mver/releases/tag/v1.6.0) 的 41 张 PNG 逐个核对过仓库 Git blob ID。原始底图为 612 × 354，原窗口为 612 × 352，保持左上角原点并裁掉最下方两行。
- [mode1_standard.cpp](https://github.com/MMmmmoko/Bongo-Cat-Mver/blob/4da0b9468ad3b6ffaa096eba3f080501d6ab0b5c/BongoCatMver/src/mode/mode1_standard.cpp) 决定鼠标映射和图层顺序。[catfunc.cpp](https://github.com/MMmmmoko/Bongo-Cat-Mver/blob/4da0b9468ad3b6ffaa096eba3f080501d6ab0b5c/BongoCatMver/src/catfunc.cpp) 决定贝塞尔采样、渐细的双层三角带、按键优先级和表情切换。WebGL 沿用相应的三角扇和三角带。禁用 WebGL 时，Canvas 2D 复用相同顶点，边缘抗锯齿会有差异。

## 试玩

鼠标在页面内移动，左键、右键和两个侧键触发对应图层。主键盘的 `1–7`、`Q E R`、空格、`A D S W` 共 15 个键有映射。多个键可以同时亮起，手落在最近按下且仍按住的键上。小键盘 `1–4` 切换表情，单引号清除。原配置的标准模式音效列表为空。

用页面可视区代替 Windows 工作区，首次收到鼠标事件之前取中心位置。页面失焦时释放按键。窗口置顶、系统级输入和窗口拖放不在网页中实现。窗口足够大时以原始尺寸显示，小窗口按比例缩小。输入变化按配置的 60 FPS 上限更新，静止时不重复绘制。
