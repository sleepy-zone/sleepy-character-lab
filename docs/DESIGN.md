# SleepyZone Character Studio — 设计文档

- 状态：v8.6 — 角色列表 + 两步创建（多参考图、三种卡面模板）+ 素材库 + 角色图
- 日期：2026-12-02
- 目标运行环境：DeepSeek Harness `0.2.2-rc.5`（Desktop profile）
- 插件目录：仓库根目录
- 面板 ID：`character-lab`
- 侧边栏：`角色工坊` / `Character Studio`

---

## 1. 定位

> 管理角色、生成角色卡，并把参考图拆成可复用的发型 / 服装 / 鞋履 / 姿势素材。

三个页面：

- **角色卡**：角色列表；新建角色分两步（参考图 → 基本信息 + 生成）；支持 Codex 生成参考图和基本信息补全。
- **素材库**：参考图（上传、粘贴或 URL）→ 解析四类（发型 / 服装 / 鞋履 / 姿势）→ 生成白底素材图 → 入库；服装素材包含套装鞋履，鞋履另存一份用于替换。
- **角色图**：选角色卡或上传图片，配上素材和其他信息，生成一张新的角色图。

### 已确认的产品决定

- 中文优先
- 角色列表是角色卡页的默认视图
- 创建角色是两步流程：参考图 → 基本信息与生成
- 参考图三种来源：上传（含粘贴）/ Codex 生成 / 本地路径
- 基本信息支持 Codex 补全，姓名按地区文化生成
- 一个角色一张当前角色卡；重新生成替换旧卡；参考图可多张；卡记录保存模板
- 卡面模板：经典设定表（4:3）/ 灰棚四格（3:2）/ 白底六格（16:9）；三套统一使用经典卡面服装（素色运动内衣 + 平角短裤，赤足），服装选择后续再做
- 素材库：发型 / 服装 / 鞋履 / 姿势四类，白底素材图；服装素材保留整套造型的鞋履，鞋履另存一份用于替换；一次解析可放多张同一角色参考图
- 素材库存 `~/Documents/character-lab/library/`
- 使用本机 Codex CLI：文本、视觉解析和图片生成
- 只支持成年角色；不生成裸露、性化内容

### 不做什么

- 不做自由换装编辑器、批量出图、云同步、账号或付费
- 不做云端同步、账号、付费
- 不做云图片 API、ComfyUI
- 不做第三方素材站
- 不做独立站点发布（站点可以读库）

---

## 2. 用户流程

### 2.1 角色列表

```text
打开「角色工坊」
→ 角色列表（封面、姓名、年龄 / 地区 / 职业、草稿状态）
→ 搜索 / 新建 / 打开 / 删除
```

### 2.2 新建角色

```text
新建角色
→ 第 1 步：参考图
   上传 / Codex 生成（角色提示词）/ 本地路径
→ 第 2 步：基本信息
   填字段，或点「Codex 补全」补空字段
   姓名按地区生成（日本 → 日式姓名）
→ 生成角色卡
→ 回到列表
```

### 2.3 编辑已有角色

- 有参考图或已有卡：直接打开到第 2 步
- 没有参考图：仍可看卡、改资料、补全信息；设置参考图后才能重新生成
- 重新生成替换旧卡

### 2.4 角色图

```text
切到「角色图」
→ 选择角色卡，或上传一张自己的图片（都可不选）
→ 发型 / 服装 / 鞋履 / 姿势各选一个素材（只选一个也可以；服装自带鞋履，默认不选鞋）
→ 填写其他信息（场景、光线、表情、风格）
→ 生成角色图
→ 预览 / 复制 / 下载 / 回看最近生成
```

### 2.5 素材库

```text
切到「素材库」
→ 上传参考图或粘贴图片 URL
→ 勾选发型 / 服装 / 鞋履 / 姿势
→ 解析参考图
→ 校对名称、描述、prompt、字段
→ 生成选中 N 项
→ 四类白底素材图依次入库
```

---

## 3. 界面与交互

### 3.1 页面结构

```text
SLEEPYZONE / CHARACTER STUDIO    已保存 · N CHARACTERS / M ASSETS / K RENDERS
角色 / 角色卡 / 素材库 / 角色图        [角色卡] [素材库] [角色图]
──────────────────────────────────────────────────────────────
当前页面内容
```

- 顶部标签切换角色卡、素材库和角色图
- 角色卡页内部：列表 ↔ 编辑器，编辑器分两步
- 素材库页内部：入库 / 素材库

