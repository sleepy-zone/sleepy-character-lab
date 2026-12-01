# SleepyZone Character Lab — 设计文档

- 状态：v7.1 — 角色卡 + 发型 / 服装 / 姿势素材库
- 日期：2026-12-02
- 目标运行环境：DeepSeek Harness `0.2.2-rc.5`（Desktop profile）
- 插件目录：`/Users/zhaojizong/Developer/creation/sleepy-character-lab`
- 面板 ID：`character-lab`
- 侧边栏：`角色实验室` / `Character Lab`

---

## 1. 定位

> 给角色设计者用的本地生产工具：做一张初始角色卡，也把参考图里的发型、服装和姿势拆成可复用素材。

两个页面：

- **角色卡**：参考图（必填）+ 基本信息（选填）→ 固定版式角色卡。
- **素材库**：参考图（上传或 URL）→ 解析发型 / 服装 / 姿势 → 各生成一张白底素材图 → 入库。

素材库的产出是普通文件夹：`index.json` + 图片，其他项目可以直接读取，不依赖插件运行时。

### 已确认的产品决定

- 中文优先
- 角色卡：参考图必填，基本信息不强制
- 素材库：三类一起解析，可勾选入库类型
- 新图统一白底素材图：
  - 服装 → 隐形人台
  - 发型 → 无面人台头
  - 姿势 → 灰色关节人偶
- 素材库存 `~/Documents/character-lab/library/`
- 每个类型一份 `index.json`，图片相对 `library/` 存放
- 使用本机 Codex CLI：视觉解析 + 图片生成
- 只支持成年角色；不生成裸露、性化内容
- 参考图不复制品牌标志、文字和原人物身份

### 不做什么

- 不做换装合成、搭配预览、角色卡批量生成
- 不做云端同步、账号、付费
- 不做第三方素材抓取站
- 不做云端图片 API、ComfyUI 适配
- 不做独立站点发布（站点可以读库）

---

## 2. 用户流程

### 2.1 角色卡

```text
打开侧边栏「角色实验室」
→ 上传参考图（必填）
→ 填基本信息（全选填）
→ 点「生成角色卡」
→ 预览 / 复制 / 下载
```

### 2.2 素材库

```text
切到「素材库」
→ 上传参考图，或粘贴图片 URL 抓取
→ 勾选发型 / 服装 / 姿势
→ 点「解析参考图」
→ 校对名称、描述、prompt、结构化字段
→ 点「生成选中 N 项」
→ 三类白底素材图依次生成并入库
→ 在「素材库」子页浏览 / 搜索 / 查看 / 删除
```

一张参考图默认拆成三条。解析和每次出图都是单独请求，前端依次调用。

---

## 3. 界面与交互

### 3.1 页面结构

```text
SLEEPYZONE / CHARACTER LAB            已保存 · N CARDS / M ASSETS
角色卡 / 素材库                              [角色卡] [素材库]
──────────────────────────────────────────────────────────────
当前页面内容
```

- 顶部标签切换两个页面
- 角色卡页保持原来的两栏布局
- 素材库页有两个子页：`入库` / `素材库 N`

### 3.2 角色卡页

```text
┌────────────────────┐  ┌──────────────────────────────┐
│ 参考图    必填      │  │ 角色卡   [生成角色卡][复制][下载]│
│ 上传 / 预览 / 更换  │  │                              │
├────────────────────┤  │        4:3 角色卡预览         │
│ 基本信息   选填      │  │                              │
│ 8 个字段 + 补充要求  │  └──────────────────────────────┘
└────────────────────┘  最近生成
```

- 生成按钮在结果面板标题栏，短窗口下不用滚到底部
- 最近生成最多 12 张

### 3.3 素材库 · 入库

