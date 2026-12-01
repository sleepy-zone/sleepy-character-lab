# SleepyZone Character Lab — 设计文档

- 状态：Draft v6.2 — 共享提示词模块 + 用户修订版角色卡 + 图片预览/复制 + 衍生库组合
- 日期：2026-11-30
- 目标运行环境：DeepSeek Harness `0.2.2-rc.5`（Desktop profile）
- 交付形态：DSH 插件 + 独立站点的内容源
- 当前阶段：直接进入角色页、完整模板库、Quick Start、本地库、Codex CLI 图片生成已实现；云 API / ComfyUI 未开始
- 已验证：npm 包安装 0.4.0、JS/JSON 语法、Codex CLI 实际出图、Host 生成路由返回 image/png、Host 本地库 API、Host 路由已注册（未认证返回 401）
- 未验证：端到端 Codex 生成按钮、图片回传 UI、模板页视觉、真实浏览器上传/导出交互（ego-browser 访问 GUI 需要重新认证）
- 已确认：中文优先；v1 带图片上传；工作名 SleepyZone Character Lab

---

## 1. 背景与决定

### 已确认的产品决策

- 主用户：AI 绘画爱好者，不限定
- 只做 A：Character Design System；不做 B
- 中文优先；英文后补
- 工作名：SleepyZone Character Lab
- 侧边栏短名：角色实验室 / Character Lab
- v1 带图片上传；图片存在本地
- v1 不在插件内生成图片；生成走外部工具
- 首发不强制 Demo；提供可选的纯文本结构示例

服装提示词库和 Mio 设计档案已因素材不可分发而下架。两者真正有价值的部分不是图片，而是：

- 把角色拆成“固定层 / 可变层”
- 把服装拆成轮廓、层次、面料、细节
- 把提示词拆成可替换的段落
- 用九宫格和规格板承载一套设计
- 用稳定的分类与检索降低使用成本

这些属于方法、结构和编辑判断，可以脱离原素材独立存在。

本项目选择此前的方向 **A：Character Design System**，不做 B（第三方素材策展/媒体）。

产品暂用母品牌 **SleepyZone**，工作名：

> **SleepyZone Character Lab**  
> 侧边栏短名：**Character Lab** / **角色实验室**

域名暂缓。未来独立站点与 DSH 插件共用同一套数据模型；插件负责“做系统”，站点负责“展示与发布”。

---

## 2. 产品主张

### 一句话

> 给 AI 绘画爱好者和角色设计者的角色一致性设计系统。

### 品牌承诺

> 同一张脸，换九套衣服，还是同一个人。

### 不做什么

- 不做第三方图片素材库
- 不做图片打包下载
- 不做第三方设计策展
- 不做“海量素材”的数量竞争
- v1 不接图像生成模型，不把用户数据上传到服务器
- 不复制旧站的视觉与文案

### 要做什么

- 让“固定”和“可变”变成可编辑的结构
- 让一套角色设计可以被复用、比较、导出
- 让提示词从“聊天记录”变成“可维护的资产”
- 让角色规格板成为可交付物

---

## 3. 目标用户

主用户：**AI 绘画爱好者**。

不限定，但优先覆盖：

1. 想做连续角色、换装、同人设定的 AI 绘师
2. 需要角色一致性的 VTuber / 内容创作者
3. 独立游戏与小型团队的角色概念设计
4. 想学习“如何拆角色”的初学者

v1 不服务：

- 需要多人协作的团队
- 需要云端同步的用户
- 需要版权素材库的用户
- 需要一键生成图片的用户

---

## 4. 系统模型

整个产品只有四层，加一个交付物。

### 4.1 Identity Lock / 身份锁定

定义“她是谁”，这些字段默认不可变：

- 脸型与五官
- 发型、发色、发长
- 体型
- 瞳色 / 肤色
- 标志性特征（痣、疤痕、耳饰、口头禅）
- 稳定配色

输出：一组 **Locked Traits**，提示词里必须原样保留。

### 4.2 Outfit Grammar / 服装语法

定义“她穿什么”，按结构拆：

- Silhouette：轮廓
- Layers：层次
- Fabric：面料
- Details：工艺与细节
- Palette：配色
- Accessories：配饰

一件衣服不是一段形容词，而是六个可替换字段。

### 4.3 Pose & Camera / 姿势与镜头

- Pose：姿势
- Camera：机位与焦段
- Framing：构图
- Mood：情绪

### 4.4 Render & Prompt / 渲染与提示词

- Style：画风
- Lighting：光线
- Model：适用模型
- Negative：负面提示词
- Prompt Template：提示词结构