### 3.2 角色列表

- 卡片网格：4:3 封面、姓名、年龄 · 地区 · 职业
- 草稿显示「草稿 · 未生成角色卡」
- 搜索姓名、地区、职业
- 新建角色按钮
- 每张卡有删除按钮，二次确认

### 3.3 编辑器 · 第 1 步 参考图

第一步是左右两栏：左侧选择来源，右侧展示参考图；顶部有步骤条和明确的
「← 返回列表 / 下一步：基本信息 →」按钮。

```text
← 角色列表
角色名
[01 参考图] — [02 基本信息]
[参考图已设置]          [← 返回列表] [下一步：基本信息 →]

┌────────────────────┐  ┌──────────────────────┐
│ 参考图来源   必填    │  │ 参考图      已设置     │
│ [上传][Codex生成]   │  │                      │
│ [本地路径]          │  │      参考图大图       │
│ 对应输入 / 提示词    │  │                      │
│                    │  │ 来源 / 移除参考图      │
└────────────────────┘  └──────────────────────┘
```

没有参考图时，右侧显示占位说明；设置后显示大图和来源。

- **上传**：拖拽或文件选择，写入本地库
- **Codex 生成**：角色提示词 textarea + 生成按钮；结果作为参考图
- **本地路径**：绝对路径 / `~/...` / `file://`，Host 读取并复制入库
- 已设置参考图时显示预览和「下一步：基本信息」
- 右侧显示当前卡（若已有）或参考图要求

### 3.4 编辑器 · 第 2 步 基本信息 + 生成

- 参考图摘要：小图、来源（本地上传 / Codex 生成 / 本地路径）、参考图提示词、更换
- 基本信息：8 个字段 + 补充要求；「Codex 补全」只填空字段
- 补全由 Codex 完成：把第一步提示词和参考图作为背景知识，结合已填字段生成
- 角色卡：模板选择（经典设定表 / 灰棚四格 / 白底六格），每项带版式示意，悬停放大预览；生成按钮、当前卡、复制、下载
- 顶部「← 上一步：参考图 / 生成角色卡 →」
- 没有参考图时生成按钮禁用，但资料仍可编辑和补全
- 生成中禁用字段、参考图更换和步骤切换

### 3.5 素材库

- 入库页：参考图、类型勾选、解析、四类表单、生成
- 服装表单生成隐形人台图，包含整套造型的鞋履和配饰；鞋履表单生成一对鞋的产品图，不出现真人腿脚
- 鞋履不自动关联到服装；服装素材本身就是完整套装，鞋履只是可选替换件
- 多参考图：第一张是主参考，姿势以主参考为准；其他图只辅助确认细节，可点「设为主参考」调整
- 库页：类型筛选、搜索、卡片网格、详情、删除
- 缩略图 460px WebP；详情用原图

### 3.6 角色图

- 左栏：
  - 角色参考：选择角色卡 / 上传图片；当前参考和清除
  - 素材：发型 / 服装 / 鞋履 / 姿势四组缩略图，各选一个；只选一个也可以
- 每组最多显示两行（100px 行高），超过两行在组内纵向滚动，避免素材增长撑高页面
  - 默认不选鞋：选服装即可，服装素材本身包含鞋履
  - 如果额外选了鞋履，生成时用所选鞋替换套装自带的鞋；换鞋只影响本次角色图，不写回服装
  - 其他信息：textarea
- 右栏：角色图预览、生成按钮、复制 / 下载、最近生成
- 角色卡和素材都不是必选；都不选只填其他信息也能生成
- 没有服装素材时默认日常服装，不沿用运动内衣；没有服装和鞋履资料时默认日常鞋，不赤足

### 3.7 状态

| 状态 | 表现 |
| --- | --- |
| 无角色 | 空状态 + 新建角色 |
| 草稿角色 | 列表标记「草稿」 |
| 上传 / 生成参考图 | 对应按钮显示进行中 |
| 参考图已设置 | 预览 + 下一步 |
| 补全中 | 按钮「补全中…」，字段禁用 |
| 生成角色卡 | 预览区 `GENERATING`，字段禁用 |
| 保存中 / 已保存 / 保存失败 | 顶栏状态 |

---

## 4. 数据模型

### 4.1 角色卡库

`library.json`（`schemaVersion: 3`）：

