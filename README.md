<p align="center"><img src="./icon.svg" width="104" alt="Tapling 桌面猫咪"></p>

# Tapling

一只陪你敲键盘的桌面猫咪。它会在桌角打盹、探头、跟你击掌，也能跟着打字节奏拍邦戈鼓。用 Tauri 2 和 Canvas 2D 构建，面向 macOS 15+ 和 Windows。无需账号，设置保存在本机。

## 第一次使用

首次启动时，猫咪会出现在主屏右下角。拖动它可以换位置，下次启动会恢复位置和显示模式。双击猫咪或点击菜单栏、系统托盘中的 Tapling 图标打开设置。关闭设置窗口后猫咪会继续陪着你。

| 想做什么 | 去哪里 |
| --- | --- |
| 给猫咪换造型 | 选择「皮肤」，再到「装扮」搭配帽子、脸饰、颈饰、披风和桌面。桃桃是可选皮肤之一 |
| 收藏或找回套装 | 点卡片右上角的爱心，再用「收藏」筛选。「最近」按穿戴顺序保留 8 套 |
| 清空或撤销穿搭 | 在「装扮」重置单个部件，或点「清空全部」保留皮肤。预览下方的「撤销」可逐步回退本次设置窗口中的穿搭变化 |
| 随机试穿 | 点击预览下方的随机按钮，旁边的下拉箭头可切换热门套装和盲盒混搭 |
| 保存与分享 | 点「保存搭配」命名入柜。在「我的衣橱」点卡片上的「•••」重命名、覆盖、删除或分享。展开「分享与导入」可复制或粘贴 JSON 分享码 |
| 切换白天与夜晚 | 在「通用设置 → 外观」选择跟随系统、浅色或深色 |
| 调整猫咪的脾气 | 在「动作」切换六种性格，预览画画、翻漫画、偷吃小鱼干等动作。可单独关闭闲置自主动作、模仿主人和装扮彩蛋 |
| 想要安静一点 | 在「专属互动」单独关闭摸头、躲猫猫、击掌或眼神跟随，也可在「特效系统」关闭特效 |
| 先看键鼠效果 | 打开「键鼠响应 → 试试键鼠反馈」，在蓝色区域按键、移动、点击或滚动。按 Esc 或移开焦点结束，无需系统权限 |
| 让猫咪跟着打字 | 点「换上电脑桌」，再开启「全局键鼠响应」。也可到「装扮 → 桌面」选择五款电脑桌之一 |
| 自定义键鼠反馈 | 在「键鼠响应」调整鼠标位置、移动幅度和键帽按压。在「特效系统」开关浮动键帽、波纹、火花、点击光环和连击增强 |
| 避免遮挡工作 | 在「桌面显示」调整大小、透明度、镜像、吸附和置顶。工作模式让点击穿透，勿扰模式隐藏猫咪并暂停全局响应 |
| 登录后自动出现 | 安装版的「通用设置 → 开机自启」 |
| 找回猫咪或退出 | 通过菜单栏或系统托盘打开「通用设置」，选择「回到右下角」或「退出 Tapling」 |

右键点击菜单栏或托盘图标可恢复互动、进入工作模式、切换勿扰、随机换装或归位。右键点击猫咪可以快速换肤、切换特效或打开设置。邦戈鼓、钢琴等桌面提供视觉反馈，暂不播放音频。

## 权限和隐私

**全局键鼠响应默认关闭。** 不开启时，仍可直接点击、抚摸和拖动猫咪。

- macOS 初次开启需要允许「输入监控」。按界面提示打开「系统设置 → 隐私与安全性 → 输入监控」，允许 Tapling 后切回设置窗口即可。如果系统要求重启应用，请退出并重新打开 Tapling，再检查开关。
- Windows 使用本机原始输入事件驱动拍爪。若监听中断，请重新打开开关。
- 默认用分区和圆点展示跨应用的按键。可选的「游戏键显示」仅会额外显示 WASD、方向键和空格。直播或共享屏幕时请留意这个开关。
- 输入只用于本地动画，不保存或上传输入内容。关闭开关会停止辅助程序。更多细节见[隐私说明](PRIVACY.md)。

**开机自启默认关闭。** 开启后仅对当前用户生效。macOS 如提示需要确认，请在系统登录项中允许 Tapling。Windows 如已在系统中禁用启动项，请同时检查「设置 → 应用 → 启动」。恢复桌宠默认设置会关闭全局输入，保留系统登录项。如需移除登录项，请在卸载前关闭开机自启。

## 从源码运行

