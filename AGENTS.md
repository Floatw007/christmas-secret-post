# AGENTS.md

## Project & Stack
- 圣诞秘密邮局匿名送礼网站（移动端专属 · 复古牛皮纸圣诞邮局手账风）
- Stack: Next.js (App Router, TypeScript, Tailwind CSS) + SQLite (better-sqlite3, 本地单文件仅服务端访问) + OpenAI 兼容 LLM API (OpenCode / DeepSeek) + 自有服务器
- 核心策划与视觉规范见 `docs/SPEC.md`

## Model Role Policy (强制分工)
- **策划与艺术风格 / UI 美术制作**：必须由 **Gemini Neon** 完成（含视觉 Token、纸纹/火漆印/胶带/贴纸资产、所有移动端页面 UI 布局与动效），其他模型禁止擅自修改美术风格或替代设计 UI。
- **代码审核与只读质检（`@verifier`）**：由 **Hydrogen** 担任，执行只读核验与匿名安全边界审查。
- 非美术类后端/脚手架实现须严格遵循 Neon 输出的 `docs/SPEC.md` 契约。

## Commands (免询问可直接执行，Next.js 初始化后生效)
- lint: `npm run lint`
- typecheck: `npm run typecheck`
- test: `npm test`
- build: `npm run build`

## Ownership & Done
- 核心敏感目录（`src/lib/auth/`、`src/lib/permissions/`、`src/lib/ai/`、`src/app/api/`、`src/lib/db/`）未经确认或 `@verifier` 签字禁止越界修改；`/swarm` 模式下严禁改动各自负责目录外的文件。
- 匿名铁律：任何非 Admin 接口绝对禁止返回真实姓名、配对全表或送礼人身份；SQLite 数据库仅在服务端访问，严禁将本地 `.db` 文件暴露到静态目录或提交到 Git。
- 修改代码后必须实际运行上述检查命令并全部通过；汇报结论必须附仓库相对路径与准确行号。
- 严禁编造数据：未经命令实测的数字一律标注 `"not measured"`。
