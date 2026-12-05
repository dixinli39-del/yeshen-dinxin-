# 夜神 NOCTURNE·DEV

> 代码不眠，升阶成神 —— 献给深夜程序员的高级编程圣殿。

当前线上前端仍以静态方式托管，原有学习进度默认保存在浏览器本机。Supabase 项目 `nocturne-platform` 已创建并处于健康状态，数据库基础迁移已应用；但 `js/cloud-config.js` 仍为空，Auth 站点回调配置、双账号隔离验证及前端接入尚未完成，因此云端账号、跨设备同步和虫母后台仍保持关闭。
本仓库继续承担公开内容协作：想法与内容投稿走 Issue，代码走 Pull Request，共建数据由 GitHub Actions 生成静态快照。

## 站点里有什么

| 模块 | 说明 |
| --- | --- |
| 主力工作站 | 对外仅显示 Python / JavaScript / C++ 三种；其余 25 种语言配置保留在内部目录，不渲染到当前网站 |
| 算法神域 | 5 种排序可视化推演，含比较 / 交换计数，归并排序 Lv.3 解锁；附「手动排序挑战」小游戏（键盘可玩，不计 XP） |
| 试炼场 | 每日一题（按日期种子，全站同题）+ 三关闯阵（每关 5 题），每关末题为 20 秒星兽 Boss；答对固定 1 XP，连击只计入成就与统计，Boss 碎片保存在本机 |
| 代码工作站 | Python / JavaScript / C++ 独立工作区；分别本机保存、手动保存、导出；JavaScript 使用 sandbox iframe + console 桥接 + 死循环看门狗真实运行；Python / C++ 目前仅编辑保存导出，安全执行服务待接入 |
| 等阶之路 | 10 阶 XP 曲线，按「3 年长跑」节奏标定 |
| 成就殿堂 | 22 枚徽章：普通 / 稀有 / 史诗 / 传说四档，含 3 枚隐藏成就与「试炼三元」羁绊称号；3 枚贡献徽章只认 GitHub 上真实合并过的投稿 |
| 共建圣殿 | 更新日志、想法墙、共建者名录，数据源为 `data/contents.json` 静态快照 |
| 符阵秘境 | 原生 Canvas 2D 六种玩法；手机触控与桌面键鼠、暂停、减少动效、独立场景和本机存档；进度经 `nocturne_shared` 与主站同源互通，游戏侧零网络 |
| 游戏大厅 | 新增 V3 独立游戏目录，六款游戏具有专属封面、玩法标签、难度、预计时长和操作说明；当前首个可玩项目为能量贪吃蛇，其余五款明确标记为规划中 |

### 当前编码器优先级与游戏开发基线

- **Python / JavaScript / C++** 是当前唯一公开的主力工作站；其他 25 种语言仍保留内部配置，但不会出现在当前网站入口。
- 三种工作区分别使用独立的本机存储键：`yeshen-python`、`yeshen-js`、`yeshen-cpp`；支持自动保存、手动保存与按语言扩展名导出。
- **JavaScript** 是当前浏览器游戏的实际运行语言。符阵秘境现有六种玩法继续使用 `game/js/` 的 Canvas 2D 引擎与独立场景模块；后续网页游戏玩法、UI 逻辑和交互脚本以 JavaScript 工作站为基线开发。
- **Python / C++** 当前作为独立代码编辑工作区；Python 自动化工具与 C++ 性能/原生组件只有在对应安全运行环境接入后才会用于线上执行。
- 不为追求“三种语言都能点运行”而伪造输出。Python 与 C++ 的在线运行必须先接入隔离执行服务，并落实 CPU、内存、时长、输出、网络与并发限制。
| 主题 | 「夜神」暗色与「月白」浅色可切换并记忆，配色按 WCAG AA 对比度取值 |

## 本地运行

只需要一个静态服务器（`fetch` 读快照不能用 `file://` 直接双击打开）：

```bash
python3 -m http.server 8811
# 打开 http://127.0.0.1:8811/index.html
```

改动后自检：

```bash
for f in js/*.js scripts/*.js; do node --check "$f"; done
node scripts/smoke.js          # 锚点 · 沙箱 · CSP · 引用 · 数据 · GitHub 零 API · 秘境桥接
node scripts/verify/node/level-smoke.js            # XP 曲线 · 签到 · 连击 · 徽章
node scripts/verify/node/quiz-trial.test.cjs        # 三关试炼 · Boss 超时/后台暂停 · 碎片掉落
node scripts/verify/actions/sync-content.test.cjs  # 用假 Issues 跑一遍快照生成
node scripts/verify/backend-foundation.test.cjs    # 后端迁移安全结构检查
node scripts/verify/cloud-client.test.cjs           # 云端默认关闭、登录与元数据事件测试

cd game                                            # 符阵秘境的 6 套测试
for t in smoke logic-test fix-test systems-test bridge-test brood-test gameplay-regression-test; do node "scripts/$t.js"; done

node games/energy-snake/test/engine.test.cjs             # 能量贪吃蛇规则回归

node scripts/verify/node/live-check.js             # 发布后跑：两个宿主的 CSP / 快照 / 有无泄漏
```