安装 Bun、Rust 和 [Tauri 平台构建依赖](https://v2.tauri.app/start/prerequisites/)。macOS 需要 Swift 编译器，Windows 需要 .NET Framework 的 C# 编译器。

```sh
bun install --frozen-lockfile
bun run dev
```

保持开发终端运行。保存 CSS 即时更新，修改 TypeScript 或 HTML 自动刷新窗口内容，修改 Rust 自动编译并重启。修改 Swift 或 C# 后需重新启动开发命令。开发版的偏好与安装版分开保存，开发版不会注册登录项。

| 命令 | 用途 |
| --- | --- |
| `bun run typecheck` | 检查 TypeScript 类型 |
| `bun run test` | 运行单元测试 |
| `bun run bench` | 用本地无头 Chromium 测量动画性能，见[复测方法和阶段对比](docs/performance.md) |
| `bun run build` | 编译前端与当前平台的输入辅助程序 |
| `bun run package` | 构建当前平台的应用安装包 |
| `bun run package --bundles app` | 仅构建 macOS 应用，输出到 `src-tauri/target/release/bundle/macos/Tapling.app` |

### macOS 本地打包与输入监控

反复打包时，请用同一张证书签名。临时签名（`-`）用代码哈希识别程序，修改代码后，系统可能无法把新版和原来的「输入监控」授权对应起来。仅保持应用名称和 Bundle ID 不变仍可能失效。

1. 首次打包前，打开「钥匙串访问 → 证书助理 → 创建证书」，名称填 `Tapling Local Code Signing`，身份类型选「自签名根证书」，证书类型选「代码签名」。保存在登录钥匙串，在证书的「信任」中仅将「代码签名」设为「始终信任」。
2. 运行 `security find-identity -v -p codesigning`，确认能看到该有效身份。保留证书及私钥，同名重建也会改变身份。不要把私钥提交到仓库。
3. 运行 `bun run package --bundles app`。Tauri 会用这张证书签署 `tapling-input` 和 `Tapling.app`。退出旧版，覆盖安装到固定位置（例如 `/Applications/Tapling.app`），再从该位置启动。
4. 从旧版 Pet 或临时签名迁移时，可能需要重新授权一次。若开关已打开但键盘仍无响应，退出应用，在「系统设置 → 隐私与安全性 → 输入监控」移除旧条目，重新打开新版并开启全局键鼠响应，按系统提示授权并重启应用。

可用以下命令检查安装版。比较两次构建的 `designated` 规则，主程序和辅助程序各自的标识与证书指纹应保持稳定。

```sh
app=/Applications/Tapling.app
codesign --verify --deep --strict --verbose "$app"
codesign -dr - "$app"
codesign -dr - "$app/Contents/MacOS/tapling-input"
```

本地自签名未经 Apple 公证，仅适合本机使用。已有其他签名身份时，可通过下面的命令覆盖默认值。仅临时试用时可将证书名称换成 `-`，重新打包后可能需要再次授权。开发命令 `bun run dev` 不使用安装包签名。

```sh
bun run package --bundles app --config '{"bundle":{"macOS":{"signingIdentity":"你的证书名称"}}}'
```

## 添加套装

在 `src/characters/cat/presets.ts` 中为 `presets` 增加配方。下面的示例可放在数组定义之前，再将 `drummer` 加入数组。

```ts
const drummer = {
  id: 'peach-bongo-demo',
  name: '桃桃鼓手',
  english: 'Peachpaw Drummer',
  category: '经典本命',
  rank: 101,
  look: {
    skin: 'peach',
    hat: 'none',
    face: 'none',
    scarf: 'none',
    cape: 'none',
    desk: 'bongo',
  },
} as const
```

每套使用唯一的 `id`，按 `rank` 从小到大排列。分类请沿用已有的 `category`。皮肤 ID 见 `src/characters/cat/skins.ts`，装扮选项见 `src/shared/model.ts`，其中 `scarf` 代表颈饰。整套穿戴后可以单独更换任意部件，不影响性格和互动开关。

套装可指定 `vfxTheme` 和推荐色 `ink`。主题支持 `rainbow`、`matrix`、`coins`、`stars`、`sparks` 和 `jets`。完整套装的主题优先于皮肤主题，手动选择的颜色优先于推荐色。关闭特效或启用系统减少动态效果后不再发射粒子。

当前只启用猫咪。添加角色时参考 `src/characters/cat/definition.ts` 实现 `CharacterDefinition`，通过 `src/characters/registry.ts` 的 `registerCharacter` 注册后，角色会出现在「更多角色」里。每个角色的穿搭、收藏、最近使用和自建套装分别保存，外观主题由所有角色共享。

## 参与项目

欢迎提交问题、改进动画或添加新装扮。请先阅读[贡献指南](CONTRIBUTING.md)。涉及隐私或安全的问题请按[安全说明](SECURITY.md)私下报告。

项目采用 [MIT 许可证](LICENSE)。第三方依赖遵循各自的许可证。