```text
┌────────────────────┐  ┌──────────────────────────────┐
│ 参考图    必填      │  │ 解析结果     [生成选中 N 项]  │
│ 上传 / URL / 更换   │  │ ┌────────┐ ┌────────┐        │
├────────────────────┤  │ │ 发型   │ │ 服装   │        │
│ 入库类型            │  │ │ 表单   │ │ 表单   │        │
│ ☑ 发型 ☑ 服装 ☑ 姿势│  │ └────────┘ └────────┘        │
│ [解析参考图]        │  │ ┌────────┐                   │
└────────────────────┘  │ │ 姿势   │                   │
                        │ └────────┘                   │
                        └──────────────────────────────┘
```

- 参考图支持文件上传和 URL 抓取
- 解析后每类变成可编辑表单：中文名、英文名、描述、prompt、标签、结构化字段
- 单类可单独「生成素材图」；也可以「生成选中 N 项」按顺序生成
- 已生成的一类显示白底图和标签，可「查看」详情
- 生成失败显示错误，可重试

### 3.4 素材库 · 库

- 类型筛选：全部 / 发型 / 服装 / 姿势
- 搜索名称、描述、标签、prompt
- 卡片网格：3:4 图片、名称、类型、标签
- 详情弹窗：大图、描述、字段、prompt、复制图片、复制 prompt、删除
- 「复制路径」复制库目录
- 空库提示去入库

### 3.5 状态

| 状态 | 表现 |
| --- | --- |
| 未上传参考图 | 虚线拖拽区；解析按钮禁用 |
| 解析中 | 按钮显示「解析中…」；字段禁用 |
| 解析完成 | 三类表单出现，默认全选 |
| 生成中 | 对应卡片「生成中…」；其他生成按钮禁用 |
| 已入库 | 卡片显示图片和标签；顶部「已全部入库」 |
| 生成失败 | 卡片显示错误；按钮变「重试」 |
| 库为空 | 空状态 + 「去入库」 |

---

## 4. 数据模型

### 4.1 角色卡库

`library.json`（`schemaVersion: 2`）：

```ts
interface Library {
  schemaVersion: 2
  draft: { profile: Profile; notes: string; referenceImageId: string | null }
  cards: Card[]
}

interface Card {
  id: string
  imageId: string
  prompt: string
  profile: Profile
  referenceImageId: string | null
  width: number
  height: number
  createdAt: string
}

interface Profile {
  name: string
  gender: string
  age: string
  region: string
  height: string
  occupation: string
  hobbies: string
  personality: string
}
```

### 4.2 素材库

`library/<type>/index.json`（`schemaVersion: 1`）：

```ts
type AssetType = 'hair' | 'outfit' | 'pose'

interface AssetIndex {
  schemaVersion: 1
  type: AssetType
  updatedAt: string
  items: AssetEntry[]
}

interface AssetEntry {
  id: string
  type: AssetType
  name: string
  nameEn: string
  desc: string
  prompt: string
  tags: string[]
  fields: HairFields | OutfitFields | PoseFields
  image: string          // 相对 library/
  thumb: string          // 相对 library/；列表缩略图
  width: number
  height: number
  source: { image: string; url: string }
  createdAt: string
  updatedAt: string
}

interface HairFields {
  length: string
  bangs: string
  texture: string
  color: string
  styling: string
}

interface OutfitFields {
  silhouette: string
  pieces: string[]
  layers: string[]
  fabrics: string[]
  details: string[]
  palette: string[]
}

interface PoseFields {
  pose: string
  camera: string
  framing: string
  mood: string
}
```

`library/index.json` 汇总：

```json
{
  "schemaVersion": 1,
  "updatedAt": "...",
  "types": {
    "hair": { "index": "hair/index.json", "count": 0 },
    "outfit": { "index": "outfit/index.json", "count": 0 },
    "pose": { "index": "pose/index.json", "count": 0 }
  }
}
```

### 4.3 原则

