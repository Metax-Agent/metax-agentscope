# MetaX AgentScope

企业内部 Agent 实践社区，基于 MetaX AgentScope 原产品重做。前端 React 18 + TypeScript + Vite，后端 Java 17 + Spring Boot 3 + MySQL + Redis，Docker Compose 一键部署。

## 访问

- 主站：http://127.0.0.1/
- 后端 API：http://127.0.0.1:8080/api
- Swagger：http://127.0.0.1:8080/swagger-ui.html

## 演示账号

- 管理员：`admin / Admin@123456`
- 成员：`demo / Demo@123456`

## 已实现

- 探索中心：75 个项目、11 个分类、搜索/筛选/收藏、项目循环卡片。
- 项目详情：精选、项目说明、本地实践、测评案例、分享与讨论。
- 实践指南：151 份材料筛选与检索。
- 分享频道：博客式信息流，作者、发布时间、阅读时长、浏览量、点赞、收藏、评论数；支持最新/热门、类型、项目、关键词筛选。
- 分享详情：Markdown 正文、作者信息、点赞、收藏、二级评论与回复、评论点赞。
- 每个 Agent 详情新增独立「讨论」Tab，支持评论、回复、评论点赞，并显示讨论数。
- 我的工作台：账号、积分/模拟额度、演示 Key、额度流水；我的分享、我的收藏、我的评论。
- 管理后台：项目编辑、验证材料编辑、精选启停、分享隐藏/恢复/置顶/删除、评论管理、积分管理、操作审计。
- 内容项目/材料使用快照；分享、评论、点赞、收藏、项目讨论计数使用 MySQL 关系表。
- 新前端 Docker/Nginx 部署，主站端口 80。

## 目录

- `agentscope-web/`：新版 AgentScope 前端。
- `backend/`：Spring Boot 后端。
- `scripts/`：启动、停止、创建桌面快捷方式。
- `docker-compose.yml`：MySQL、Redis、后端、AgentScope 前端编排。

## 启动

```powershell
docker compose up -d --build
```

或双击桌面：

- `MetaX AgentScope 一键启动`
- `MetaX AgentScope 一键停止`

## 停止

```powershell
docker compose down
```

## 已知边界

- 项目与材料仍以 JSON 快照存于 MySQL（`scope_content_snapshot`）；分享、评论、互动已拆为 `community_*` 关系表。
- 社区搜索当前使用 MySQL LIKE，适合当前数据量；后续可替换为 Elasticsearch。
- 通知、关注、标签、举报队列未进入首版，可在后续迭代加入。
- 生产上线前需补充 HTTPS、WAF、备份与监控。