```ts
interface Library {
  schemaVersion: 3
  characters: Character[]
  renders: Render[]
  updatedAt: string
}

interface Render {
  id: string
  imageId: string
  prompt: string
  characterId: string | null
  characterName: string
  sourceType: 'character' | 'upload' | 'none'
  referenceImageId: string | null
  assetIds: string[]
  assetLabels: string[]
  notes: string
  width: number
  height: number
  createdAt: string
}

interface Character {
  schemaVersion: 3
  id: string
  profile: Profile
  notes: string
  referenceImageId: string | null
  referenceImageIds: string[]
  referenceSource: 'upload' | 'generated' | 'path' | null
  referencePrompt: string
  card: Card | null
  createdAt: string
  updatedAt: string
}

interface Card {
  imageId: string
  prompt: string
  template: 'classic' | 'studio' | 'lineup'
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

- 一个角色一张当前卡；重新生成替换
- 参考图和卡图都在 `images/`，`images/` 由角色和素材共享
- 删除角色时删除其参考图和卡图（被其他角色引用的除外）
- `referenceSource` 决定“更换参考图”时展示的来源

### 4.2 v1 / v2 迁移

- v1：角色库 + 每角色一张卡 → v2（draft + 全局卡列表）
- v2：每张卡变成一个角色；原 `draft` 若名字不与卡角色重复，变成一个无卡角色
- v1 → v2 → v3 链式迁移；读取时迁移，下一次自动保存写回

### 4.3 素材库

`library/<type>/index.json`（`schemaVersion: 1`）：

```ts
interface AssetIndex {
  schemaVersion: 1
  type: 'hair' | 'outfit' | 'shoe' | 'pose'
  updatedAt: string
  items: AssetEntry[]
}

interface AssetEntry {
  id: string
  type: 'hair' | 'outfit' | 'shoe' | 'pose'
  name: string
  nameEn: string
  desc: string
  prompt: string
  tags: string[]
  fields: Record<string, string | string[]>
  image: string
  thumb: string
  width: number
  height: number
  source: { image: string; images: string[]; url: string }
  createdAt: string
  updatedAt: string
}
```

- `image` / `thumb` / `source.image` / `source.images` 相对 `library/`
- 发型字段：length / bangs / texture / color / styling
- 服装字段：silhouette / pieces / layers / fabrics / details / palette
- 鞋履字段：style / toe / heel / material / color / details
- 姿势字段：pose / camera / framing / mood

---

## 5. Host API

前缀：`/plugin/sleepy-character-lab/api`

### 5.1 角色卡

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / PUT | `/library` | v3 角色库；读取时迁移 v1 / v2 |
| GET / PUT / DELETE | `/image/:id` | 卡图 / 参考图 |
| POST | `/profile/complete` | `{ profile, referencePrompt, referenceImageIds }` → Codex 补全空字段 |
| POST | `/reference/generate` | `{ prompt }` → Codex 生成参考图 |
| POST | `/reference/import` | `{ path }` → 本地图片入库 |
| POST | `/generate` | `{ prompt, referenceImageIds }` → 角色卡 |
| POST | `/render` | `{ prompt, referenceImageId? }` → 角色图（参考图可选） |
| GET | `/prompts.js` | 浏览器动态导入 |
| GET | `/health` | 运行状态 |

### 5.2 素材库

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/assets` | 四类索引 + 库目录 |
| GET | `/assets/info` | 库目录 + 数量 |
| GET / PUT / DELETE | `/assets/reference/:id` | 素材参考图 |
| POST | `/assets/fetch` | `{ url }` 抓取网络图片 |
| POST | `/assets/analyze` | `{ referenceImageIds }` → 四类解析（含鞋履） |
| POST | `/assets/generate` | `{ type, referenceImageIds, asset, sourceUrl }`；`type` 含 shoe |
| GET / PUT | `/assets/:type/thumb/:id` | 列表缩略图 |
| GET | `/assets/:type/image/:id` | 素材图 |
| GET / DELETE | `/assets/:type/:id` | 单条素材 |

约束：

- `/profile/complete`、`/reference/generate`、`/assets/analyze`、`/assets/generate`、`/generate` 各自单任务，忙时 409
- 图片 25 MB 上限；提示词 6000 字符
- 全部请求走 `connection.admit` 同源认证

---

## 6. 本地存储

```text
~/Documents/character-lab/
  library.json                 # v3 角色库
  images/                      # 角色卡、参考图
  library/
    index.json
    README.md
    hair/index.json
    hair/images/
    hair/thumbs/
    outfit/...
    pose/...
    _sources/                  # 素材参考图
```