- 所有素材图是白底展示图，不含原人物身份、背景、文字
- `image` / `source.image` 都相对 `library/`，方便其他项目整体搬走
- `source` 只做追溯，不参与展示
- 一类素材一条记录；一张参考图可产出多条
- 图片文件按实际格式保存（PNG / JPG / WebP）

---

## 5. Host API

前缀：`/plugin/sleepy-character-lab/api`

### 5.1 角色卡

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / PUT | `/library` | 读取 / 保存角色卡草稿和卡 |
| GET / PUT / DELETE | `/image/:id` | 角色卡和角色参考图 |
| POST | `/generate` | `{ prompt, referenceImageId }` → 图片二进制 |
| GET | `/prompts.js` | 浏览器动态导入的提示词模块 |
| GET | `/health` | 运行状态 |

### 5.2 素材库

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/assets` | 三类索引 + 库目录 |
| GET | `/assets/info` | 库目录 + 数量 |
| GET / PUT / DELETE | `/assets/reference/:id` | 素材参考图 |
| POST | `/assets/fetch` | `{ url }` 抓取网络图片 |
| POST | `/assets/analyze` | `{ referenceImageId }` → 三类解析 |
| POST | `/assets/generate` | `{ type, referenceImageId, asset, sourceUrl }` → 生成并入库 |
| GET | `/assets/:type/image/:id` | 读素材图 |
| GET / PUT | `/assets/:type/thumb/:id` | 读 / 写列表缩略图 |
| GET / DELETE | `/assets/:type/:id` | 读 / 删单条素材 |

约束：

- `/generate`、`/assets/generate`、`/assets/analyze` 各自单任务，忙时返回 409
- 参考图 25 MB 上限；提示词 6000 字符
- 全部请求走 `connection.admit` 同源认证
- 失败返回 JSON `{ error: { code, message, detail? } }`

---

## 6. 本地存储

```text
~/Documents/character-lab/
  library.json                 # 角色卡草稿 + 卡列表
  images/
    img_xxx.png
  library/                     # 素材库
    index.json
    README.md
    hair/index.json
    hair/images/
    hair/thumbs/
    outfit/index.json
    outfit/images/
    outfit/thumbs/
    pose/index.json
    pose/images/
    pose/thumbs/
    _sources/
      ref_xxx.png
```

- `SCL_LIBRARY_DIR` 可覆盖根目录
- 写入使用临时文件 + rename
- 素材库首次访问时自动建目录、README 和汇总索引
- 图片按文件头嗅探格式，按真实扩展名返回 MIME
- 入库后由浏览器生成 460px WebP 缩略图，列表用缩略图，详情用原图
- `_sources` 保留参考图，方便追溯和重跑；不参与展示

---

## 7. 提示词

### 7.1 角色卡

`buildCardPrompt(profile, notes)`：

```text
任务 + 参考图优先级
+ 角色资料
+ 参考图一致性规则
+ 性别选角段落
+ 妆发与神情
+ 固定初始服装
+ 固定 4:3 版式
+ 用光
+ 补充要求
```

### 7.2 素材解析

`buildAssetAnalysisPrompt()` + `assets.schema.json`：

- 用 Codex 视觉能力读参考图
- 忽略身高尺、文字、边框、水印
- 只分析主体人物
- 输出 `hair` / `outfit` / `pose` 三块：
  - `name`、`nameEn`、`desc`、`prompt`、`tags`
  - `fields`：按类型的结构化字段
- 中性、非性化；不编造品牌、材质或看不见的细节

### 7.3 素材图

`buildAssetImagePrompt(type, asset)`：

- 发型：无面人台头，四分之三正面
- 服装：隐形人台，正面全身
- 姿势：灰色关节人偶，全身
- 统一 3:4、暖白无缝背景、柔和棚拍光
- 不复制原人物、背景、文字、排版、身高尺和边框
- 不出现文字、水印、logo、品牌标志

`buildAssetCodexInstruction(type, prompt)` 要求 Codex 只调用一次图片生成工具，只返回图片绝对路径。

---

## 8. Codex 调用

### 8.1 图片生成

```text
codex exec -m gpt-6-sol
  -c model_reasoning_effort="low"
  --skip-git-repo-check --ephemeral -s read-only
  -C <tmp> -i <reference> -- <instruction>