### 4.5 交付物

> **一页式角色规格板 + 可复制提示词 + 九宫格设定页**

规格板是产品，不是附属品。

---

## 5. v1 范围

### 包含

- 侧边栏主入口：角色实验室
- 打开直接进入角色页，不再有设计系统首页
- Characters 页：角色列表、创建、编辑、删除
- Character 详情：
  - Identity
  - Outfits
  - Poses
  - Prompt
  - Export
- 图片上传：
  - 角色封面
  - 服装参考图
  - 姿势 / 镜头参考图
  - 通用参考图
- 图片本地存储（`~/Documents/character-lab/images/`）
- 图片压缩为 WebP，长边不超过 1600px
- 本地持久化：`library.json` 存元数据，`images/` 存图片，不使用 IndexedDB
- JSON 导入 / 导出
- 图片文件夹备份（`lab.json` + `images/`）
- Markdown 规格板导出
- 8 个生成范式模板（P0–P8）
- 15 个服装风格族模板
- 本机 Codex CLI 图片生成
- 中文 UI
- 亮 / 暗主题适配
- 空状态与可选的纯文本结构示例

### 不包含

- 登录、云同步、多人协作
- 云端图片 API（OpenAI / 即梦 / 通义万相等）
- ComfyUI 本地适配
- 第三方素材抓取或转载
- 独立站点发布按钮
- 付费、订阅、支付
- 自动抠图、自动打标、自动生成提示词

### 为什么先接 Codex CLI

- 本机已有 Codex CLI 和登录态，不需要再存 API Key
- 图像生成工具已经可用，先验证“提示词 → 图 → 回传 → 归档”的闭环
- 不在插件里选择供应商、算力或计费方式
- 云端 API 和 ComfyUI 保留为后续 provider，不在 v1 同时做

Codex 由用户本机运行，图像生成仍走其模型服务；插件只调用同源 Host 接口，不把角色数据上传到图床。使用 Codex 生成时，提示词会离开本机交由 Codex 的模型服务处理。

---

## 6. DSH 插件架构

### 6.1 形态

一个 **全局侧边栏面板**，不是 Chat 内部卡片，也不是独立路由或 iframe。

- 侧边栏 entry：`sidebar.panellist`
- 主区域 page：`main` keyed slot
- 两者共用同一个 `PANEL_ID = 'character-lab'`
- 由 `ctx.layout.selectPanel(PANEL_ID)` 控制内部跳转
- 页面由 React 组件渲染，继承 DSH 主题
- 不使用 iframe；不读写其他插件 DOM

### 6.2 包结构

```text
sleepy-character-lab/
  package.json
  cordis.patch.yml
  index.js                 # Host 半边，空 apply
  client.js                # 浏览器半边，slot 注册与页面
  locale/en.json
  locale/zh.json
  icon.svg
  docs/DETAIL.md           # 插件详情页
  docs/DESIGN.md           # 本文档
```

未来可把 `client.js` 拆成 `src/` 并由构建工具产出，但 v1 保持单文件、无构建步骤。

### 6.3 manifest 要点

```json
{
  "name": "@local/sleepy-character-lab",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./index.js",
    "./client": "./client.js",
    "./locale/*.json": "./locale/*.json",
    "./icon": "./icon.svg"
  },
  "files": [
    "index.js", "client.js", "cordis.patch.yml",
    "locale/*.json", "docs", "icon.svg"
  ],
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": {
      "platform": "web",
      "immediately": true,
      "inject": [
        "@deepseek-ai/dsh-client-ui-sidebar",
        "@deepseek-ai/dsh-client-ui-layout"
      ]
    }
  }
}
```

### 6.4 侧边栏注册

```js
const PANEL_ID = 'character-lab' as MainPanelId

ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
  name: 'sidebar.panellist',
  id: PANEL_ID,
  order: 20,
  label: () => t('panel'),
  locale: NS,
}, LabPanelIcon))
```

`LabPanelIcon` 只负责图标，侧边栏负责行、选中态、可访问名称和折叠后的 tooltip。

### 6.5 主面板注册

```js
ctx.slots.inject('main', function* () {
  yield ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    locale: NS,
  }, LabPage)
})
```

同一个 ID 必须同时存在于 `sidebar.panellist` 与 `main`。只注册侧边栏 entry、不注册 main，选择时会抛错。

### 6.6 Client context

```js
inject: ['slots', 'locale', 'layout']
```

- `slots`：注册 sidebar entry 和 main page
- `locale`：中英文案
- `layout`：页面内部的“打开 / 切换”按钮调用 `selectPanel`

### 6.7 Host 半边

`index.js`：

