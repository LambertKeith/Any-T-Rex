# Theme Customization

Any-T-Rex 的主题系统允许玩家在不改变玩法规则的前提下替换本地素材。核心原则是：上传内容只影响表现层，碰撞盒、速度、跳跃、计分、障碍生成和失败判定仍由游戏引擎控制。

## 已支持能力

### 图片槽位

| 分类 | 槽位 | 用途 |
| --- | --- | --- |
| Runner | `runner.stand` | 角色站立和奔跑状态 |
| Runner | `runner.jump` | 角色跳跃状态 |
| Runner | `runner.duck` | 角色下蹲状态 |
| Obstacle | `obstacle.small` | 小型地面障碍 |
| Obstacle | `obstacle.large` | 大型地面障碍 |
| Obstacle | `obstacle.bird` | 飞行障碍 |
| Scene | `scene.background` | 整个画布背景 |
| Scene | `scene.ground` | 地面滚动纹理 |
| Scene | `scene.cloud` | 云朵 |
| Scene | `scene.moon` | 夜晚月亮 |
| Scene | `scene.star` | 夜晚星星 |
| Decor | `decor.collectible` | 视觉装饰素材，不参与碰撞 |

每个图片槽位都支持上传 `PNG`、`JPG`、`WebP`，单个文件最大 4 MB。上传后可通过 Theme 面板里的 Adjust slot 控件调整：

- Scale：缩放，范围 0.2 到 3。
- Offset X / Offset Y：渲染偏移，范围 -240 到 240。
- Opacity：透明度，范围 0 到 1。
- Fit：适配模式，支持 `contain`、`cover`、`stretch`。

### 动作特效槽位

| 槽位 | 触发时机 |
| --- | --- |
| `effect.jump` | 从地面起跳 |
| `effect.land` | 从空中落地 |
| `effect.duck` | 地面开始下蹲 |
| `effect.fastDrop` | 空中按方向下键快速下落 |
| `effect.scoreMilestone` | 分数跨过 100 的倍数 |
| `effect.crash` | 碰撞失败 |

每个动作特效可以上传 1 到 8 张图片。上传 1 张时按单帧特效渲染；上传 2 到 8 张时按序列帧播放。未上传时使用内置 fallback 脉冲效果。

### 音效槽位

| 槽位 | 触发时机 |
| --- | --- |
| `audio.jump` | 起跳 |
| `audio.land` | 落地 |
| `audio.scoreMilestone` | 分数里程碑 |
| `audio.fastDrop` | 快速下落 |
| `audio.crash` | 碰撞 |

音效支持 `MP3`、`WAV`、`OGG`，单个文件最大 2 MB。浏览器需要用户先点击或按键后才允许播放音频；在未解锁或播放失败时，游戏会静默跳过音频。

## 存储与隐私

- 主题元数据和上传素材都存储在当前浏览器的 IndexedDB 数据库 `any-t-rex-theme` 中。
- 最高分存储在 localStorage。
- 应用没有后端接口，不会把玩家上传的图片或音频发送到服务器。
- 点击 Reset 会恢复默认主题配置，并让游戏重新使用内置备用图形；历史 blob 可能仍留在浏览器 IndexedDB 中，后续可增加清理工具。

## 回退策略

主题加载遵循安全回退：

1. 主题元数据缺失或版本不匹配时，恢复默认主题。
2. 文件类型不在白名单内时拒绝应用。
3. 图片超过 4 MB、音频超过 2 MB 时拒绝应用。
4. 图片解码失败时保留当前游戏并显示状态提示。
5. 保存的 blob 缺失或无法解码时，对应槽位回退到内置 Canvas 图形。
6. 音频无法播放时不影响游戏循环。

## 技术实现

- `src/theme/types.ts` 定义主题 schema、槽位和变换类型。
- `src/theme/defaultTheme.ts` 提供所有槽位的默认配置。
- `src/theme/schema.ts` 负责规范化主题数据，限制数值范围并处理非法模式。
- `src/theme/assets.ts` 负责文件类型、大小校验和图片解码。
- `src/theme/storage.ts` 使用 IndexedDB 保存主题元数据和 blob。
- `src/theme/effects.ts` 根据游戏事件创建短生命周期特效实例。
- `src/theme/audio.ts` 管理音频解锁、槽位加载和播放。
- `src/game/events.ts` 从前后两帧 `GameState` 推导动作事件，保持引擎本体不依赖 DOM 和上传素材。
- `src/game/renderer.ts` 优先渲染玩家素材，缺失时使用原有 Canvas fallback。

## 验证建议

提交前至少运行：

```bash
pnpm test -- --run
pnpm build
```

浏览器烟测建议覆盖：

- 页面能打开并显示 Theme 面板。
- Start 后游戏能开始、计分、碰撞并重开。
- 上传角色或障碍图片后画布能显示替换素材。
- 调整 Scale、Offset、Opacity、Fit 后画布实时更新。
- 上传多张 jump effect 图片后，跳跃时播放序列帧。
- 刷新页面后主题配置仍能恢复。