```

- 从输出路径或 `~/.codex/generated_images` 找最新图片
- 240 秒超时；失败返回尾部输出
- 角色卡和素材图共用 `generateImageBytes`

### 8.2 视觉解析

```text
codex exec -m gpt-6-sol
  -c model_reasoning_effort="low"
  --skip-git-repo-check --ephemeral -s read-only
  -C <tmp> -i <reference>
  --output-schema <tmp>/assets.schema.json
  -o <tmp>/analysis.json
  -- <analysis prompt>
```

- Schema 在运行时复制到临时目录，兼容打包后的 asar
- 输出 JSON 解析失败时尝试截取 `{...}`，仍失败返回 502
- 180 秒超时

### 8.3 网络参考图

- `POST /assets/fetch` 只允许 `http/https`
- 20 秒超时、25 MB 上限
- 先看 content-type，最终按文件头嗅探
- 返回最终 URL 和保存后的参考图 id

---

## 9. 视觉

- 继承 DSH 主题 token
- 等宽字体用于品牌行、状态、小标签
- 细边框、低对比、暖白卡面
- 素材库卡片使用 3:4 图片；详情用大图 + 右侧资料
- 窄窗口：单列；弹窗单列

---

## 10. 验收标准

已验证：

- 角色卡页和素材库页可通过顶部标签切换
- 角色卡旧 v1 数据自动迁移；2 张旧卡保留
- 素材库解析一张全身参考图，得到发型 / 服装 / 姿势三条
- 三类分别生成白底素材图：
  - 发型：无面人台头
  - 服装：隐形人台
  - 姿势：灰色关节人偶
- 三类自动入库，生成 `index.json`、图片和 460px WebP 缩略图，图片尺寸 1086×1448 写入
- 素材库网格、详情、复制 prompt、删除、缩略图加载可用；筛选和搜索已实现
- 删除素材会删除图片和缩略图，保留来源参考图
- 网络 URL 抓取参考图可用，返回 image/png
- 不带参考图的角色卡生成、素材解析和素材生成请求返回 400
- 素材库路径可复制；`library/README.md` 说明格式

尚未验证：

- 暗色主题下的素材库和详情弹窗
- 100 张以上素材的网格性能（已有 460px 缩略图）
- 真实照片参考图的解析质量（测试用生成图裁切）
- 复杂服装/多人参考图的解析稳定性
- 素材库条目编辑（当前不支持入库后改元数据，需删除后重做）

---

## 11. 已知限制与后续

- 一次只解析一张参考图
- 默认三类一起解析；不能只解析某类（可以只生成某类）
- 缩略图在浏览器生成；生成失败时列表会退回原图
- 入库后不能改名称/描述/prompt；只能删除重做
- 参考图保存在 `_sources/`，不会自动清理
- 姿势灰模仍可能带有参考图的体型特征；已要求中性，但不保证完全无性别特征
- 后续优先：条目编辑、批量入库、库导出 data.js、库同步

---

## 12. 代码入口

| 文件 | 职责 |
| --- | --- |
| `index.js` | Host：角色卡库、素材库、图片、Codex 图片生成与视觉解析、同源 API |
| `client.js` | 浏览器：侧边栏 / 主面板、角色卡页、素材库入库页和库页 |
| `prompts.js` | 角色卡提示词、素材解析/出图提示词、类型与字段定义 |
| `assets.schema.json` | Codex 视觉解析的输出 JSON Schema |
| `locale/*.json` | 插件标题与详情描述 |
| `docs/DETAIL.md` | 插件详情页 |
| `docs/DESIGN.md` | 本文档 |