## 发布产物

托管平台要的是一个「只含公开文件」的输出目录（仓库根不能直接当 web 目录），测试、文档、投稿原稿都不进快照：

```bash
rm -rf dist && mkdir -p dist
rsync -a index.html LICENSE css js data yeshen-patch.css yeshen-patch.js dist/
mkdir -p dist/game
rsync -a game/index.html dist/game/
rsync -a game/css game/js dist/game/
node scripts/verify/node/dist-check.js   # 引用完整 · CSP 未被削弱 · 零 GitHub API · 无仓库专属内容
```

根目录那两个 `yeshen-patch.*` 是给 `<head>` / `</body>` 直接引用的散件，不在 `css/` `js/` 里，所以 rsync 要单独点名，漏了线上就是 404。护栏文件 `css/patch-guard.css`、`js/patch-guard.js` 随目录一起走。

`dist/` 已在 `.gitignore` 里：它是构建输出，不是源码。

### 两个托管入口

同一份 `dist/` 推给两个静态宿主，两边都不需要服务端：

| 宿主 | 地址 | 可见性 |
| --- | --- | --- |
| Qoder Sites | <https://yeshen-nocturne-wz9mek9jmf2.qoder.website> | 站点工具 prepare → publish，新建站点默认需登录访问 |
| Cloudflare Pages | <https://yeshan.pages.dev> | 公开静态托管 |

Pages 侧完整流程（wrangler 按需拉取，不装进仓库、不进 `package.json`）：

```bash
npx --yes wrangler pages project list                       # 先看账号里有没有同名项目
npx --yes wrangler pages deploy dist --project-name yeshan --branch main --commit-dirty=true
node scripts/verify/node/live-check.js                      # 两个宿主的 CSP / 快照 / 泄漏自检
```

> **Pages 的项目域名不一定是 `yeshen.pages.dev`。** `pages.dev` 项目名全局唯一，`yeshan` 是当前 Cloudflare Pages 项目名，正式域名为 `yeshan.pages.dev`。部署后如项目域名有变化，
> 以 `wrangler pages project list` 的 `Project Domains` 列为准。

> 本机网络走 IPv6 连 `api.cloudflare.com` 会被重置（Node 侧表现为 `fetch failed / ECONNRESET`，curl 时通时不通）。
> 给 wrangler 加一层 IPv4 优先即可绕过，与站点代码无关：`export NODE_OPTIONS=--dns-result-order=ipv4first`。

两个地址是**两个不同来源**，localStorage 不互通：在一边练出的等级与修为不会出现在另一边。
想让进度跟着人走只能固定用一个地址；不要为此加任何同步服务或跨站请求（红线不变）。
自定义域名与项目改名在 Cloudflare 控制台做，不要往仓库里塞部署配置文件。

**一个已知行为**：两个宿主上访问不存在的路径都会以 200 返回首页（软 404，站点没有 `404.html`，Pages 未匹配时回落 `index.html`）。
内容不泄漏，但浏览器地址栏看不出打错了。要改就是加一个 `404.html` 进 `dist/` 一并发布，属独立改动，走 PR 评审。

## 目录结构

```
index.html                  单页站点
css/style.css               全站样式（含夜神 / 月白两套主题 token）
js/langs.js                 28 种语言内部配置（公开页面只展示 Python / JavaScript / C++）
js/quiz.js                  题库与试炼逻辑
js/level.js                 XP · 等阶 · 成就 · 签到（localStorage）
js/main.js                  星空 · 编辑器 · 算法 · 交互
js/community.js             共建圣殿：读取静态快照并渲染
js/nocturne-bridge-adapter.js 主站侧桥接：把进度并进 nocturne_shared 契约
js/rune.js                  「符阵秘境」入口卡与战绩同步条（#runeSync）
game/                       符阵秘境（原生 Canvas 2D，独立页面，零网络）
games/index.html             游戏大厅（六款独立游戏目录与真实开放状态）
games/energy-snake/           能量贪吃蛇（独立规则引擎、键盘/触屏、难度、分数和本机最高纪录）
game/js/bridge.js           游戏侧桥接：探测主站存档、写回共享契约
game/docs/数据打通部署说明.md 两边进度如何互通（已按本站真实结构改写）
data/changelog.json         更新日志的手工源（随 PR 审核）
data/contents.json          共建快照（Actions 生成，前端只读它）
scripts/smoke.js            冒烟检查：锚点 · 沙箱 · CSP · 引用 · 零 API · 秘境桥接
scripts/verify/             历次验收记录（node 测试 · Actions 测试 · 页面探针 · 截图）
.github/                    Issue / PR 模板与 Actions 工作流
docs/branch-protection.md   分支保护、标签、Pages 的一次性配置说明
CONTRIBUTING.md             投稿规则与授权声明
LICENSE                     MIT
```

