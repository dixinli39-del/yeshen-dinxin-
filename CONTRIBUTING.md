# 参与共建 · CONTRIBUTING

夜神 NOCTURNE·DEV 是一个纯静态、零服务端的个人项目。本仓库同时充当网站的后台：**想法走 Issue，代码走 Pull Request，质量走 Actions，归属走 LICENSE 与授权声明。**

请先读这段红线，再动手，避免白做工。

---

## 一、硬约束（不符合的 PR 不会被合并）

| 约束 | 含义 |
| --- | --- |
| 零服务端 | 不新增任何后端、数据库、云函数、按量 API |
| 零依赖 | 不引入框架、构建工具、包管理器、第三方 CDN；只有 `index.html` + `css/` + `js/` + `game/` |
| 浏览器不直连 GitHub API | 前端只读同源静态文件 `data/contents.json`；任何需要 token 的东西都留在 Actions 里 |
| CSP 不放宽 | 不新增外部 `script-src` / `connect-src` / `img-src` 源；`game/` 额外要求 `connect-src 'none'`（游戏页不发任何请求）；需要放宽请先开 Issue 讨论 |
| 只做电脑端 | 不写移动端适配与响应式补丁（`@media (max-width: 900px)` 仅维持导航可用） |
| 不收集数据 | 不写埋点、统计、Cookie、指纹、表单上传；`game/js/brood.js` 的匿名停留统计默认关闭，不得改成默认开启 |
| 3 年免费 | 不引入任何会产生持续费用的服务 |
| 保持世界观 | 暗色星辰视觉、修仙叙事、中文文案语气一致；改动前先沿用现有 CSS 变量 |
| 不编造数据 | 不虚构用户、成绩、引用出处、benchmark 数字；未验证的内容要标注为未验证 |

---

## 二、欢迎投稿

- 语言图鉴数据（`js/langs.js` 的结构：简介 / 适用场景 / Hello World 片段）
- 题库题目（题干 / 选项 / 解析 `explain`，含正确答案的理由）
- 算法可视化的改进、新的排序或查找演示
- 符阵秘境的玩法与题目数据（`game/js/data.js` 里的秘境 / 符文 / Bug 样本 / 炼丹配方），以及 Canvas 层的修复
- 无障碍修复、配色对比度优化（能给出对比度计算更好）
- 小 Bug 修复、错别字与文案润色
- 更新日志条目：新增功能与修复请改 `data/changelog.json`（随 PR 一起审核）；由投稿产生的日志走 Issue，标签 `type:changelog`

## 三、明确拒绝

- 服务端调用、自建 Judge、任何按量计费的外部 API
- 引入 npm 依赖、CDN、打包器、TypeScript / JSX 等需要构建的写法
- 账号、登录、支付、订阅、广告、数据采集、外链跳转农场
- 侵权素材：动漫角色图、影视音乐、品牌 Logo、未授权字体与图片
- 大改架构的 PR（请先开 Issue 讨论，不要直接扔一个 2000 行的 PR）
- 涉黄涉政、仇恨、歧视与人身攻击内容
- 不要直接改 `data/contents.json`：它由 Actions 覆盖生成。日志改 `data/changelog.json`，其余内容走 Issue

---

## 四、两种参与方式

### A. 只提想法（零成本，30 秒）

点站页「💡 提一个想法」，或用链接直接开：

- 想法：<https://github.com/dixinli39-del/yeshen-dinxin-/issues/new?template=idea.yml>
- 内容投稿：<https://github.com/dixinli39-del/yeshen-dinxin-/issues/new?template=content.yml>
- Bug 反馈：<https://github.com/dixinli39-del/yeshen-dinxin-/issues/new?template=bug.yml>

写清「动机 → 方案 → 验收标准 → 影响范围」四件事即可，不用写代码。

### B. 提交代码（fork → 分支 → PR）

```bash
git clone https://github.com/dixinli39-del/yeshen-dinxin-.git
cd yeshen-dinxin-
git checkout -b feat/lang-ruby-try       # 一个分支只做一件事
# ... 改动 ...
python3 -m http.server 8811              # 本地打开页面验证
for f in js/*.js; do node --check "$f"; done
git commit -m "语言圣殿：Ruby 卡牌补 Hello World 片段"
git push -u origin feat/lang-ruby-try
```