```js
export function apply() {}
```

v1 不需要 Host 服务、工具、数据库或远程 API。所有数据在浏览器本地。

### 6.8 主题与样式

- 只使用 DSH 的 `--dsw-alias-*` token
- 不写死品牌色到 UI 控件
- 品牌色只出现在 icon / artwork / 页面标题的字标
- 不引入 `@deepseek-ai/dsh-client-ui-primitives`
- 必要控件自己写，类名统一 `scl-` 前缀

### 6.9 为什么不选 Chat 卡片

角色系统需要大面积编辑、列表、规格板预览。Chat 卡片适合短信息和动作，不适合作为主工作台。全局侧边栏面板更接近“工具”，且不依赖某个 Session。

---

## 7. 信息架构与交互

### 7.1 侧边栏

```text
[icon] Character Lab
```

- 中文：角色实验室
- 英文：Character Lab
- 位置：Plugins 之后，Settings 之前
- 图标：衣架 + 3×3 网格的线性图标

### 7.2 主面板

```text
┌──────────────────────────────────────────────┐
│ SLEEPYZONE / CHARACTER LAB                   │
│ 同一张脸，换九套衣服，还是同一个人。          │
│                                              │
│ [Characters] [Templates]                     │
├──────────────────────────────────────────────┤
│ Characters                                   │
│ 角色卡 / 新建 / 导入                          │
└──────────────────────────────────────────────┘
```

### 7.3 页面

**Characters（默认）**
- 角色卡列表
- 新建 / 导入
- 空状态 CTA：创建第一个角色
- 不再有设计系统首页

**Characters**
- 角色卡片：名字、tagline、配色、服装数、姿势数
- 新建 / 导入
- 有图片时显示本地缩略图；没有图片时使用字母 + 色块占位
- 只显示用户自己上传的图片，不使用第三方素材

**Character 详情**
- 顶部：名字、tagline、状态、导出
- Tabs：
  - Identity
  - Outfits
  - Poses
  - Prompt
  - Export

**Templates**
- 角色模板
- 服装拆解模板
- 姿势/镜头模板
- v1 只提供空白模板，不做付费

### 7.4 首次使用

- 新建角色进入 3 步 Quick Start：身份 → 服装 → 镜头
- 身份页只显示最少必要字段；锁定项、授权、备注默认折叠
- 服装页用 15 个风格族卡片直接生成一套可编辑服装
- 镜头页用 5 个预设生成姿势，并自动套用 P1/P5/P2 范式
- 完成后直接打开图片页，可继续用 Codex 生成
- 也可以随时跳过引导进入完整编辑器

### 7.5 关键动作

| 动作 | 结果 |
| --- | --- |
| 新建角色 | 生成稳定 ID，写入本地 |
| 编辑字段 | 自动保存，显示 saved 状态 |
| 复制提示词 | 写入剪贴板，toast |
| 导出 JSON | 下载完整数据 |
| 导入 JSON | 校验 schema 后合并 |
| 导出规格板 | 下载 Markdown |
| 删除角色 | 二次确认，可撤销 5 秒 |

---

## 8. 数据模型

```ts
interface Character {
  schemaVersion: 1
  id: string
  name: string
  tagline: string
  status: 'draft' | 'active' | 'archived'
  identity: IdentityLock
  outfits: Outfit[]
  poses: Pose[]
  prompt: PromptProfile
  license: LicenseInfo
  images: ImageAsset[]
  notes: string
  createdAt: string
  updatedAt: string
}

interface IdentityLock {
  face: string
  hair: string
  body: string
  eyes: string
  skin: string
  palette: string[]
  signature: string[]
  lockedTraits: string[]
}

interface Outfit {
  id: string
  name: string
  silhouette: string
  layers: string[]
  fabrics: string[]
  details: string[]
  palette: string[]
  accessories: string[]
  promptFragment: string
}

interface Pose {
  id: string
  name: string
  pose: string
  camera: string
  framing: string
  mood: string
  promptFragment: string
}

interface PromptProfile {
  style: string
  lighting: string
  model: string
  negative: string
  template: string
}

interface LicenseInfo {
  type: 'original' | 'commissioned' | 'cc0' | 'other'
  note: string
}

interface ImageAsset {
  id: string
  characterId: string
  role: 'cover' | 'outfit' | 'pose' | 'reference'
  refId?: string              // outfit.id 或 pose.id
  name: string
  mime: 'image/webp' | 'image/png' | 'image/jpeg'
  width: number
  height: number
  createdAt: string
  source: 'upload' | 'generated'
  prompt?: string             // 生成时使用的提示词
  licenseNote?: string
}
```

