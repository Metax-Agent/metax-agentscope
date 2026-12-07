# MetaX AgentScope Web

AgentScope 新版前端。React 18 + TypeScript + Vite + React Router + Phosphor Icons + React Markdown。

## 运行

```bash
npm install
npm run dev
```

开发地址：`http://127.0.0.1:5180/`

## 已实现页面

- 探索中心：75 个项目、11 个分类、搜索/筛选/收藏、项目循环卡片。
- 项目详情：精选内容、项目说明、本地实践、测评案例、项目讨论区。
- 实践指南：151 份材料筛选与检索。
- 分享频道：博客式信息流，作者、发布时间、阅读时长、浏览量、点赞、收藏、评论数；支持最新/热门、类型、项目、关键词筛选。
- 分享详情：Markdown 正文、作者信息、点赞、收藏、二级评论与回复、评论点赞。
- 每个 Agent 详情新增「讨论」Tab，支持评论、回复、评论点赞和讨论数。
- 新增分享：登录后发布。
- 成员登录 / 我的工作台：积分、模拟额度、演示 Key、流水；我的分享、收藏、评论。
- 管理后台：项目/材料编辑与导入、精选启停、分享隐藏/恢复/置顶/删除、评论删除、积分管理、操作审计。

## 后端接口

- `GET /api/content`
- `POST /api/auth/login`
- `GET /api/user/profile`
- `GET /api/community/posts`
- `GET /api/community/posts/{id}`
- `POST /api/community/posts`
- `POST /api/community/posts/{id}/like`
- `POST /api/community/posts/{id}/favorite`
- `GET /api/community/posts/{id}/comments`
- `GET /api/community/projects/{projectId}/comments`
- `GET /api/community/projects/{projectId}/stats`
- `POST /api/community/comments`
- `DELETE /api/community/comments/{id}`
- `POST /api/community/comments/{id}/like`
- `GET /api/community/me/posts`
- `GET /api/community/me/favorites`
- `GET /api/community/me/comments`
- `GET /api/scope/wallet`
- `POST /api/scope/wallet/{claim|redeem|simulate|revoke|issue}`
- `/api/scope/admin/**`（管理员）
- `/api/scope/admin/community/**`（社区审核）

## 部署

Docker Compose 服务：`agentscope-web`，主站端口 80。

演示账号：

- 管理员：`admin / Admin@123456`
- 成员：`demo / Demo@123456`
