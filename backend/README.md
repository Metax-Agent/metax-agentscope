# MetaX AgentScope Backend

Java 17 + Spring Boot 3.5 + MyBatis-Plus + MySQL 8 + Redis + JWT + Spring Security。

## 功能

- JWT 登录、登出、BCrypt 密码、USER/ADMIN 角色。
- 公开内容快照：75 个项目、151 份材料、精选。
- 社区：博客式分享、点赞、收藏、浏览量、二级评论/回复、评论点赞、Agent 项目讨论区。
- 成员：积分、模拟额度、演示 Key、额度流水、我的分享/收藏/评论。
- 管理后台：项目/材料编辑与导入、精选启停、分享隐藏/恢复/置顶/删除、评论管理、积分调整、操作审计。
- Flyway 数据库迁移、统一响应、参数校验、限流、Swagger。

## 关键接口

- `GET /api/content`
- `POST /api/auth/login`
- `GET /api/user/profile`
- `GET /api/scope/wallet`
- `POST /api/scope/wallet/{claim|redeem|simulate|revoke|issue}`
- `GET /api/community/posts`、`GET /api/community/posts/{id}`
- `POST /api/community/posts`、`POST /api/community/posts/{id}/like|favorite`
- `GET /api/community/posts/{id}/comments`、`GET /api/community/projects/{projectId}/comments`
- `POST /api/community/comments`、`DELETE /api/community/comments/{id}`
- `GET /api/community/projects/{projectId}/stats`
- `GET /api/community/me/posts|favorites|comments`
- `/api/scope/admin/**`（管理员，含社区审核）

## 目录

- `src/main/java/com/agenthub/store/controller`：认证、内容、钱包、管理接口。
- `src/main/java/com/agenthub/store/service`：内容快照、钱包、用户、认证。
- `src/main/resources/db/migration`：Flyway 迁移。
- `src/main/resources/seed/agentscope-content.json`：内容初始快照。

## 构建

```powershell
mvn -s maven-settings.xml -DskipTests package
```

Docker 部署由仓库根目录的 `docker-compose.yml` 统一编排。