### 8.1 原则

- 所有字段可编辑
- 数组字段每行一项，避免长字符串
- 图片文件放本地库 `images/`；`library.json` 只存 `ImageAsset` 元数据
- 一张图可挂到角色封面、某套服装或某个姿势
- `schemaVersion` 从 1 开始；迁移在读取时完成
- ID 使用稳定随机值，不用名字做键

---

## 9. 本地持久化

### 9.1 目录

```text
~/Documents/character-lab/
  library.json
  images/
    img_xxx.webp
```

- `library.json`：角色、设置、图片元数据
- `images/`：图片文件，按 `ImageAsset.id` 命名
- 可用 `SCL_LIBRARY_DIR` 覆盖目录
- 不使用 IndexedDB 作为运行时存储

### 9.2 读写

- 浏览器不能直接读任意 `file://`；通过同源 Host API 读写
- `GET /library` 读取元数据
- `PUT /library` 原子写入 `library.json`
- `PUT /image/<id>` 原子写入图片
- `GET /image/<id>` 读取图片
- `DELETE /image/<id>` 删除图片

### 9.3 旧数据迁移

- 如果本地库还不存在，但浏览器里有旧版 localStorage / IndexedDB 数据，首次加载会迁移一次
- 迁移只发生在空库；成功后以本地文件为准
- 迁移后不再向 IndexedDB 写入

### 9.4 备份

- 本地库本身就是完整数据
- JSON 导出只含元数据
- “备份文件夹”通过 File System Access API 复制 `lab.json` + `images/`
- 删除角色可撤销 5 秒；撤销期间不删图片文件

---

## 10. 提示词编译器

### 10.1 输出结构

```text
quality
+ identity lock
+ outfit silhouette / layers / fabrics / details / palette
+ pose / camera / framing / mood
+ style / lighting
+ negative
```

### 10.2 交互

- 中文 / 英文切换
- 每个段落可折叠
- 一键复制
- 复制成功 toast
- 不调用模型，不发网络请求

### 10.3 不做什么

- 不替用户猜风格
- 不自动改用户写死的 identity
- 不把 `lockedTraits` 拆散
- 不生成图片

---

## 11. 图片上传与图片生成

### 11.1 上传流程

```text
上传图片
→ 压缩为 WebP
→ 写本地库 `images/`
→ 选择角色 / 服装 / 姿势
→ 可填写来源提示词与授权备注
→ 在角色页和规格板中显示
```

支持：

- JPG / PNG / WebP
- 多选上传
- 拖拽上传
- 角色封面、服装参考、姿势参考、通用参考
- 删除单张、替换、查看原图
- 图片不参与提示词自动拼接，避免把参考图误当生成条件

### 11.2 Codex CLI 生成

```text
插件编译 / 编辑提示词
→ POST /plugin/sleepy-character-lab/api/generate
→ Host 启动 codex exec
→ Codex 图像生成工具出图
→ 读取生成的 PNG
→ 以二进制返回浏览器
→ 压缩 WebP，写本地库 `images/`
→ 作为封面 / 服装 / 姿势图片入库
```

约束：

- 本机需要已安装并登录 Codex CLI；`codex` 在 PATH 中
- 一次只跑一个生成任务；通常 30–90 秒
- Host 只读取 `~/.codex/generated_images` 下的图片
- 不保存 API Key；不把角色数据上传到第三方图床
- 生成仍受 Codex / 模型服务的内容政策约束

### 11.3 未来接入其他 provider

预留：

```ts
interface ImageProvider {
  id: 'codex' | 'comfyui' | 'cloud'
  label: string
  generate(input: {
    prompt: string
    negative: string
    width: number
    height: number
    seed?: number
  }): Promise<{ blob: Blob; seed?: number; meta?: Record<string, unknown> }[]>
}
```

优先级：

1. **Codex CLI**：v1 已接
2. **ComfyUI 本地**：适合 AI 绘图爱好者；用户自己的模型、无按张计费；需要本地服务、CORS 或 Host 代理
3. **云 API**：适合零配置用户；需要 API Key、成本、内容审核和供应商选择

### 11.4 边界

- 生成不是这个产品的核心差异；提示词与规格板才是
- 不把“设计系统”做成“生成器”
- 不自动重试、不批量排队、不做云端任务
- 生成结果必须由用户确认后入库

---

## 12. 规格板导出

Markdown 结构：

```md
# Character Name

## Identity Lock
...

## Outfit: Name
...

## Pose / Camera
...

## Prompt
...

## Negative
...

## License
...
```

v1 导出 Markdown；PDF / 图片版放到后续。

---

