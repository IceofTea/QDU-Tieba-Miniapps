# 青大奇遇记 · 独立贴吧小应用

> 从金家岭到毕业典礼，把四年重开一遍。8–10 个学期、14 个专业、56 个结局的校园文字冒险，独立于青大导航单独上架。
>
> 产物：`dist/QDU-Adventure-Tieba.html`（约 411 KB）

---

## 一、应用信息

| 项目 | 建议填写 |
| --- | --- |
| 名称 | 青大奇遇记（5 字） |
| 简介 | 四年青大，56 种结局（11 字） |
| 类目 | 游戏 / 校园 / 文字冒险 |
| 图标 | `assets/icon-1024.png`，1:1，187 KB，≤300 KB |
| 海报 | `assets/poster-1200x1600.jpg`，3:4，156 KB，≤1 MB |
| 版本 | 1.0.0 |
| 分享图 | `https://iceoftea.github.io/QDU-Nav/adventure-icon.png` |

简介备选（均 ≤20 字）：

- 你的每个选择，都算数
- 青大四年，一次重开的机会
- 14 专业 56 结局，走完你的四年

---

## 二、功能清单

### 首页

- 深色海风首屏：品牌字样、「奇」字徽章、开始 / 继续一局
- 本周目概览：当前专业、学期进度、生活费、完成度
- 已解锁结局数（`x / 56`）与传说结局数
- 结局速览、三榜预览（结局图鉴 / 生活费结余 / 完成度）
- 云同步入口与最近一次成绩

### 图鉴

- 56 张结局卡，按「全部 / 毕业去向 / 校园彩蛋 / 错误结局 / 延长路线 / 传说」筛选
- 未解锁卡片保留剪影与提示，不剧透正文
- 点击已解锁卡片查看：结局称号、描述、专业、达成条件、关键经历
- 图鉴进度条与收集率，传说结局单独标记

### 榜单

- 三个子榜：`adventure-endings`（结局图鉴）、`adventure-money`（生活费结余）、`adventure-complete`（完成度）
- 复用公共社区 `wall_posts`，与青大导航版游戏榜数据互通
- 我的排名卡、刷新榜单、上榜说明
- 使用修改器的流程不写本地最佳、不提交任何榜单

### 我的

- 贴吧昵称与头像（端外显示「贴吧同学」）
- 本机存档、云同步状态、最近同步时间、手动同步
- 最佳成绩、游玩局数、图鉴完成度
- 分享应用、清空本机数据、关于与免责声明
- 端内「返回贴吧」（`closePage`）

### 游戏（全屏）

独立应用内嵌完整版游戏本体，进入后隐藏宿主 Tab，退出回到首页：

- **8–10 学期 × 4 事件**：多数专业 8 学期；临床医学五年制，大五上 / 大五下共 10 学期
- **14 个专业专属事件**：计算机 ChatGPT（2022-11-30）/ AI Agent（2025）/ Agent 落地（2026）三段真实时间线、ACM 与焦虑联动；临床大五轮转、夜班、家属谈话、考研、白大褂、春招、论文；纺织考研 / 考公；法学模拟法庭、经济银行、师范教师编、电气电网、材料电池、药学研发、音乐演出
- **56 个结局**：毕业去向 31 + 校园彩蛋 10 + 错误结局 7 + 延长路线 8
- **贴吧线**：开局可选「玩贴吧」，后续出现潜水、小吧、竞选吧主、组织删帖并保留合理吃瓜帖、吧友聚餐、学校绯闻；不玩则整条线不触发
- **延长路线**：保研 / 考研本校 / 学术之星 / 直博本校可继续研一至研三、博一至博三，每阶段结束都能选择继续或就此结局
- **结算页**：七轴雷达图（学业 / 社交 / 体力 / 心态 / 技能 / 阅历 / 焦虑）、专业年级、生活费结余、科研、关键经历、称号徽章、四年侧写与「写在离校前」
- **性别选择**：默认男生；选女生弹出固定提醒，不改变任何剧情、事件或结局
- **真实热点**：张雪峰 2026-03-24、大坑烧烤聚餐（-55 元）、考研报班 / 自习室、考公、秋招
- 自动存档 + 云同步，与青大导航版共用 `qdu_adv_detail_v1`，切换应用可续玩

---

## 三、与青大导航版的关系

| 项目 | 独立版 | 导航版 |
| --- | --- | --- |
| 入口 | 独立小应用，直接进入游戏 | 导航「游戏角」内的一个游戏 |
| 首页 | 独立深色海风宿主 | 导航浅蓝首页 |
| 游戏本体 | 同一份 IIFE（`window.QDUAdventureFull`） | 同一份 IIFE |
| 存档 | `qdu_adv_detail_v1` / `qdu_adv_detail_meta_v1` | 相同 |
| 云同步 | `nav_adventure` | 相同 |
| 榜单 | 三榜，`wall_posts` | 三榜，同一份数据 |
| 体积 | 约 411 KB | 导航整包约 1.14 MB |

结论：两个入口互为镜像，成绩与图鉴互通；独立版更适合只想玩奇遇记的用户，导航版保留一站式入口。

---

## 四、数据与存储

