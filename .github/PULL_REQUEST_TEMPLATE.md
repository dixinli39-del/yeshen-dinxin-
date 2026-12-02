<!--
先读 CONTRIBUTING.md。一个 PR 只做一件事，建议 < 400 行、< 10 个文件。
带 `...` 的占位行请删掉再提交。
-->

## 关联 Issue

Closes #        <!-- 没有对应 Issue 就写「无」，并说明动机 -->

## 变更类型

- [ ] 修 Bug
- [ ] 新玩法 / 新功能
- [ ] 内容投稿（语言图鉴 / 题目 / 文案）
- [ ] 无障碍或配色
- [ ] 文档 / 治理文件
- [ ] 其他（说明见下）

## 改了什么

<!-- 3~5 行说清做了什么、为什么这么做。不要只写「优化体验」 -->

## 影响文件

<!-- 列出被改动的文件；纯新增也注明 -->

- 

## 验证步骤

<!-- 必须能在本机跑通 -->

```bash
python3 -m http.server 8811      # 打开 http://127.0.0.1:8811/index.html
for f in js/*.js; do node --check "$f"; done
node -e 'JSON.parse(require("fs").readFileSync("data/contents.json","utf8"))'
```

1. 打开页面 → 
2. 点击 → 
3. 预期看到 → 

## 自检清单

- [ ] 没有新增依赖、外部请求、CDN 引用
- [ ] CSP 未放宽（`connect-src` 仍是 `'self' data: blob:`）
- [ ] 没有让浏览器直接调用 GitHub API
- [ ] 本地 http 打开无 console 报错
- [ ] 夜神 / 月白两套主题都看过，对比度不低于 AA
- [ ] 新增可交互元素能用键盘 Tab 走到、Enter / 空格触发
- [ ] 没有编造用户数据、成绩、出处或 benchmark
- [ ] 若新增 XP 来源，已在 `js/level.js` 注释里说明量级与日封顶

## 是否引入依赖 / 外部服务

没有。      <!-- 若有，PR 会被直接关闭；请先开 Issue 讨论 -->
