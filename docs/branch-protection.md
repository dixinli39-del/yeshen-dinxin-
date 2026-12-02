# 分支保护、标签与 Pages 配置（一次性手动步骤）

这些设置不能靠仓库里的文件生效，必须在 GitHub 网页上点。全部免费，只需做一次。

---

## 一、保护 `main`（防止直接推送）

仓库页 → **Settings** → **Branches** → **Add branch protection rule**（或用 Rulesets）

| 项 | 取值 | 为什么 |
| --- | --- | --- |
| Branch name pattern | `main` | 只保护主干 |
| ✅ Require a pull request before merging | 勾选，Required approvals = `1` | 投稿必须经你审核才上线；你是内容责任主体 |
| ✅ Require status checks to pass | 勾选，选 `check`（质量门禁里的 job 名 `check`） | CI 不过不许合并 |
| ✅ Do not allow bypassing the above settings | **不勾选**，并把 `@dixinli39-del` 加进 bypass list | 紧急回滚（侵权投诉）要能直推 |
| ✅ Restrict who can push | 只勾自己 | 避免误推 |
| ✅ Require branches to be up to date before merging | 可选，建议勾选 | 减少合并冲突 |
| ✅ Include administrators | 建议勾选，同时在 Rulesets 里给 Actions 留出口 | 见下一节 |
| ✅ Block force pushes | 勾选 | 历史可追溯，别重写 |

同时打开 **Settings → Actions → General → Workflow permissions** 之外，注意：
`sync-content` 用 workflow 里声明的 `permissions: contents: write` 提交快照。
若保护规则阻止机器人推送，两种解法（选一种）：

1. 在 Ruleset 的 **bypass list** 里加 `Actions`（Repository role → GitHub Actions）；
2. 或把快照提交改成开 PR（`gh pr create`），由你合并 —— 更保守，但多一步。

> 注意：机器人提交信息带 `[skip ci]`，避免 `push` 触发质量门禁形成回环。

---

## 二、创建标签（Issues 模板会引用）

**Issues → Labels → New label**。模板里的 `labels` 与自动同步都靠名字匹配，缺一不会报错，只会静默漏掉条目。

| 标签 | 颜色建议 | 用途 |
| --- | --- | --- |
| `type:idea` | `#7c6cff` | 想法墙 |
| `type:content` | `#38e1ff` | 内容投稿（题库 / 图鉴 / 日志） |
| `type:language` | `#38e1ff` | 语言图鉴投稿 → 结算「语言使者」 |
| `type:bug` | `#ff5c8a` | Bug 反馈 / 修复 → 结算「Bug 猎手」 |
| `type:code` | `#ffd166` | 代码 PR → 结算「开源之神」 |
| `type:changelog` | `#9aa3d0` | 更新日志条目 |
| `status:pending` | `#9aa3d0` | 待审 |
| `status:accepted` | `#3ddc84` | **已采纳，才会进入快照与站内区块** |
| `status:rejected` | `#8b8b8b` | 已拒绝，想法墙显示「未采纳」 |
| `status:hidden` | `#444` | 不显示在想法墙（争议内容） |
| `good first contribution` | `#3ddc84` | 给新手 |

规则：

- **只有 `status:accepted` 才进 `data/contents.json`** —— 审核制落在标签上，不靠自觉。
- 合并的 PR 自动算一条贡献（`kind` 取它的 `type:` 标签，没有标签则记为 `code`）。
- 侵权投诉 → 先 `git revert`，再打 `status:hidden`。

---

## 三、开启 Actions

**Settings → Actions → General**

- Workflow permissions：选 **Read and write permissions**（`sync-content` 已在文件里显式声明 `contents: write`，但组织级限制会覆盖它）。
- 允许所有 workflows 运行；`ci.yml` 只读，无风险。

跑一次手动同步验证：**Actions → 同步共建内容 → Run workflow**。
看 `data/contents.json` 是否被机器人提交，且 `updatedAt` 变成当天。

---

## 四、开启 GitHub Pages（让共建区块有数据）

站内「共建圣殿」用 `fetch("data/contents.json")` 同源读取，因此必须以 http 提供 —— `file://` 双击打开会走降级提示。

仓库页 → **Settings → Pages** → Source 选 **GitHub Actions**（或 Deploy from a branch）：

- 若用「Deploy from a branch」：Branch = `main`，Folder = `/ (root)`，Save。
- 站点地址形如 `https://dixinli39-del.github.io/yeshen-dinxin-/`。

部署后打开页面 → 滚到「共建圣殿」→ 状态行应显示「共建数据更新于 …」。

---

## 五、需要我自己填的东西

| 位置 | 填什么 |
| --- | --- |
| `js/community.js` 的 `GH_BASE` | 仓库地址（现已填 `dixinli39-del/yeshen-dinxin-`） |
| `index.html` 页脚与「共建圣殿」4 个入口链接 | 同上，换仓库时要一起改 |
| `README.md` / `CONTRIBUTING.md` / `LICENSE` | 署名与联系方式 |
| `.github/ISSUE_TEMPLATE/config.yml` | 联系链接 |

搜索一处即可确认：`grep -rn "yeshen-dinxin-" . --exclude-dir=.git`
