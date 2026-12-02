# 验收记录

这里收的是历次改动**跑过的验证**，不是站点的一部分：`index.html` 不引用本目录任何文件，
删掉整个 `verify/` 网站照常运行。CI 的 `for f in js/*.js scripts/*.js` 只扫一层，
子目录不会被卷进语法门禁。

## 目录

| 目录 | 内容 | 能不能直接跑 |
|---|---|---|
| `node/` | 桩掉 DOM/localStorage 的纯逻辑测试 | 能，`node scripts/verify/node/level-smoke.js` |
| `actions/` | 从 workflow 里抠出脚本体、喂假 Issues 跑生成逻辑 | 能，`node scripts/verify/actions/sync-content.test.cjs` |
| `browser/` | 页面内探针源码（`evaluateScript` 的入参） | 需要浏览器，见下 |
| `fixtures/` | 测试用快照（含假投稿，只为验渲染） | 数据，别当真实内容读 |
| `evidence/` | 当时的截图 | 图片，只证明那一刻的观感 |

## browser/ 怎么用

每个文件是一段函数源码。两种用法：

- 页面控制台：把文件内容整段粘进去，末尾补一次调用（或直接把里面的箭头函数拷出来跑）。
- 自动化：`tab.automation.evaluateScript(<文件源码字符串>)` —— 这就是当初实际跑的方式。

```bash
python3 -m http.server 8811   # 必须 http(s)，file:// 下 fetch 读不到快照
```

## 探针与验收标准的对应

| 文件 | 验的是 |
|---|---|
| `probe-community.js` `probe-empty.js` | 快照渲染、空投稿、404 降级、重试按钮 |
| `tabs-flow.js` | 页签鼠标 + 左右方向键切换、`aria-selected` 跟随 |
| `set-handle.js` `handle-flow.js` `me-highlight.js` | GitHub 用户名规范化、自己那一行高亮 |
| `c1.js` `c2.js` `good.js` `loop.js` `hang2.js` `setcode.js` | 往编辑器灌代码：正常跑 / `while(true)` 卡死 |
| `clickrun.js` `stop.js` `state.js` `readout.js` `vis.js` `srcdoc.js` | 运行按钮、停止按钮、输出行、iframe 状态 |
| `hook.js` `hook2.js` `frameswap.js` | 看门狗心跳（`ngAlive`/`ngPing`/`ngPong`）时序、摘 frame 后自愈 |
| `checkin.js` `clickCheckin.js` `secondCheckin.js` `resetCheckin.js` | 7 日签到：首次、重复点击不重发、重置 |
| `comboHunt.js` `quizCombo.js` `dailyProbe.js` | 连击芯片文案（已无倍率字样）与 `bestCombo` 统计、每日一题同日不重复给 XP、连续数 |
| `sortDuel.js` | 算法神域「手动排序挑战」：两次点击交换、胜利判定与步数 / 最优 / 计时、键盘交换、不发放 XP |
| `cardKeys.js` `cardState.js` `focusCard.js` | 语言卡牌键盘可达（focus / tabindex / role / seen） |
| `themeCheck.js` `probe.js` | 月白主题切换、`data-theme` 被改写的时机与调用栈 |
| `audit.js` `cr.js`…`cr5.js` | WCAG 对比度扫描（渐变底按色标叠加取最差）。扫描前会关掉过渡再取色：站里 `.tab` 等带 `transition: all .25s`，切主题后立刻读 `getComputedStyle` 会拿到插值中间色，实测虚报 3 / 29 条 |
| `level-smoke.js`（node） | XP 曲线可达性、每日封顶防刷、徽章发放 |

## 边界

- `browser/` 是**留档**，没有 runner，不保证随代码演进仍通过；改完请重跑对应探针。
- `fixtures/contents.seed.json` 里的投稿是编造的测试数据，真实快照在 `../../data/contents.json`。
- 截图只反映当时的视口与主题，不是回归基线。
