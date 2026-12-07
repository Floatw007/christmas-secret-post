# 🎄 圣诞秘密邮局 — 圣诞匿名送礼网站

> 最后更新：2026-12-07 ｜ 聚会日期：2026-12-25（朋友聚会，5~15 人）｜ 目标开放拆信：2026-12-15 ~ 12-18
> 当前阶段：**Milestone 4 已完成**（支持无域名 IP + 端口自部署，详见 [docs/DEPLOY.md](./docs/DEPLOY.md)）

---

## 一、项目概述

为 2026 年圣诞朋友聚会打造的**移动端专属「明快雪夜灯火村 · 立体圣诞大信封」匿名送礼网站**：
- 参与者通过微信点开手机页面，用组织者分发的专属账号登录，在手账本里完成 10 题圣诞许愿信；
- 服务端实时调用 AI 生成温暖可爱且抹除个人口癖、统一使用「TA」中性称呼的收礼人手账画像；
- 组织者在「邮局长工作台」把关确认无身份泄露后，一键派发密信；
- 送礼人点击发光金色树形火漆印 3D 拆封，查看收礼人的**圣诞代号**与 **AI 画像**，最多可寄出 2 张**匿名小纸条**追问细节；
- 全程双向匿名（活动结束也不揭晓），线下将贴有对方圣诞代号的礼物交给组织者统一分发。

```mermaid
flowchart LR
  A["邮局长建号与配对"] --> B["参与者填写 10 题许愿卡"]
  B --> C["服务端 AI 生成中性匿名画像"]
  C --> D["邮局长审核与一键派发"]
  D --> E["送礼人 3D 拆封与匿名小纸条"]
  E --> F["线下按圣诞代号分发礼物"]
```

---

## 二、已拍板的核心决策（终稿）

详细规范见 [docs/SPEC.md](./docs/SPEC.md)：

1. **视觉风格与载体**：**仅做手机竖屏页面**，采用参考 Google Santa Tracker 的**明快雪夜灯火村 · 立体圣诞大信封 + 手账明信片风**（宝蓝星夜 `#133470 → #2B6EC9` + 亮圣诞红大信封 `#E63946` + 明快翠松绿 `#16A36E` + 暖灯星光金 `#FFCA3A` + 纯白明信片 `#FFFFFF`），配方案 1 扁平几何双色光影角色（巡航雪橇圣诞老人、雀斑红鼻小驯鹿、雪松红屋彩灯与 4 枚白边圆形贴纸）与方案 B 本地自托管手写字体（`Long Cang` + `LXGW WenKai Lite` + `Patrick Hand`，零外链 CDN）。
2. **账号与登录策略**：组织者后台统一建号（用户名 + 独立随机口令 + 自动分配可爱圣诞代号），无自助注册；登录保持 **30 天免重复登录**，不强制首次改密，支持可选改密与后台一键重置。
3. **配对与双向匿名**：组织者后台手工录入 `giver → receiver`（服务端强校验防自配/防重配）；所有权限与数据过滤 100% 在服务端强制执行，绝不泄露真实姓名、配对全表或送礼人身份。
4. **问卷与画像派发节奏**：10 题手账问卷（7 道贴纸/色块点选 + 3 道快捷标签短问答），提交即生成 AI 画像（锁定前最多修改 3 次）；先经组织者后台审阅无泄密，再支持**单人放行或全员一键派发密信**。
5. **匿名小纸条追问**：送礼人拆封画像后，每人拥有 **2 枚邮票额度**可向收礼人发起一问一答匿名追问，收礼人侧接口完全隐藏送礼人身份。
6. **组织者后台**：同为手机端「邮局长工作台」全功能版（自动生成代号与口令、一键复制微信话术、防自配/防重配配对表、画像审阅派发、带防偷看遮罩的线下分发对照表）。
7. **技术栈与部署**：Next.js (App Router, TypeScript, Tailwind CSS) + SQLite (`better-sqlite3`，服务器本地单文件存储，仅服务端访问) + OpenAI 兼容 LLM API（支持 DeepSeek 官方 `deepseek-flash` 与 OpenCode 等）+ 自有服务器（配 HTTPS 反向代理或 IP+端口自部署）。
8. **AI 协作分工红线**（见 [AGENTS.md](./AGENTS.md) 与 [.agents/agents/verifier.md](./.agents/agents/verifier.md)）：
   - **全案策划 & 艺术风格 / UI 美术制作**：必须由 **Gemini Neon** 完成；
   - **只读代码审核（`@verifier`）**：由 **Hydrogen** 担任。

