# 🚀 自有服务器部署指南（无域名 · IP + 端口模式）

> 适用场景：自有 Linux 云服务器 / 轻量应用服务器，当前无域名，直接通过 `http://<公网IP>:<端口号>` 访问。

---

## 一、上线前必改配置（关键）

1. 在服务器上复制环境变量模板（切勿提交 `.env` 到 Git）：
   ```bash
   cp .env.example .env
   ```
2. 生成强随机 `SESSION_SECRET`（至少 32 位）：
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. 编辑 `.env`，重点核对以下 6 项：
   - `APP_PORT=3000`（如改用 `8080` 等端口，下面安全组与链接一并保持一致）
   - `SESSION_SECRET=<刚才生成的 64 位随机串>`
   - `ADMIN_INIT_USERNAME=postmaster`、`ADMIN_INIT_PASSWORD=<改为强口令>`
   - `APP_BASE_URL=http://<你的服务器公网IP>:3000`（用于生成微信分发话术中的网址）
   - **`COOKIE_SECURE=false`（极重要：无域名纯 HTTP 下必须为 `false`，否则手机浏览器会拒收登录态 Cookie）**
   - `LLM_API_KEY=<你的 OpenCode / DeepSeek API Key>`

4. **放行服务器防火墙与云厂商安全组**：
   - 云控制台（阿里云 / 腾讯云 / AWS 等）安全组入站规则放行 TCP `3000`（或你的 `APP_PORT`）；
   - 如服务器开启了 UFW / firewalld：
     ```bash
     sudo ufw allow 3000/tcp
     ```

---

## 二、部署方式 A（推荐）：Docker Compose 一键部署

内置多阶段构建、`better-sqlite3` 原生编译以及 `/app/data`、`/app/backups` 持久化挂载：

```bash
mkdir -p data backups
docker compose up -d --build
```

常用运维命令：
```bash
# 查看运行状态与启动日志
docker compose ps
docker compose logs -f

# 更新代码后平滑重建重启（保留 data/ 中的 SQLite 数据）
git pull && docker compose up -d --build
```

---

## 三、部署方式 B：Linux 裸机 Node.js 22 + PM2 部署

如服务器未安装 Docker，推荐使用 **Node.js 22 + PM2 单实例模式**（单实例避免 SQLite 并发写锁竞争）：

```bash
# 1. 安装编译工具（首次编译 better-sqlite3 原生模块需要）
sudo apt-get update && sudo apt-get install -y python3 make g++

# 2. 安装依赖并生产构建
npm ci
npm run build

# 3. 补全 standalone 静态资源（Next.js standalone 必填步骤）
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/static
[ -d public ] && cp -r public .next/standalone/public

# 4. 启动 PM2（ecosystem.config.cjs 会自动读取根目录 .env 中的 APP_PORT 与密钥，
#    并将 DATABASE_PATH 固定解析为仓库根目录下的绝对路径，防止重构建清空 .next 时误删数据库）
npm install -g pm2
pm2 start deploy/ecosystem.config.cjs
pm2 save
```

> 若希望省去 standalone 拷贝步骤，也可直接用 `pm2 start npm --name christmas-secret-post -- run start -- -H 0.0.0.0 -p 3000` 启动（内存占用略高于 standalone，但同样稳定）。
>
> 更新代码重新构建后请重新执行第 3 步静态资源拷贝并重启：`git pull && npm ci && npm run build && cp -r .next/static .next/standalone/.next/static && pm2 restart christmas-secret-post --update-env`。

---

## 四、SQLite 在线热备与发号前清库

项目内置 [scripts/backup-sqlite.mjs](../scripts/backup-sqlite.mjs)，基于 `better-sqlite3` 官方 `.backup()` 在线快照 API，**无需停服即可安全备份 WAL 模式数据库**：

```bash
# 裸机 / 本地执行（自动读取 .env 中的 DATABASE_PATH）
npm run backup:db

# Docker 容器内执行（备份文件落盘到宿主机的 ./backups 目录）
docker compose exec xmas-post node scripts/backup-sqlite.mjs /app/data/xmas-post.db /app/backups
```

建议设置每日凌晨 3 点自动备份（`crontab -e`）：
```cron
0 3 * * * cd /path/to/christmas-secret-post && docker compose exec -T xmas-post node scripts/backup-sqlite.mjs /app/data/xmas-post.db /app/backups >> ./backups/cron.log 2>&1
```

### 上线测试完、正式给朋友发号前如何清理测试数据
```bash
# Docker 方式：停服 -> 删库 -> 重启自动生成干净数据库与初始邮局长账号
docker compose down
rm -f ./data/xmas-post.db ./data/xmas-post.db-wal ./data/xmas-post.db-shm
docker compose up -d
```

---

## 五、裸 IP 在微信内打开提示 & 未来升级域名 HTTPS

- **微信访问提示**：部分微信环境对纯 `http://IP:端口` 链接会弹出安全提示或提示“在浏览器打开”，点击「继续访问 / 申请访问」或在手机系统浏览器（Safari / Chrome）中打开即可正常使用；页面内的「复制微信话术」「复制代号」已内置纯 HTTP 兼容回退方案，可放心一键复制。
- **未来升级域名 + HTTPS**：绑定域名并用 Caddy / Nginx 反代到本机 `127.0.0.1:3000` 后，只需把 `.env` 中的 `APP_BASE_URL` 改为 `https://你的域名`、**`COOKIE_SECURE=true`**，再重启容器/PM2 即可无缝切换到 HTTPS。