- `libraryDir` 插件配置可覆盖根目录（`SCL_LIBRARY_DIR` 仅开发回退）
- 写入使用临时文件 + rename
- 素材库首次访问时自动建目录、README 和汇总索引
- 图片按文件头嗅探格式，按真实扩展名返回 MIME
- 入库后浏览器生成 460px WebP 缩略图

---

## 7. 提示词

### 7.1 角色卡

`buildCardPrompt(profile, notes, template)`：

- classic：4:3 游戏设定表，档案栏 + 三视图 + 细节
- studio：3:2 浅灰棚拍，左侧大特写 + 右侧三个全身竖幅（正/侧/背）；统一使用经典卡面服装
- lineup：16:9 白底，左三格全身（正/侧/背）+ 右三格头部（正/四分之三/背面）；统一使用经典卡面服装
- 三者都从参考图保持同一张脸、骨相、肤色、发型、身高和体型；新模板不出现文字/标题/身高尺/边框



### 7.2 参考图生成

`buildReferencePrompt(userPrompt)`：

- 一位原创成年角色，正面全身，自然站姿
- 浅灰 / 米白无缝背景，柔和棚拍光，真实摄影质感
- 简洁中性服装，不暴露、不性化
- 不要文字、水印、logo、边框、拼图、多视图、卡面排版
- 用户提示词作为角色设定

`buildReferenceCodexInstruction(prompt)`：无参考图附件，只调用一次图片生成工具。

### 7.3 基本信息补全

`buildProfileCompletePrompt(profile, referencePrompt)` + `profile.schema.json`：

- Codex 生成；Host 只保留用户已填字段，不做随机填充
- 第一步的参考图提示词作为背景知识；如果带参考图，也作为视觉线索
- 只补空字段，不覆盖已有值
- `name` 与 `region` 文化匹配：日本 → 日式姓名；成都/中国 → 中文；巴黎/法国 → 法文；纽约/美国 → 英文
- 成年（18–60）；身高与性别/年龄/地区协调
- 职业、爱好、性格与整体设定一致
- 输出 JSON

Host 只把“当前为空且结果非空”的字段合并回去。

### 7.4 角色图

`buildRenderPrompt({ hasReference, character, assets, notes })`：

- 新图不是角色卡；3:4、单人、全身或七分身
- 有参考：保持同一张脸、肤色、身高、体型，不复制排版 / 文字 / 背景 / 服装
- 有角色资料：带上姓名、年龄、地区、身高、职业、性格
- 素材：发型 / 服装（含鞋履）/ 鞋履 / 姿势的 desc + prompt
- 默认不选鞋：服装资料保留自带的鞋；如果选了鞋，提示词明确“用这双鞋替换服装自带的鞋”，服装不变
- 没有服装素材时默认日常服装，不沿用运动内衣；没有服装和鞋履资料时默认日常鞋，不赤足
- 其他信息作为场景 / 光线 / 风格
- 明确排除文字、水印、卡面排版、第二个人

`buildRenderCodexInstruction(prompt)`：附件存在时保身份，不存在时创建原创成年角色；成年、完整着装、非性化。

### 7.5 素材

- 解析：`buildAssetAnalysisPrompt` + `assets.schema.json`；四类，忽略工牌、挂绳、工作牌、平板、书、手机、杯子、包和手持道具，姿势只描述身体姿态
- 服装和鞋履在参考图里是一体的：服装的 desc / prompt / fields 和服装素材图都包含整套造型的鞋履；鞋履另外单列一份，用于替换
- 素材图：`buildAssetImagePrompt`（发型无面人台、服装隐形人台含鞋、鞋履一对鞋产品图、姿势灰色人偶）；姿势只用第一张主参考，其他类型可综合多张；最终检查明确排除上述道具
- 外层：`buildAssetCodexInstruction` 再次排除手持物品

---

## 8. Codex 调用

### 8.1 图片生成（有 / 无参考图）

```text
codex exec -m gpt-6-sol
  -c model_reasoning_effort="low"
  --skip-git-repo-check --ephemeral -s read-only
  -C <tmp> [-i <reference>] -- <instruction>
```

- 角色卡、素材图始终带参考图
- Codex 参考图不带附件
- 从输出路径或 `~/.codex/generated_images` 找最新图片
- 240 秒超时

### 8.2 文本 / 视觉 JSON 解析

```text
codex exec -m gpt-6-sol
  -c model_reasoning_effort="low"
  --skip-git-repo-check --ephemeral -s read-only
  -C <tmp> [-i <reference>]
  --output-schema <tmp>/<schema>.json
  -o <tmp>/result.json
  -- <prompt>
```