---

## 三、当前进度

### ✅ 已完成
- **需求确认与 `/grill-me` 全链路对齐**（2026-12-07）
- **圣诞主题素材搜集**（2026-12-06）：[《圣诞主题设计资源大全》](./圣诞主题设计资源大全.md)（约 160 条链接，已精选 3 个手账风参考锚点）
- **终稿产品、视觉与技术策划**：[docs/SPEC.md](./docs/SPEC.md)
- **工作流与质检基建**：[AGENTS.md](./AGENTS.md)、[.agents/agents/verifier.md](./.agents/agents/verifier.md) 与本地 Git 初始化
- **Milestone 1（工程骨架与安全底座）**：Next.js + SQLite Schema + scrypt/HMAC-SHA256 会话认证 + 匿名隔离服务 + 邮局长成员/配对 API + 单元测试
- **Milestone 2（问卷、AI 画像与小纸条后端）**：10 题问卷校验、AI 画像生成与 PII 实名扫描、邮局长审阅与批量派发、线下对照表、匿名小纸条一问一答及越权防护测试
- **Milestone 3（Neon 主导明快雪夜灯火村视觉与灵动 3D 信封全套手机 UI）**：完成 v2 雪夜灯火村 Design System、方案 1 扁平几何活场景角色（巡航雪橇圣诞老人、眨眼小驯鹿、雪松红屋与可点按彩灯）、方案 B 本地手写字体（`Long Cang` + `LXGW WenKai Lite` + `Patrick Hand`）、3D 拆信封与星雪绽放、6 个参与者手机页面及 4 标签邮局长工作台 `/admin`
- **Milestone 4（IP + 端口生产部署包与 HTTP 兼容收尾）**：完成 HTTP 剪贴板降级兼容工具、`Dockerfile` / `docker-compose.yml` / PM2 单实例配置、SQLite 在线热备脚本 `backup:db` 及 [docs/DEPLOY.md](./docs/DEPLOY.md) 无域名上线手册

### ⬜ 上线前准备
- [ ] 将代码上传至自有服务器并配置 `.env`（`COOKIE_SECURE=false`、`APP_BASE_URL=http://<IP>:<端口>`、`SESSION_SECRET`、`LLM_API_KEY`）
- [ ] 安全组放行端口并用 Docker Compose 或 PM2 启动，访问 `http://<IP>:<端口>/login` 完成发号与实测

---

## 四、本地启动（开发期）

```bash
cp .env.example .env.local
npm install
npm run dev
```

---

## 五、项目文件

```text
.
├── AGENTS.md                        # 模型分工与开发验证红线
├── .agents/agents/verifier.md       # Hydrogen 只读代码审核员配置
├── Dockerfile                       # 生产多阶段构建镜像（含 better-sqlite3 原生编译）
├── docker-compose.yml               # 一键启动配置（挂载 ./data 与 ./backups）
├── deploy/ecosystem.config.cjs      # PM2 单实例部署配置
├── scripts/backup-sqlite.mjs        # SQLite WAL 在线热备脚本（npm run backup:db）
├── README.md                        # 本文件：项目总览与进度
├── docs/SPEC.md                     # Neon 完整终稿策划（视觉/页面/DB/Prompt/权限）
├── docs/DEPLOY.md                   # 自有服务器部署与运维指南（IP+端口模式）
└── 圣诞主题设计资源大全.md            # 圣诞视觉与动效素材调研（约 160 条链接）
```