## 共建数据流

```
玩家开 Issue（idea / content / bug）
        ↓  维护者审核、打标签 status:accepted
GitHub Actions · sync-content.yml
        ↓  只读 Issues API，生成静态 JSON
data/contents.json（提交回仓库）
        ↓  随站点一起部署
浏览器 fetch 同源快照 → 更新日志 / 想法墙 / 共建者名录
```

关键约束：**浏览器绝不直接调用 GitHub API**。密钥不进前端，不受未认证速率限制，也没有跨域问题。

哪些数据放 GitHub、哪些留本机：

| 数据 | 位置 | 原因 |
| --- | --- | --- |
| 题库、语言资料、更新日志、想法、贡献者名单 | GitHub Issues / `data/contents.json` | 低频、公开、需要协作与审核 |
| XP、等级、徽章、签到记录、图鉴收录、GitHub 用户名 | 浏览器 localStorage | 高频、私有，属于本机用户 |
| 符阵秘境战绩（修为、各玩法最高分、游戏成就） | 浏览器 localStorage（`nocturne_rune_v1` + 共享契约 `nocturne_shared`） | 同上；游戏侧 CSP 为 `connect-src 'none'`，连同源请求都不发 |

主站与游戏在同源下共享进度，合并策略是「只增不减」：等级与 XP 取大、徽章取并集；`fromGame` 是游戏独占区，由游戏权威写入。详见 [game/docs/数据打通部署说明.md](game/docs/数据打通部署说明.md)。

## 边界（不做的事）

- 当前仅 JavaScript 在受限 iframe 中运行；Python / C++ 尚未接入 Judge0 / 容器执行服务，不提供虚假的运行结果
- 账号与云端进度同步正在分阶段建设；当前线上版本尚未启用账号、支付或云端数据
- 符阵秘境六种玩法、主菜单、秘境选择和核心操作已适配手机画布与触控；主站其他区域仍按各自页面逐步验证，不笼统宣称全站移动端全部完成
- 不引入框架、构建工具、第三方 CDN 或运行时依赖
- 不设站内评论区与作品展厅；讨论留在 GitHub Issues
- 当前符阵秘境内的旧版「虫母」匿名停留统计默认关闭，只写本机 localStorage；新虫母后台以 `backend/` 中的固定七级职责与服务端权限模型为基础，尚未部署；游戏页现阶段仍不发起网络请求

## Supabase 云端接入

Supabase 项目 `nocturne-platform` 已部署，数据库基础迁移已应用，当前公开表均启用了 RLS。云端客户端仍默认关闭，尚未开放真实用户登录或数据同步。

1. 已完成：Supabase 项目创建（东京区域）及数据库基础迁移。
2. 已完成：核心数据表、RLS 策略、私有函数与每周周报任务的基础部署。
3. 待完成：在 Supabase Authentication 的 URL Configuration 中，将 Site URL 设为 `https://yeshan.pages.dev`，并将该站点所需回调地址加入 Redirect URLs。
4. 待完成：验证邮箱确认 / 登录流程，并使用两个独立测试账号验证账号 A 无法读取账号 B 的资料、授权、学习事件、存档或周报。
5. 上述检查通过后，才在 `js/cloud-config.js` 中填写 Supabase Project URL 与公开 publishable key。该文件随网站发布，**只能放公开 publishable key，绝不能放 secret / service_role key**。
6. 学习分析和跨设备同步仍分别由用户主动授权；任何一项都不得默认开启。

禁止将 `service_role`、数据库密码、AI API key 或任何服务器秘密放入 `js/`、HTML、CSS、GitHub Pages 或公开构建产物。用户代码只在浏览器隔离环境运行，不进入学习分析数据。

云端未配置时，主站会显示「尚未连接」，原有本地档案和符阵秘境保持原样。云端令牌仅保存在当前浏览器标签页的 `sessionStorage` 中；这降低了长期持久化风险，但不等于抵御同源恶意脚本，因此必须保持脚本来源受控，不加载未经审查的第三方脚本。

## 许可

MIT（见 `LICENSE`）。代码与文档可自由复用、修改、再分发，无需事先许可；本站世界观文案请注明出处。

## 行为准则

提问、审稿、合并前请先读 [CONTRIBUTING.md](CONTRIBUTING.md)。简单说：对事不对人，拒绝任何侵权、涉黄涉政与人身攻击内容；收到侵权投诉立即回滚并留存沟通记录。

## 致谢

功能与文案的改进想法欢迎通过 Issue 提出。被采纳的投稿会在更新日志里署名（`@用户名`），并计入「开源之神 / 语言使者 / Bug 猎手」徽章。