然后开 Pull Request，按模板填：关联 Issue、变更类型、验证步骤、是否引入依赖。

---

## 五、代码要求

1. 一个 PR 只做一件事，建议 `< 400` 行、`< 10` 个文件。
2. 附**可复现的验证步骤**：本地怎么打开、点什么、应该看到什么。
3. 语法与现状一致：普通脚本（无 `import` / `export`）、无构建步骤、浏览器直接可跑。
4. 新代码优先复用现有 CSS 变量（`--bg-card`、`--text-dim`、`--purple` 等）与已有函数，不重复造轮子。
5. 用户可见文本用中文，与站内语气一致；不要写「即将上线」这类无法兑现的承诺。
6. 注释只解释**为什么**（隐藏约束、踩过的坑），不复述代码在做什么。
7. 必须通过 CI（`node --check` + JSON 解析 + HTML 结构检查）。
8. 涉及交互的改动要顺带检查键盘可达性与 `prefers-reduced-motion`。

---

## 六、授权声明（重要）

- 提交 Issue 或 Pull Request，即表示你**授权本项目维护者**使用、复制、修改、重新许可并公开该贡献，无需额外报酬或署名要求。
- 你需保证对该贡献拥有可授予上述权利的合法权利，不含第三方机密与侵权内容。
- 该授权为**非独占、免版税、可转授权**，覆盖代码、文案与数据。
- 被采纳的贡献会在更新日志中以 `@GitHub用户名` 署名；如果你不希望署名，请在 PR 描述里写明。
- 贡献者不因此成为项目责任人：合并与否、合并后的质量与合规责任由维护者承担。

---

## 七、审核与合并

1. 维护者阅读 Issue / PR，必要时要求补充验证步骤。
2. CI 必须通过；分支保护要求 PR 才能进 `main`（配置见 `docs/branch-protection.md`）。
3. 合并后打标签 `status:accepted`，Actions 会在下一次运行时把条目写进 `data/contents.json`。
4. 站点部署后自动出现该条目；贡献者在本机「共建者名录」填入自己的 GitHub 用户名即可结算对应徽章。
5. 被拒绝的投稿会说明理由并打 `status:rejected`，不删除讨论记录。

### 侵权投诉处理 SOP

1. 收到投诉 → **立即回滚**相关提交（`git revert`），先下架再讨论。
2. 在对应 Issue 留存完整沟通记录：投诉内容、来源线索、处理时间与结论。
3. 确认侵权 → 永久不再合并该素材，更新日志注明回滚原因。
4. 属于误报 → 恢复并说明依据。

---

## 八、贡献激励（没有钱，但有声望）

| 激励 | 形态 |
| --- | --- |
| 共建者名录 | 网站「共建圣殿」区块列出 GitHub 用户名与贡献项 |
| 成就徽章 | 开源之神 🛠️（代码 PR 合并）、语言使者 📜（语言图鉴收录）、Bug 猎手 🐛（Bug 修复合并） |
| 更新日志署名 | 条目末尾 `感谢 @用户名 提出 / 实现` |
| 优先体验 | 合并前先给你本地分支验证，功能上线即是你已会的功夫 |

徽章由名录数据结算，本机改不出来：只有审核合并进快照的条目才算数。

---

## 九、验收标准（PR 自检清单）

- [ ] 没有新增依赖、外部请求、CDN 引用
- [ ] CSP 未放宽：主站 `connect-src` 仍是 `'self' data: blob:`，`game/index.html` 仍是 `connect-src 'none'`
- [ ] `node --check js/*.js` 全部通过
- [ ] 动到 `game/` 时：`cd game && for t in smoke logic-test fix-test systems-test bridge-test brood-test; do node scripts/$t.js; done` 全绿
- [ ] 动到进度共享时：`nocturne_shared` 的字段语义没变（跨来源取大、`fromGame` 由游戏权威写入），见 `game/docs/数据打通部署说明.md`
- [ ] `data/contents.json` 仍能 `JSON.parse`
- [ ] 本地 http 打开无 console 报错
- [ ] 暗色 / 浅色两套主题下都看过，文字对比度不低于 AA
- [ ] 键盘 Tab 能走到新加的可交互元素，Enter / 空格可触发
- [ ] 未破坏 XP 曲线节奏（新 XP 来源要在 `js/level.js` 的注释里说明量级）
- [ ] 附验证步骤与截图（界面改动）
