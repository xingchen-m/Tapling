# 参与 Tapling

建议每次改动只解决一个问题。涉及界面或动画时，请说明触发步骤，附上截图或短视频。录制前隐藏桌面上的私人内容。

## 代码位置

| 内容 | 入口 |
| --- | --- |
| 角色、皮肤、套装 | `src/characters/registry.ts`、`src/characters/cat/` |
| 动画调度与输入 | `src/engine/`、`src/runtime/deskRuntime.ts` |
| 设置与偏好 | `src/settings/`、`src/storage/` |
| 窗口、托盘与登录项 | `src-tauri/src/` |
| 系统输入辅助程序 | `native/` |

新增套装可直接参考 [README 示例](README.md#添加套装)。请使用自己创作或有权分发的素材，并附上必要的来源和授权信息。

## 提交前

先按 [开发说明](README.md#从源码运行) 安装依赖。在项目根目录运行以下命令。

```sh
bun run typecheck
bun run test
bun run build
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo check --manifest-path src-tauri/Cargo.toml --locked
```

`bun run build` 会生成原生构建依赖的辅助程序。Windows 和 macOS 的辅助程序实现不同，请标明实际测试的平台，区分模拟测试与系统实测。

## 交互验收

- 确认设置可以反复开关，穿搭同步到桌面，重启后保持设置。
- 输入相关变更要覆盖默认关闭、授权被拒、取消、恢复、关闭后不再接收事件。请勿在日志或测试夹具中录入真实按键内容。
- 登录项请使用打包版和独立测试环境，检查开启、关闭、返回时同步状态，结束后恢复原设置。
- 性能改动请固定皮肤、桌面、分辨率与输入节奏，对比待机、睡眠和连续敲击的帧间隔及资源开销。
