<p align="center"><img src="./icon.svg" width="104" alt="Tapling 桌面猫咪"></p>

# Tapling

一只陪你敲键盘的桌面猫咪。它会在桌角打盹、探头、跟你击掌，也能跟着打字节奏拍邦戈鼓。用 Tauri 2 和 Canvas 2D 构建，面向 macOS 15+ 和 Windows。无需账号，设置保存在本机。

## 第一次使用

启动后，猫咪会出现在主屏右下角。拖动它可以换位置。双击猫咪或点击菜单栏、系统托盘中的 Tapling 图标打开设置。关闭设置窗口后猫咪会继续陪着你。

| 想做什么 | 去哪里 |
| --- | --- |
| 给猫咪换造型 | 选择「皮肤」，再到「装扮」搭配帽子、脸饰、颈饰、披风和桌面。桃桃是可选皮肤之一 |
| 试穿后反悔 | 点预览下方的「还原」，恢复到打开设置时的穿搭 |
| 调整猫咪的脾气 | 在「动作」切换性格、预览动作或关闭闲置自主动作 |
| 想要安静一点 | 在「专属互动」单独关闭摸头、躲猫猫、击掌或眼神跟随，也可在「特效系统」关闭特效 |
| 让猫咪跟着打字 | 在「输入系统」开启「全局键鼠响应」 |
| 登录后自动出现 | 安装版的「通用设置 → 开机自启」 |
| 找回猫咪或退出 | 通过菜单栏或系统托盘打开「通用设置」，选择「回到右下角」或「退出 Tapling」 |

右键点击猫咪可以快速换肤、切换特效或打开设置。邦戈鼓、钢琴等桌面提供视觉反馈，暂不播放音频。

## 权限和隐私

**全局键鼠响应默认关闭。** 不开启时，仍可直接点击、抚摸和拖动猫咪。

- macOS 初次开启需要允许「输入监控」。按界面提示打开「系统设置 → 隐私与安全性 → 输入监控」，允许 Tapling 后切回设置窗口即可。如果系统要求重启应用，请退出并重新打开 Tapling，再检查开关。
- Windows 使用本机原始输入事件驱动拍爪。若监听中断，请重新打开开关。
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
| `bun run build` | 编译前端与当前平台的输入辅助程序 |
| `bun run package` | 构建当前平台的应用安装包 |
| `bun run package --bundles app` | 仅构建 macOS 应用，输出到 `src-tauri/target/release/bundle/macos/Tapling.app` |

macOS 本地构建默认使用临时签名，未经公证。重新签名或移动应用后，系统可能要求重新授权。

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

角色注册入口在 `src/characters/registry.ts`。当前只启用猫咪，设置页的「更多角色」用于预留扩展。

## 参与项目

欢迎提交问题、改进动画或添加新装扮。请先阅读[贡献指南](CONTRIBUTING.md)。涉及隐私或安全的问题请按[安全说明](SECURITY.md)私下报告。

项目采用 [MIT 许可证](LICENSE)。第三方依赖遵循各自的许可证。