- 基本信息补全：`profile.schema.json`，120 秒
- 素材解析：`assets.schema.json`，180 秒；多张参考图一起作为 `-i`
- Schema 运行时复制到临时目录，兼容打包

---

## 9. 视觉

- 继承 DSH 主题 token
- 角色列表用 4:3 封面；素材库用 3:4 卡片
- 编辑器两步：步骤胶囊 + 两栏工作台
- 等宽字体用于品牌行、状态、小标签
- 窄窗口：单栏；弹窗单列

---

## 10. 验收

已验证：

- 旧 v2 角色库自动迁移成 2 个角色，旧卡保留
- 角色列表显示 2 个角色，可搜索、新建、打开、删除
- 新建角色第 1 步：
  - 上传参考图可用
  - Codex 生成参考图可用（输入角色提示词）
  - 本地路径导入可用（`/tmp/...`）
- 第 2 步：
  - 只填地区「日本」+ 职业「摄影师」，Codex 补全生成日式姓名「佐藤美咲」，保留已填地区/职业
  - 第一步提示词「日本女性，28 岁，齐颈短发，摄影师……」，第二步全空后补全得到：佐藤美咲 / 28 岁 / 日本 / 162 cm / 人像与街头摄影师 / 摄影相关爱好
  - 补全字段：姓名、性别、年龄、地区、身高、职业、爱好、性格
  - 第一步左右两栏、图片在右；顶部「上一步 / 下一步」按钮可用
  - 生成角色卡成功，页眉使用补全后的资料
- 已有卡但没有参考图的角色：打开到第 2 步，可看卡、改资料；生成按钮在设置参考图前禁用
- 删除角色删除其参考图 / 卡图，旧卡角色仍保留
- 素材库原有 3 条用户素材仍可浏览，缩略图正常

- 新「角色图」tab：选择角色卡 + 红色礼服 + 侧身单腿站姿 + 夜景文字，生成一张全身红色礼服城市夜景图
- 角色卡模板：灰棚四格生成 1536×1024 灰底三视图 + 大特写；白底六格生成 1672×941 白底三视图 + 三个头部角度
- 上传图片作为参考、不选角色卡也能生成
- 生成的图不是角色卡，无卡面排版 / 多视图 / 文字
- 最近生成记录出现在 `library.json` 的 `renders`，删除角色图会删除图片文件
- 素材库新增鞋履后：同一参考图解析出独立鞋履；服装素材图和服装文字保留套装自带的鞋
- 角色图默认不选鞋；选服装即可生成，选鞋时用所选鞋替换套装自带的鞋
- 换鞋只影响当次角色图，不写回服装

- 多参考图：角色卡用 2 张参考图生成成功；素材库用 2 张解析出四类；素材库第一张主参考可切换

尚未验证：

- 暗色主题
- 很长的角色列表（100+）性能
- 同一角色多次重新生成后的卡替换（逻辑已实现）
- 真实照片参考图的生成质量
- 生成参考图的风格稳定性（测试中背景和服装与提示词有偏差）

---

## 11. 限制与后续

- 一个角色一张卡；没有卡历史
- 参考图必须重新设置才能重新生成；迁移来的旧角色默认没有参考图
- 删除角色会删除参考图和卡图，没有回收站
- 基本信息补全只补空字段；想重写已有字段要手动清空再补全
- Codex 参考图的构图/服装不保证完全遵循提示词
- 素材库一次最多 6 张同一角色参考图；默认四类（发型 / 服装 / 鞋履 / 姿势）
- 角色图没有缩略图，最近生成直接用原图
- 角色图最多展示最近 8 张，但记录不自动清理
- 入库后不能改素材元数据
- 鞋履替换只作用于当次角色图，不写回服装；下次还需要重新选鞋
- 后续优先：卡历史、参考图多张、批量入库、条目编辑

---

## 12. 代码入口

| 文件 | 职责 |
| --- | --- |
| `index.js` | Host：v3 角色库、参考图、补全、角色卡、素材库、Codex |
| `client.js` | 浏览器：角色列表、两步编辑器、素材库入库/库、错误边界 |
| `prompts.js` | 角色卡 / 参考图 / 补全 / 素材提示词和字段 |
| `profile.schema.json` | 基本信息补全输出 Schema |
| `assets.schema.json` | 素材解析输出 Schema |
| `docs/DETAIL.md` | 插件详情页 |
| `docs/DESIGN.md` | 本文档 |