| 数据 | 来源 / 键 | 说明 |
| --- | --- | --- |
| 结局、专业、事件 | `QDU-Nav/src/data/adventureDetail*.js` | 构建时生成 JSON，注入 `window.__ADV_DATA__` |
| 游戏存档 | `localStorage.qdu_adv_detail_v1` | 学期、属性、事件、结局、延长路线 |
| 图鉴元数据 | `localStorage.qdu_adv_detail_meta_v1` | 已解锁结局、传说、局数 |
| 应用最佳 | `localStorage.qdu_adv_app_best_v1` | 本机三榜最佳 |
| 云同步缓存 | `localStorage.qdu_adv_app_cloud_v1` | 最近同步结果 |
| 云同步 | `saveUserData` / `queryUserData`，keyword `nav_adventure` | 超过 55 KB 时裁剪 log / seen / queue |
| 榜单 | Supabase `wall_posts` | `tag=nav-game-score`，`game=adventure-*` |

榜单分数口径：

- 结局图鉴：已解锁结局数（含传说）
- 生活费结余：结局时剩余生活费
- 完成度：`completion`（0–100）

贴吧原生榜 `addRankRecord` 分数：`completion * 1000 + endings * 100 + min(9999, money)`。

---

## 五、源码结构

```
qdu-adventure/
├── src/
│   ├── index.html          # 单文件模板与启动占位
│   ├── css/
│   │   ├── 01-game.css     # 游戏本体样式（由 QDU-Nav 构建同步）
│   │   └── 02-app.css      # 宿主深色海风主题
│   └── js/
│       ├── 01-game.js      # 游戏 IIFE（由 QDU-Nav 构建同步）
│       └── 02-app.js       # 路由、首页、图鉴、榜单、我的、桥接
├── assets/
│   ├── icon-1024.png       # 平台图标
│   └── poster-1200x1600.jpg# 平台竖版海报
├── design/
│   ├── icon.html           # 图标设计源文件（Playwright 截图）
│   └── poster.html         # 海报设计源文件（Playwright 截图）
├── dist/QDU-Adventure-Tieba.html
└── README.md
```

构建：

```bash
# 在 QDU-Tieba-Miniapps/ 根目录
node shared/build.mjs adventure
```

游戏本体更新后，先在 `QDU-Nav/` 执行：

```bash
npm run build:tieba
# 或 node scripts/build-tieba-game.mjs --build
```

脚本会自动把 `tieba-dist/qdu-adventure.js` 同步为 `qdu-adventure/src/js/01-game.js`、`qdu-nav.css` 同步为 `01-game.css`，并继续构建两个单文件。

重新生成素材：

```bash
# 用 Playwright 打开 design/icon.html 与 design/poster.html 截图
# 图标导出 1024×1024 PNG 后量化到 256 色，控制 ≤300 KB
# 海报导出 1200×1600 后转 JPEG quality 90，控制 ≤1 MB
```

---

## 六、贴吧能力使用

| 能力 | 用途 | 降级 |
| --- | --- | --- |
| `getUserInfo` | 昵称、头像、UID | 「贴吧同学」 |
| `saveUserData` / `queryUserData` | 存档、图鉴、最佳成绩 | localStorage |
| `addRankRecord` / `getRankList` / `getRankSelf` | 原生榜 | 本地最佳 |
| `share` | 分享结局 / 应用 | 复制文案 |
| `vibrate` | 选择、结算反馈 | 无 |
| `closePage` | 我的页「返回贴吧」 | 隐藏按钮 |

外部服务：

- 榜单：`https://ixbodzfubgluzjrqawuw.supabase.co/rest/v1/wall_posts`
- 分享图：`https://iceoftea.github.io/QDU-Nav/adventure-icon.png`

---

## 七、测试记录

- 构建：`node shared/build.mjs adventure` 通过，单文件 411 KB，JSON 11.6 KB
- 端外 Playwright（390×844）：
  - 首页渲染、4 个 Tab 切换、开始游戏挂载成功、配置页显示 `/ 56`
  - 返回首页、图鉴 56 张卡 + 5 个筛选 chip
  - 榜单 3 个 Tab、空榜与断网提示
  - 我的页 8 行设置、云同步状态
  - 0 pageerror
- 端内 mock：
  - `nav_adventure` 写入成功，长度 723 字节
  - `addRankRecord` 提交 1 次，分数 6060（完成度 46 × 1000 + 结局 2 × 100 + 结余 1860）
  - `wall_posts` 三榜各提交 1 次
  - `modUsed: true` 时榜单与社区提交均为 0
  - `share` 调用成功，分享标题 / 文案 / 图片参数正确
  - 我的页显示「已同步 · 刚刚」
- 全专业模拟（3360 局）0 异常，e2e-integrity 17/17，audit-refs 0/0

---

## 八、已知边界

- 游戏数值与文案以 `QDU-Nav` 主仓为准，独立版不单独维护剧情；
- 分享图依赖 GitHub Pages 外链，单文件内不内嵌图片；
- 榜单需要平台开启排行榜能力，未开启时静默降级为本地最佳；
- 云同步单条 `content` 上限 60 KB，超限自动裁剪 log / seen / queue；
- 结局判定与专业事件强绑定，修改存档可能导致结局不匹配；
- 使用修改器的流程设计为不计入榜单，避免破坏攀比公平；
- 非官方校园同人作品，故事纯属虚构。

---

## 九、更新清单

1. `QDU-Nav` 更新剧情 / 数值；
2. `cd QDU-Nav && npm run build:tieba`（或 `node scripts/build-tieba-game.mjs --build`）；
3. `cd QDU-Tieba-Miniapps && node shared/build.mjs adventure`；
4. 回归：首页、开始游戏、图鉴筛选、三榜、云同步、分享、修改器排除；
5. 开放平台创建新版本，上传 `dist/QDU-Adventure-Tieba.html`，填版本描述；
6. 更新本文件与 `CHANGELOG.md`。

---

*非官方校园同人作品 · 与青岛大学官方无关 · 故事纯属虚构*
