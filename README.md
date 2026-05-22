# 智能数据填报大脑

一个基于 `FastAPI + React` 的动态表单系统，支持自定义字段、在线填报、数据统计和 CSV 导出。  
本版本新增了登录认证与角色权限（管理员 / 普通用户）。

## 技术栈
- Frontend: React + Vite + Tailwind CSS + Ant Design
- Backend: FastAPI + SQLAlchemy + Pydantic
- Database: PostgreSQL
- Auth: JWT（Bearer Token）

## 本次新增功能
1. 登录功能  
- 新增 `POST /api/auth/login` 登录接口。
- 新增 `GET /api/auth/me` 当前用户接口。
- 前端新增登录页，未登录用户无法访问业务页面。

2. 角色权限（管理员 / 普通用户）  
- 管理员可创建和删除表单（即“创建/管理字段”能力）。  
- 普通用户仅可使用表单（填写、查看数据统计），不可创建/删除表单。
- 后端接口已强制鉴权，前端也按角色隐藏了无权限入口。

3. 自动初始化默认账号  
- 启动后端时会自动检查并补齐默认用户（见下方“默认账号”）。

## 权限矩阵
| 功能 | 管理员(admin) | 普通用户(user) |
| --- | --- | --- |
| 登录系统 | ✅ | ✅ |
| 查看表单列表 | ✅ | ✅ |
| 填写表单 | ✅ | ✅ |
| 查看数据统计/导出 | ✅ | ✅ |
| 创建表单/字段 | ✅ | ❌ |
| 删除表单 | ✅ | ❌ |

## 默认账号
- 管理员：`admin / admin123`
- 普通用户：`user / user123`

建议在生产环境中立即修改默认密码，并配置强随机 `JWT_SECRET_KEY`。

## 启动方式
1. 确保 Docker Desktop 已启动。
2. 在项目根目录执行：
```bash
docker compose up --build -d
```
3. 等待容器启动完成（首次启动会自动初始化演示数据和默认账号）。

## 服务地址
- Frontend: http://localhost:3000
- Backend Swagger: http://localhost:8000/docs
- Database: `localhost:5432`（user: `postgres` / pass: `postgres` / db: `formdb`）

## 环境变量
可参考根目录 `.env.example`：
- `DATABASE_URL`: 数据库连接串
- `JWT_SECRET_KEY`: JWT 签名密钥（生产环境必须替换）
- `ACCESS_TOKEN_EXPIRE_MINUTES`: Token 过期时间（分钟）

`docker-compose.yml` 中也已提供默认值，便于本地快速启动。

## 核心接口
### 认证
- `POST /api/auth/login`
  - 请求体：`{ "username": "...", "password": "..." }`
  - 返回：`access_token` + 用户信息
- `GET /api/auth/me`
  - Header: `Authorization: Bearer <token>`

### 表单
- `GET /api/forms`（需登录）
- `GET /api/forms/{id}`（需登录）
- `POST /api/forms`（仅管理员）
- `DELETE /api/forms/{id}`（仅管理员）
- `POST /api/forms/{id}/submissions`（需登录）
- `GET /api/forms/{id}/submissions`（需登录）
- `GET /api/forms/{id}/analytics`（需登录）

## 验证建议
1. 用 `admin` 账号登录，确认可进入“创建新表单”、可删除表单。
2. 用 `user` 账号登录，确认看不到创建/删除入口，且直接访问 `/builder` 会被拦回首页。
3. 任意登录账号填写表单并查看统计，确认功能正常。
