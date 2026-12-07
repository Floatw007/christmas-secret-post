# 🎄 圣诞秘密邮局（Christmas Secret Post）— 完整产品、视觉与技术策划案

> 策划与美术定稿：Gemini Neon ｜ 日期：2026-12-07
> 目标聚会：2026-12-25（朋友聚会，5~15 人）｜ 建议开放拆信窗口：2026-12-15 ~ 12-18
> 载体定位：**仅做手机竖屏页面（Mobile-Only H5）**，微信内点击即开

---

## 一、产品定位与核心共识

为 2026 年圣诞朋友聚会打造一座**「复古牛皮纸圣诞秘密邮局」**：每位朋友收到专属圣诞邮票账号后，在手机手账本里写下 8 题圣诞许愿信；系统调用 AI 生成温暖可爱且抹除口癖的收礼人手账画像；经组织者（邮局长）审阅无泄密后一键派发密信；送礼人撕开火漆封口查看收礼人代号与画像，必要时可寄出最多 2 张匿名小纸条追问细节，最后线下将贴有对方圣诞代号的礼物交给组织者统一分发。

### 核心规则（不可违背的业务铁律）
1. **组织者定向配对**：不做随机抽签，由组织者在后台逐个录入 `giver → receiver`，服务端校验禁止自配、禁止重复收礼人。
2. **封闭账号体系**：由组织者统一创建「用户名 + 独立随机初始口令」，不开放自助注册；登录后保持 30 天免重复登录态，**不强制首次改密**，同时提供可选改密与后台一键重置口令。
3. **全程双向匿名（活动结束也不揭晓）**：
   - 送礼人仅可见收礼人的**圣诞代号**与 **AI 画像**，看不到真实姓名/用户名/原始问卷全文；
   - 收礼人不知道送礼人是谁；匿名小纸条追问中收礼人侧接口绝不返回送礼人 ID 或代号；
   - 「真实姓名 ↔ 圣诞代号」对照表仅组织者后台可见（带一键遮罩防偷看）。
4. **审核后派发机制**：参与者提交问卷后服务端实时调用 LLM 生成画像（锁定前允许修改并重生成，每人最多 3 次）；默认进入「待邮局长审阅」状态，由组织者确认无身份泄露后，支持**单人放行**或**全员一键派发密信**。
5. **线下交换，不收集收货地址**；送礼人页面明确提示「请将收礼人圣诞代号写在礼物标签上交给组织者」。

### 核心业务状态机

```mermaid
stateDiagram-v2
    [*] --> AccountCreated: 邮局长建号并分配圣诞代号
    AccountCreated --> LoggedIn: 参与者用微信链接+口令登录(30天有效)
    LoggedIn --> ProfilePendingReview: 提交8题问卷 -> 服务端实时生成AI画像
    ProfilePendingReview --> ProfilePendingReview: 锁定前修改问卷并重生成(最多3次)
    ProfilePendingReview --> ProfilePublished: 邮局长审阅无泄密 -> 单人/全员派发密信
    ProfilePublished --> LetterOpened: 送礼人点击火漆印撕封拆信
    LetterOpened --> SecretNoteQA: 可选寄出匿名小纸条追问(最多2条一问一答)
    LetterOpened --> OfflineGiftExchange: 按圣诞代号贴签交组织者分发
    SecretNoteQA --> OfflineGiftExchange
```

---

## 二、艺术风格与移动端 UI 美术规范（Gemini Neon 定稿）

> **治理红线**：本章所有视觉规范、色值、纹理、手账拟物组件、插画贴纸与页面交互动效均由 **Gemini Neon** 负责设计与制作，开发阶段其他模型严禁擅自更改美术风格或用通用深色/后台模板替代。

