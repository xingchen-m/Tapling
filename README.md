# Pet

独立的桌面宠物，使用 Tauri 2 和 Canvas 2D。面向 macOS 15 及以上版本和 Windows。

## 使用

启动时猫咪显示在主屏工作区右下角。默认使用白猫皮肤，桃桃是可选皮肤之一。右键打开快捷气泡，可以换肤、开关特效、回到右下角或打开设置。换肤会保留装扮。

双击猫咪或点击菜单栏图标打开 920 × 600 设置窗口。左侧预览穿搭，中间切换目录，右侧调整选项。改动会保存到本机并同步到桌面。关闭设置窗口后桌宠继续运行，可在「通用设置」退出。

- 「热门套装」支持整套穿戴。左侧「随机一套」优先从已有套装抽取，目录为空时随机混搭。「还原」只恢复打开设置时的穿搭。
- 「皮肤」调整猫咪本体。「装扮」分别选择帽子、脸饰、颈饰、披风和桌面。邦戈鼓、钢琴等桌面提供视觉反馈，不播放音频。
- 「动作」选择六种性格、开关闲置自主动作或预览招牌动作。「专属互动」可分别开关摸头、躲猫猫、击掌和眼神跟随。

全局键鼠响应默认关闭。启用后，macOS 需要系统输入监控权限，仅向动画发送键盘分区、修饰键状态和鼠标按钮、滚轮事件。Windows 键盘按敲击节奏交替驱动左右爪。程序不保存输入内容。

## 添加套装

在 `src/characters/cat/presets.ts` 的 `presets` 数组中添加配方。以下示例仅供参考，项目默认不预置套装。

```ts
export const presets: readonly Preset[] = [
  {
    id: 'classic-bongo',
    name: '经典鼓手',
    category: '乐器',
    rank: 1,
    look: {
      skin: 'classic',
      hat: 'none',
      face: 'none',
      scarf: 'none',
      cape: 'none',
      desk: 'bongo',
    },
  },
]
```

每套使用唯一的 `id`，按 `rank` 从小到大排列。分类从 `category` 自动生成，可按名称、分类、编号或排名搜索。皮肤 ID 见 `src/characters/cat/skins.ts`，装扮选项见 `src/shared/model.ts`，其中 `scarf` 代表颈饰。整套穿戴后可以单独更换任意部件，不影响性格和互动开关。

角色注册入口在 `src/characters/registry.ts`。当前只启用猫咪，设置页的「更多角色」用于预留扩展。

## 开发

安装 Bun、Rust 和 Tauri 的平台构建工具。macOS 使用 Swift 编译辅助程序，Windows 使用系统 .NET Framework 的 C# 编译器。

- `bun install --frozen-lockfile` 安装依赖。
- `bun run dev` 启动桌宠开发模式，保持终端运行。保存 CSS 即时更新，修改 TypeScript 或 HTML 自动刷新窗口内容（动画重新开始），修改 Rust 自动编译并重启。修改 Swift 或 C# 辅助程序后需重新运行此命令。开发版使用独立的本地网页地址，首次启动时可能需要重新选择穿搭。
- `bun run typecheck` 检查前端类型。
- `bunx vitest run` 执行单元测试。
- `bun run package` 生成当前平台安装包。macOS 默认使用本地临时签名，未做公证。
- `bun run package --bundles app` 仅构建 macOS 应用，产物位于 `src-tauri/target/release/bundle/macos/Pet.app`。