## 13. 内容与原创角色计划

插件本身不附带第三方角色或图片。

首发内容由用户自己生成，建议：

- 3 个原创角色
- 每个角色 9 套造型
- 每个角色一张规格板
- 每个角色一套提示词模板
- 全部使用自己的角色名，不使用 Mio / ChiHAL 或任何现有 IP

**Demo 数据**只使用纯文本和色块，不引用旧站素材。

---

## 14. 视觉方向

### 插件内

- 继承 DSH 主题
- 等宽字体标签 + 无衬线正文
- 细边框、低对比、gallery label
- 4 层用 4 个并列卡片
- 规格板使用网格布局

### 站点外

- 延续 SleepyZone 的米白 / 墨色 / 橙色
- 但站点是“公开作品集”，插件是“工作台”
- 站点可以更强品牌；插件必须像 DSH 的一部分

---

## 15. 实施阶段

### Phase 0：设计文档 ✅

- 本文档
- 确认中文优先、图片上传、工作名

### Phase 1：插件壳 ✅（已安装，待视觉确认）

- package / patch / locale / icon
- sidebar.panellist + main 注册
- 角色页和模板页骨架
- 安装并在新会话验证 tab 可打开

### Phase 2：数据层 + 图片上传 ✅

- `library.json` + `images/` 本地库
- Characters 列表
- 创建 / 编辑 / 删除
- 图片上传、压缩、缩略图、归属
- JSON / 文件夹导出

### Phase 3：系统工作台 ✅

- Identity / Outfits / Poses
- Prompt compiler
- Markdown 规格板
- 复制、保存状态、空状态

### Phase 4：生成适配

- ✅ Codex CLI 本地生成
- 云 API 适配（未开始）
- ComfyUI 本地适配（未开始）
- 多 provider 切换（未开始）

### Phase 5：公开站点

- 复用导出包
- 静态生成角色页
- 插件 → 导出 → 站点发布

---

## 16. 验收标准

- 侧边栏出现 Character Lab，图标 / 标题正确
- 点击 tab 能在主区域打开完整页面
- 打开直接进入角色页
- 能创建、编辑、删除角色
- 刷新后数据仍在
- 能复制提示词
- 能上传、替换、删除图片
- 刷新后图片仍在
- 能导出 / 导入 JSON
- 能导出图片文件夹
- 能导出 Markdown 规格板
- 亮 / 暗主题正常
- 中文文案完整
- 不产生网络请求
- 不依赖第三方图片；只显示用户上传的图片
- 窄窗口不横向溢出

---

## 17. 风险与决策

### 风险

- DSH Client API 在升级中变化
- 本地库目录被移动或删除导致数据丢失
- 用户把“系统”误解为“素材库”
- 范围膨胀成图库或 AI 生图工具
- 版权与角色 IP 归属不清

### 已定决策

- 侧边栏全局面板，不是 Chat 卡片
- 本地优先，无后端
- 中文优先
- v1 做图片上传，图片存本地库 `images/`
- v1 接入本机 Codex CLI 生成
- v1 不做云端图片 API / ComfyUI
- v1 不做 B（第三方策展）
- 所有角色与图片必须原创或有明确授权
- 可选的纯文本结构示例，不默认创建角色

### 待定

- 最终品牌名是否长期使用 `SleepyZone Character Lab`
- 首发是否带一个可编辑的纯文本 Demo
- Codex 生成是否需要模型 / 尺寸选项
- 未来生成先接 ComfyUI 还是云 API

---

## 18. 下一步

1. 刷新当前 DSH 页面，确认左侧「角色实验室」tab
2. 测试新建角色、模板、图片上传、Codex 生成、JSON / 文件夹备份
3. 检查亮 / 暗主题、窄窗口、中文文案和 `~/Documents/character-lab` 目录
4. 根据实际出图质量决定是否接 ComfyUI 或云 API

---

## 19. 当前交付记录

- 插件目录：`/Users/zhaojizong/Developer/creation/sleepy-character-lab`
- 安装结果：`application: applied`
- 面板 ID：`character-lab`
- 侧边栏：`角色实验室` / `Character Lab`
- 当前页面：Character Library + Editor + Templates
- 已实现：角色 CRUD、身份/服装/姿势、图片上传、提示词拼接、8 个生成范式、15 个风格族、Codex CLI 生成、Markdown 规格板、JSON / 文件夹备份、本地库
- 未实现：云 API / ComfyUI、云同步、独立站点发布
- 插件只调用同源本地 Host 接口；不读取 Session，不托管第三方素材；Codex 生成时提示词会交由本机 Codex 的模型服务处理