### 2.1 美术气质与视觉升级（v2 明快雪夜灯火村）
- **视觉升级（v2 · 已定稿）**：从早期复古牛皮纸升级为参考 [Google Santa Tracker](https://santatracker.google.com/) 的**「明快雪夜灯火村 · 立体圣诞大信封 + 内藏手账明信片」**；
  - **视觉元素定稿（元素方案 1 · 扁平几何明快风）**：双色赛璐璐光影的圣诞老人与驯鹿雪橇、雀斑红鼻趴边小驯鹿、红绿白糖果条纹内衬 + 流线金色丝带与树形火漆大信封、雪松小屋彩灯，以及 4 枚白边圆形贴纸（雪球、姜饼人、冬日邮票、金丝带礼盒）。
  - **字体体系定稿（字体方案 B · 温暖手写手账体）**：本地自托管开源字体 `Long Cang`（龙藏手写标题体）+ `LXGW WenKai Lite`（霞鹜文楷轻量切片，Regular + Bold）+ `Patrick Hand`（手写英文与倒计时数字），由 Next.js 打包本地静态切片提供，**零外部 Google Fonts CDN 请求**，微信内置浏览器首屏秒开，并挂载全局 `<MotionConfig reducedMotion="user">` 尊重系统减弱动态效果设置。
- **关键词**：明快雪夜灯火 × 自由活动圣诞老人与驯鹿活场景 × 立体 3D 圣诞大信封 × 可抽出手账明信片。

### 2.2 移动端专属视口规范
- **全站仅做手机竖屏页面**：设计基准 `390 × 844`，适配范围 `360px ~ 430px`，兼容 iOS Safari / 微信内置浏览器安全区（`env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`）。
- **桌面端兼容方式**：外层铺设深蓝星夜（`#0B1D40`）背景，中间以 `max-w-[430px] min-h-dvh mx-auto shadow-2xl` 居中呈现完整的移动端星夜雪村舞台。

### 2.3 Design Tokens（核心色板与字体）

| Token | 色值 | 语义与使用规范 |
|---|---|---|
| `night-deep` | `#0D2149` / `#0B1D40` | 桌面端外围深蓝星夜底色 |
| `night-sky` | `#133470` → `#2B6EC9` | 移动端主场景：明快宝蓝星夜渐变 |
| `snow-hill` | `#EFF7FF` / `#D6EBFF` | 底部雪坡剪影与远景雪村 |
| `card-snow` | `#FFFFFF` | 主体纯白果冻明信片（圆润 `rounded-3xl` + 轻立体阴影） |
| `card-cream` | `#FFFDF5` | 手写信纸与 AI 档案奶白底 |
| `santa-red` | `#E63946` | 亮圣诞红大信封、主行动按钮、帽檐 |
| `holly-green` | `#16A36E` | 明快翠松绿：完成状态、重点贴纸与辅按钮 |
| `star-gold` | `#FFCA3A` | 暖灯星光金：顶部彩灯串、发光封口、星光拖尾 |
| `berry-coral` | `#FF5D6C` | 避雷珊瑚红：避雷便利贴、未读跳动徽章 |
| `ink-navy` | `#1B2A4A` | 绘本藏青字：清晰通透的主正文颜色 |

- **字体策略（零外部阻塞 CDN）**：零外部 Google Fonts 请求，确保微信内置浏览器秒开不挂起，同时全局挂载 `<MotionConfig reducedMotion="user">` 尊重系统减弱动态效果设置。

### 2.4 灵动动效与核心互动组件（`framer-motion` + `canvas-confetti`）
1. **顶部闪烁彩灯与星夜雪村**：`ChristmasLightsBar`（顶部可点击晃动发光彩灯串）+ `TwinklingSkyLayer`（星夜闪烁星点、发光弯月与雪坡亮灯小屋剪影）+ 多层轻盈飘雪（支持摇一摇或点击雪花按钮触发 `burstSnowFlurry`）。
2. **`/login` 封面活场景大信封**：空中自由巡航圣诞老人驯鹿雪橇（`FlyingSantaSleigh`）+ 趴在信封边缘眨眼小驯鹿（`PeekingReindeer`）与挥手小圣诞老人（`PeekingMiniSanta`），均支持点击弹出气泡与指尖星光彩蛋；点击中央发光封口 3D 翻盖露红白条纹内衬、绽放星雪彩屑（`burstEnvelopeCelebration`）并滑出雪白登录卡片（支持随时合上信封重播）。
3. **打开的圣诞信封桌面（`/`）**：顶部可点按摇晃雪球下雪的代号与 12.25 倒计时卡 + 中部 3 张可抽出主题明信片（许愿卡 / 神秘来信 / 小纸条）+ `layoutId="active-nav-pill"` 滑动胶囊底栏。
4. **迷你雪橇滑卡问卷（`/wishlist`）**：8 题左右滑卡手账本配随进度滑动的迷你圣诞雪橇图标，提交成功触发星雪庆祝。
5. **升级版 3D 大信封拆信与 AI 档案明信片（`/recipient`）**：`EnvelopeReveal` 采用 3D `rotateX` 翻盖与条纹内衬，拆开后呈现明信片式 AI 档案、珊瑚红避雷便利贴与 2 枚邮票槽位追问区。

---

## 三、手机端页面清单与信息架构

### 3.1 参与者页面（底部 3 枚手账贴纸 Tab：`邮局首页` / `许愿信` / `神秘来信`，登录后可见）

| 路由 | 页面名称 | 核心内容与交互 |
|---|---|---|
| `/login` | 圣诞信封登录页 | 顶部复古邮戳与火漆封口欢迎头、用户名 + 口令输入框、错误温和提示、登录成功写入 30 天 `httpOnly` Cookie |
| `/` | 圣诞邮局首页 | 距 12-25 倒计时邮票、我的圣诞代号卡、4 步进度手账清单（写许愿信 → 等邮局长派发 → 拆密信 → 买好贴标）、收到的匿名追问快捷入口（有未读追问时冒红点邮票提醒）、右上角账户设置入口 |
| `/wishlist` | 我的圣诞许愿信（8 题问卷） | 顶部展示聚会参考预算与修改剩余次数（`剩余 X/3 次`）；贴纸点选 5 题 + 便签短问答 3 题；提交后显示“圣诞邮差正在为你手绘画像…”加载态，完成后提示“已寄给邮局长把关”；锁定后切换为只读回顾态 |
| `/recipient` | 神秘收礼人密信 | 四态视图：① 未配对提示 ② 对方写信中/邮局长核验中（封口等待信封）③ 已派发未拆封（`EnvelopeReveal` 火漆拆信）④ 已拆封：置顶展示**收礼人圣诞代号（一键复制）+ 线下贴标提醒条** → AI 手账档案卡（人格小传、关键词贴纸、3~5 个具体送礼灵感、红色避雷警示条、包装小贴士）→ 底部「匿名小纸条追问（2 枚邮票）」一问一答区 |
| `/notes` | 收到的神秘追问 | 收礼人视角：查看来自“你的神秘圣诞老人”的最多 2 条追问并回复（≤ 120 字，附防泄密温馨提示）；界面与接口均不暴露送礼人任何信息 |
| `/settings` | 个人账户 | 查看当前用户名与圣诞代号、可选修改登录密码、退出登录按钮 |

### 3.2 组织者后台（`/admin`，仅 `role = 'admin'` 可访问，同样手机竖屏单栏设计）

顶部 4 段手账索引标签（Index Tabs）：
1. **成员与发号**：
   - 顶部紧凑「聚会设置」折叠卡：聚会标题、聚会日期、参考礼物预算区间（如 `80~150 元`，自动注入 AI Prompt）、全局锁定问卷开关。
   - 「新增成员」表单：填真实姓名 + 用户名（可选自动建议）+ 一键随机抽取可爱圣诞代号（内置 30+ 复古可爱圣诞代号池如「肉桂热红酒」「壁炉小松果」「雪夜驯鹿邮差」「姜饼屋门童」等，保证不重名）+ 自动生成易输入随机口令（如 `snow-4829`）。
   - 成员卡片列表：展示状态徽章、**一键复制微信分发话术**、一键重置口令（立即踢旧会话）、删除未配对成员。
2. **配对管理**：
   - 每位成员一行 `送礼人（真名+代号） → 下拉选择收礼人`；
   - 实时校验提示条：自动阻止自配（`giver = receiver`）、标红重复收礼人、提示漏配人员；全部满足 1 对 1 闭环时显示墨绿邮戳「全员配对闭环已就绪」。
3. **画像审核与派发**：
   - 状态筛选胶囊（全部 / 未填问卷 / 待审阅 / 已派发）；
   - 顶部提供「一键全员派发已就绪密信」按钮（带二次确认）；
   - 点击单人卡片可展开：预览 AI 生成画像、查看 `pii_warning` 风险标红提示、手动微调画像文案（删去意外暴露的个人信息）、重新触发 AI 生成、以及单人「派发密信 / 撤回待审」。
4. **线下对照表 & 纸条巡检**：
   - **线下礼物分发对照表**：默认处于模糊遮罩防偷看状态，点击「显示对照表」展示「圣诞代号 ↔ 真实姓名」（供聚会现场按礼物标签分发）；
   - **匿名纸条只读巡检**：仅组织者可查看当前所有追问与回复内容（不暴露前台逻辑，仅用于防止意外泄密）。

---

## 四、8 题手账问卷设计与 AI 画像 Prompt 策略

### 4.1 问卷字段定义（约 2 分钟完成）

| 题号 | 字段 Key | 类型 | 题目与选项 / 校验 |
|---|---|---|---|
| Q1 | `gift_vibe` | 多选（1~3 项） | **你最偏爱哪类圣诞礼物感觉？**<br>实用日常 / 颜值治愈 / 好吃好喝 / 搞怪有趣 / 居家氛围 / 温暖陪伴 |
| Q2 | `daily_scenes` | 多选（1~3 项） | **最近最常出现的生活场景是？**<br>打工续命 / 宅家追剧打游戏 / 咖啡茶饮党 / 户外运动旅行 / 阅读手作画画 / 爱吃爱下厨 / 宠物或植物陪伴 |
| Q3 | `aesthetic_style` | 单选 | **更戳你的审美画风？**<br>暖系复古可爱 / 干净极简耐看 / 亮眼撞色活泼 / 酷飒暗黑质感 / 都可以看缘分 |
| Q4 | `scent_food_pref` | 单选 | **关于香氛和入口小食的偏好？**<br>喜欢香薰与护手霜 / 偏爱咖啡茶饮零食 / 香味敏感尽量别送香氛 / 对吃喝无感更爱小物 |
| Q5 | `size_avoid_tags` | 多选（0~3 项） | **有哪些礼物形态想提前避开？**<br>别送衣物鞋帽 / 别送大件占地方的 / 别送毛绒玩具 / 别送杯子水壶 / 暂无特别限制 |
| Q6 | `absolute_taboos` | 必填短问答（≤ 120 字） | **绝对雷区 / 千万别送**（如过敏、忌口、已经太多或绝不想要的东西；提示勿写本人真名） |
| Q7 | `recent_wishlist_hint` | 必填短问答（≤ 180 字） | **最近生活里的小烦恼，或悄悄想拥有的小确幸**（帮圣诞老人精准捕捉灵感） |
| Q8 | `vibe_keywords` | 必填短问答（≤ 100 字） | **用 3 个关键词或一句话形容最近的自己** |

### 4.2 AI 画像严格 JSON 输出结构

服务端通过 OpenAI 兼容 API（支持 `JSON Mode` / 结构化校验 + `zod` 强校验与失败降级重试）要求返回以下 JSON：

```json
{
  "persona_title": "雪夜热可可收藏家（6~12字可爱称号）",
  "bio_summary": "80~120字温暖可爱的第三人称手账人物小传，客观融合偏好与生活状态，抹去原话语气词与身份线索",
  "trait_stickers": ["咖啡续命", "暖系复古控", "实用治愈派", "冬日宅家"],
  "gift_ideas": [
    {
      "title": "具体可购买的礼物方向（8~18字）",
      "reason": "结合问卷细节的推荐理由（30~55字）",
      "price_hint": "对齐聚会参考预算区间",
      "tag": "实用 | 治愈 | 氛围 | 吃喝 | 惊喜"
    }
  ],
  "taboo_alert": "一句醒目清晰的避雷汇总（严格合并 Q4/Q5/Q6 禁忌，绝不遗漏过敏与雷区）",
  "wrapping_tip": "一句可爱的小包装或贺卡配色建议（20~40字）"
}
```
- `gift_ideas` 固定返回 **4 条**（最少 3 条、最多 5 条），每条必须给出具体方向而非空泛大类，并严格避开 `taboo_alert` 中的雷区。

### 4.3 双层匿名防泄密策略
1. **System Prompt 硬约束**：严禁出现任何真实人名、英文名、微信号、公司/学校/地名、具体职业头衔或原句照抄；统一改写为温暖、轻盈的第三人称“圣诞秘密邮局档案”口吻，消除个人说话口癖。
2. **服务端后置扫描**：画像生成落库前，服务端扫描 `profile_json` 文本是否包含 `participants` 表中任意 `real_name` 或 `username`；一旦命中，自动置 `pii_warning = true` 并在组织者后台高亮提醒，由组织者手工编辑确认后再放行。

---

## 五、本地 SQLite 数据库表结构（`better-sqlite3`，WAL 模式 + 强制外键 + 仅服务端访问）

> **安全铁律**：所有数据库文件（默认 `./data/xmas-post.db`）存放在服务器本地私有数据目录，开启 `PRAGMA journal_mode = WAL;` 与 `PRAGMA foreign_keys = ON;`，严禁置于 `public/` 等静态目录。前端浏览器绝不直连数据库，所有数据读写 100% 经过 Next.js 服务端 API 与服务端 Session 校验中间件。

1. **`party_settings`**（全局单行配置，固定 `id = 1`）
   - `id INTEGER PRIMARY KEY CHECK (id = 1)`
   - `party_title TEXT NOT NULL DEFAULT '2026 圣诞秘密邮局'`
   - `party_date TEXT NOT NULL DEFAULT '2026-12-25'`
   - `budget_hint TEXT NOT NULL DEFAULT '80~150 元'`
   - `questionnaire_locked INTEGER NOT NULL DEFAULT 0 CHECK (questionnaire_locked IN (0, 1))`
   - `updated_at TEXT NOT NULL DEFAULT (datetime('now'))`

2. **`participants`**（成员与账号表）
   - `id TEXT PRIMARY KEY`（UUID v4）
   - `real_name TEXT NOT NULL`（**仅 Admin 接口可读**）
   - `username TEXT NOT NULL UNIQUE`
   - `codename TEXT NOT NULL UNIQUE`（圣诞代号）
   - `password_hash TEXT NOT NULL`（Node `crypto.scrypt` 加盐哈希）
   - `role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin'))`
   - `token_version INTEGER NOT NULL DEFAULT 1`（改密/重置密码时 `+1`，旧 Cookie 立即失效）
   - `has_opened_letter INTEGER NOT NULL DEFAULT 0 CHECK (has_opened_letter IN (0, 1))`（记录拆信仪式是否完成）
   - `created_at TEXT NOT NULL DEFAULT (datetime('now'))`

3. **`pairings`**（组织者定向配对表）
   - `id TEXT PRIMARY KEY`（UUID v4）
   - `giver_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE`
   - `receiver_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE`
   - `updated_at TEXT NOT NULL DEFAULT (datetime('now'))`
   - `CHECK (giver_id <> receiver_id)`

4. **`questionnaires`**（参与者原始问卷，**绝不对送礼人返回**）
   - `id TEXT PRIMARY KEY`（UUID v4）
   - `participant_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE`
   - `answers_json TEXT NOT NULL`（JSON 字符串）
   - `edit_count INTEGER NOT NULL DEFAULT 1 CHECK (edit_count >= 1 AND edit_count <= 3)`
   - `submitted_at TEXT NOT NULL DEFAULT (datetime('now'))`
   - `updated_at TEXT NOT NULL DEFAULT (datetime('now'))`

5. **`ai_profiles`**（AI 画像与审核状态）
   - `id TEXT PRIMARY KEY`（UUID v4）
   - `participant_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE`
   - `profile_json TEXT NOT NULL`（JSON 字符串）
   - `status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'published'))`
   - `pii_warning INTEGER NOT NULL DEFAULT 0 CHECK (pii_warning IN (0, 1))`
   - `generated_at TEXT NOT NULL DEFAULT (datetime('now'))`
   - `published_at TEXT`
   - `updated_at TEXT NOT NULL DEFAULT (datetime('now'))`

6. **`secret_notes`**（匿名小纸条追问，每人限 2 条一问一答）
   - `id TEXT PRIMARY KEY`（UUID v4）
   - `pairing_id TEXT NOT NULL REFERENCES pairings(id) ON DELETE CASCADE`
   - `sequence_no INTEGER NOT NULL CHECK (sequence_no IN (1, 2))`
   - `question_text TEXT NOT NULL CHECK (length(question_text) <= 100)`
   - `answer_text TEXT CHECK (answer_text IS NULL OR length(answer_text) <= 150)`
   - `asked_at TEXT NOT NULL DEFAULT (datetime('now'))`
   - `answered_at TEXT`
   - `UNIQUE (pairing_id, sequence_no)`

---

## 六、服务端权限矩阵与接口契约

### 认证机制
- 登录成功后服务端签发 HMAC-SHA256 / JWT Session Cookie（名称 `xmas_session`，`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`），Payload 仅含 `{ sub: participantId, ver: token_version, role }`。
- 每次请求经 `src/lib/auth/session.ts` 核验签名并与数据库 `token_version` 比对；密码被重置后旧 Cookie 立即作废。

### 核心 API 路由与匿名隔离矩阵

| 接口 | 鉴权要求 | 服务端强制逻辑与返回边界 | 严禁返回 |
|---|---|---|---|
| `POST /api/auth/login` | 公开 | 校验用户名与 `password_hash`，下发 30 天 `httpOnly` Cookie | `password_hash`、`real_name` 列表 |
| `POST /api/auth/logout` | 已登录 | 清除 Cookie | — |
| `POST /api/auth/change-password` | 已登录 | 校验旧密码，更新 `password_hash` 且 `token_version + 1`，续签当前 Cookie | 明文密码 |
| `GET /api/me` | 已登录 | 返回本人 `username`、`codename`、`role`、问卷状态、配对收礼人状态（仅枚举值）、未读追问数、聚会配置（日期/预算/锁定态） | `real_name`（非必需）、收礼人 `id`/`real_name`、送礼人任何信息 |
| `GET/PUT /api/wishlist` | 已登录 | 仅按 `session.userId` 读写本人 `questionnaires`；`PUT` 校验未锁定且 `edit_count < 3`（或首次提交），入库后实时调用 LLM 写入/更新 `ai_profiles`（重置为 `pending_review`） | 他人问卷 |
| `GET /api/recipient` | 已登录 | 仅查 `pairings WHERE giver_id = session.userId`；若未配对返回 `unassigned`；若对方未交卷或 `ai_profiles.status !== 'published'` 返回 `waiting`（含收礼人 `codename` 仅在 `published` 后返回或等待态不返回真名）；`published` 时返回收礼人 `codename`、`has_opened_letter`、`profile_json` 及本人已发 `secret_notes` | **绝不返回**收礼人 `real_name`、`username`、原始 `questionnaires.answers`、其他用户数据 |
| `POST /api/recipient/open` | 已登录 | 校验收礼人画像已 `published`，将当前用户 `has_opened_letter` 置为 `true` | — |
| `POST /api/notes/sent` | 已登录 | 校验本人作为 `giver_id` 的收礼人画像已 `published`、当前已发数量 `< 2`、字数 ≤ 100 且不含敏感实名匹配，写入 `secret_notes` | 任何身份字段 |
| `GET /api/notes/received` | 已登录 | 仅查 `pairings WHERE receiver_id = session.userId` 关联的 `secret_notes`，仅返回 `{ id, sequence_no, question_text, answer_text, asked_at, answered_at }` | **绝不返回** `pairing_id` 以外的 `giver_id`、送礼人 `codename`、`real_name`、`username` |
| `POST /api/notes/received/[id]/reply` | 已登录 | 校验该 note 所属 pairing 的 `receiver_id === session.userId` 且尚未回复，写入 `answer_text`（≤ 150 字） | 送礼人任何信息 |
| `ALL /api/admin/*` | `requireAdmin()` | 成员 CRUD、随机代号/口令生成、重置密码、聚会配置、配对批量保存（事务级防自配/防重配）、画像审阅/编辑/单人放行/全员派发、线下对照表与纸条巡检 | 非 Admin 一律返回 `403` |

---

## 七、建议目录结构与敏捷冲刺排期（7~9 天）

### 目录划分（配合 `AGENTS.md` 权限红线）
```text
i:\gemini\圣诞\
├── AGENTS.md                        # 项目工作流与模型分工红线
├── .agents/agents/verifier.md       # Hydrogen 只读代码审核员配置
├── README.md                        # 项目总览与当前进度
├── docs/SPEC.md                     # 本文件：Neon 完整终稿策划
├── 圣诞主题设计资源大全.md            # 美术灵感与动效参考库
├── data/                            # [运行时，已 gitignore] 本地 SQLite 数据库文件
└── src/
    ├── app/
    │   ├── (mobile)/                # [Neon 主导 UI] 参与者手机手账页面
    │   ├── admin/                   # [Neon 主导 UI] 邮局长手机工作台
    │   └── api/                     # [受保护] 全服务端 API Route Handlers
    ├── components/scrapbook/        # [Neon 主导 UI] 纸纹/火漆/胶带/邮票/拆信组件
    └── lib/
        ├── auth/                    # [受保护] scrypt 密码哈希与签名 Cookie 会话
        ├── permissions/             # [受保护] 双向匿名隔离查询与越权防护
        ├── ai/                      # [受保护] OpenCode DeepSeek v4.1 Flash 调用、zod 校验与 PII 扫描
        └── db/                      # [受保护] better-sqlite3 连接、建表 Schema 与事务封装
```

### 冲刺里程碑（目标 12-15 ~ 12-18 开放拆信）
- **Milestone 1（Day 1–2）｜工程骨架与安全底座**：初始化 Next.js + Tailwind + 本地 SQLite（`better-sqlite3`）Schema；实现认证、权限隔离中间件与 `/api/admin/*`（成员建号、配对事务校验）+ 单元测试；Hydrogen `@verifier` 审核签字。
- **Milestone 2（Day 3–4）｜问卷、AI 画像与小纸条后端**：实现 8 题问卷校验、OpenCode 兼容接口（DeepSeek v4.1 Flash）生成 + `zod` 结构校验 + 实名泄露扫描、审核/派发接口与匿名小纸条一问一答接口 + 越权边界测试；Hydrogen `@verifier` 审核签字。
- **Milestone 3（Day 5–7）｜Gemini Neon 主导手账美术与全套手机 UI**：搭建复古牛皮纸手账 Design System、`WashiTape` / `StampCard` / `WaxSealButton` / `EnvelopeReveal` 组件，并逐页交付参与者端与邮局长工作台手机界面。
- **Milestone 4（Day 8–9）｜自有服务器部署与微信真机验收**：部署到自有服务器（配 HTTPS 反向代理 + 本地 SQLite 数据持久化目录）；用真实微信内置浏览器（iOS/Android）走通全链路；运行只读 `/swarm` 体检（Hydrogen 任 `@verifier`）；录入真实朋友名单并分发账号！
