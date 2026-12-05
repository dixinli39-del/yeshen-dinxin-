# 夜神 NOCTURNE·DEV：动态平台后端基础

本目录建立从纯静态站点迁移到动态平台的第一层后端边界。现有 HTML/CSS/JavaScript 页面继续保留；后端能力按阶段接入，不在没有配置服务端时假装云功能已经启用。

## 技术边界

- 身份认证与 PostgreSQL：Supabase Auth + PostgreSQL。
- 用户数据隔离：所有公开业务表启用 Row Level Security（RLS），并显式授予各数据库角色最小权限。
- 内部函数：放在不暴露给 Data API 的 `private` schema；所有 `SECURITY DEFINER` 函数固定 `search_path = ''` 并撤销 `PUBLIC` / 客户端角色执行权限。授权检查 helper 使用 `SECURITY INVOKER`。
- 学习分析与云端进度同步：两项独立授权，默认均为关闭。
- 用户代码：不上传源码正文、不在 Supabase Edge Function 或数据库中执行任意代码。
- 虫母：固定七级职责；任务表和安全事件表仅服务端可访问。数据库触发器强制任务从第 1 级逐级递进到第 7 级，子任务只能由上一等级创建，一级不能有父任务，等级创建后不可修改，因此任务链不能循环或超过七级。
- 密钥：浏览器只允许公开 anon/publishable key；service_role 与 AI API key 只能保存在服务端 Secrets。

## 当前数据库模型

迁移文件 `supabase/migrations/202612050001_platform_foundation.sql` 创建：

- `profiles`：用户公开资料。
- `user_consents`：学习分析、跨设备进度同步授权。
- `learning_events`：白名单学习事件，不含代码内容。
- `editor_sessions`：语言、运行次数、成功次数和时间。
- `progress_snapshots`：经前端白名单过滤的个人进度快照。
- `runtime_jobs`：运行任务元数据，不保存代码正文。
- `insect_levels`：固定七级子虫职责。
- `insect_tasks`：仅服务端访问的任务队列基础表；数据库触发器强制父子任务严格相邻一级，防止循环和超过七级的任务链。
- `security_events`：仅服务端访问的安全事件；高危事件触发最小化 PostgreSQL NOTIFY 消息。
- `weekly_reports`：个人周报，只允许本人读取。

内部函数（资料更新时间、注册资料初始化、授权检查、安全事件通知、七级任务校验、周报生成）位于 `private` schema，不属于公开 Data API。周报生成函数只授予 `service_role` 执行。数据库通过 `pg_cron` 每周一 02:00 UTC 自动生成上一个完整周一至周日的学习报告。

## 部署步骤

1. 在 Supabase 创建项目并设置数据库强密码。
2. 在 Supabase SQL Editor 执行迁移文件，或在配置 Supabase CLI 后使用 `supabase db push`。
3. 在 API / Data API 设置中确保 `public` schema 已暴露，`private` schema 不得加入 Exposed schemas；Data API 访问同时受 GRANT 和 RLS 两层控制。
4. 在 Authentication 配置邮箱验证与站点回调 URL。
5. 先用两个测试账号验证 RLS：账号 A 不得读取账号 B 的资料、授权、事件、进度和周报。
6. 检查数据库安全 Issues / Advisors，确认无公开函数或未受保护表。
7. 未部署并验证数据库前，不启用前端云端功能。

## 安全验收

- anon 角色不能读取用户数据。
- authenticated 用户只能读写自己的记录。
- 未开启 `learning_analytics` 时不能新增学习事件和编辑器会话。
- 未开启 `cloud_progress_sync` 时不能读写云端进度快照。
- authenticated / anon 不能读取或写入虫母任务、安全事件。
- 插入或调整虫母任务时，一级必须是根任务，二至七级必须且只能挂在前一等级；任务等级创建后不可修改。
- 内部 `SECURITY DEFINER` 函数仅位于 `private` schema，固定空 `search_path`，不对客户端角色开放执行权限。
- 每周报告函数仅授予 `service_role` 执行；`pg_cron` 每周一 02:00 UTC 生成上一完整周的报告，未授权学习分析的账号不会生成报告。
- `public` 表先撤销 `PUBLIC` / `anon` 权限，再按角色授予最小权限；服务端角色显式拥有所需权限。
- `private` schema 不得列入 Supabase Data API 的 Exposed schemas。
- 任意用户代码不得传入数据库、日志、周报或虫母任务输入。

## 尚未上线的功能

本迁移只是数据库和权限基础，不代表已创建 Supabase 项目、已部署 Worker、已接入 AI 模型或已启用 28 种语言运行环境。上述能力需在后续阶段逐一开发、测试与部署。
