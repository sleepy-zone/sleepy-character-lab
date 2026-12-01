# SleepyZone Character Lab — 设计文档

- 状态：v7.0 — 只做角色卡生成
- 日期：2026-12-02
- 目标运行环境：DeepSeek Harness `0.2.2-rc.5`（Desktop profile）
- 插件目录：`/Users/zhaojizong/Developer/creation/sleepy-character-lab`
- 面板 ID：`character-lab`
- 侧边栏：`角色实验室` / `Character Lab`

---

## 1. 定位

> 上传一张参考图，补几条设定，生成一张可复用的初始角色卡。

插件只做这一件事：

- 输入：**参考图（必填）** + 基本信息（全选填）+ 补充要求
- 输出：一张横版 4:3 初始角色卡
- 生成：本机 Codex CLI

参考图是人物身份的唯一依据。基本信息只补足参考图没有说明的部分。不再提供角色库、换装、姿势、衍生图、模板页或提示词编辑器。

### 已确认的产品决定

- 中文优先
- 参考图必填；基本信息不强制
- 只做初始角色卡，不做后续换装与日常图
- 卡面固定为选角档案版式，不随资料改变布局
- 图片和草稿存本地，不上传图床
- 使用本机 Codex CLI，不保存 API Key
- 只支持成年角色；不生成裸露、性化内容

### 不做什么

- 不做角色列表、编辑器、多角色管理
- 不做服装库、姿势库、表情库、衍生图
- 不做模板补全、提示词复制、Markdown 规格板
- 不做 JSON 导入导出、文件夹备份、云同步
- 不做云端图片 API、ComfyUI 适配
- 不做独立站点发布

---

## 2. 用户流程

```text
打开侧边栏「角色实验室」
→ 上传参考图（PNG / JPG / WebP，≤ 20 MB）
→ 填基本信息（姓名、性别、年龄、地区、身高、职业、爱好、性格）
→ 可写补充要求
→ 点「生成角色卡」
→ 等待 30–90 秒
→ 预览 / 复制图片 / 下载
```

刷新后草稿、参考图、最近生成的卡都还在。

参考图缺失时生成按钮不可用；Host 接口也会拒绝没有 `referenceImageId` 的请求。

---

## 3. 界面与交互

### 3.1 布局

```text
SLEEPYZONE / CHARACTER LAB                   已保存 · N CARDS
角色卡
一张参考图，几条设定，生成可复用的初始角色卡。

┌────────────────────┐  ┌──────────────────────────────┐
│ 参考图    必填      │  │ 角色卡   [生成角色卡][复制][下载]│
│ 上传 / 预览 / 更换  │  │                              │
├────────────────────┤  │        4:3 角色卡预览         │
│ 基本信息   选填      │  │                              │
│ 8 个字段 + 补充要求  │  └──────────────────────────────┘
└────────────────────┘  最近生成
                        [缩略图] [缩略图] [缩略图]
```

- 左侧是输入，右侧是结果；窄窗口下纵向堆叠
- 主操作放在结果面板标题栏，短窗口下也不用滚到底部
- 输入区固定 400px 上限，卡图区自适应
- 页面继承 DSH 主题变量，不写死品牌色

### 3.2 状态

| 状态 | 表现 |
| --- | --- |
| 未上传参考图 | 虚线拖拽区；生成按钮禁用 |
| 上传中 | 按钮显示“上传中…”，拖拽区禁用 |
| 已上传 | 参考图预览 + 更换 / 移除 |
| 生成中 | 预览区显示 `GENERATING` 与等待说明；字段、上传、删除禁用 |
| 生成成功 | 主预览切到新卡；toast「角色卡已生成」；历史 +1 |
| 生成失败 | toast 显示错误，保留原有卡 |
| 保存中 / 已保存 / 保存失败 | 顶栏状态文字 |
| 无卡 | 预览区空状态：先上传参考图 / 点生成 |

### 3.3 关键动作

| 动作 | 结果 |
| --- | --- |
| 上传 / 拖入参考图 | 写入 `images/<id>`，更新草稿 |
| 更换参考图 | 上传新图，删除旧参考图文件 |
| 移除参考图 | 清空草稿并删除文件；已生成的卡不受影响 |
| 生成角色卡 | 编译提示词 → Host → Codex → 存入本地库 |
| 复制图片 | 写入剪贴板（PNG） |
| 下载图片 | 以角色名命名下载 |
| 查看大图 | 模态预览 |
| 删除历史卡 | 二次确认，删除记录和图片文件 |
| 编辑字段 | 500ms 防抖自动保存 |

最近生成最多保留 12 张，超出时删除最旧的图片文件。

---

## 4. 数据模型

`library.json`：

```ts
interface Library {
  schemaVersion: 2
  draft: Draft
  cards: Card[]
  updatedAt: string
}

interface Draft {
  profile: Profile
  notes: string
  referenceImageId: string | null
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

interface Card {
  id: string
  imageId: string
  prompt: string
  profile: Profile       // 生成时的资料快照
  referenceImageId: string | null
  width: number
  height: number
  createdAt: string
}
```

原则：

- 所有字段都是字符串，空字符串表示未填写
- 图片文件在 `images/`，`library.json` 只存 `imageId`
- `card.profile` 是快照；之后修改草稿不会改变旧卡的档案
- ID 使用随机值，不用名字做键
- 读取时规范化；缺字段补空

### 4.1 v1 → v2 迁移

旧版数据是 `{ schemaVersion: 1, characters: [...] }`。读取时：

- 每个角色的 `role: 'card'` 图片转成一条 `card`
- 最近编辑的角色模板通过 `profileFromTemplate` 转成 `draft.profile`
- `imageRequirements` 转成 `draft.notes`
- `look` 图片不再出现在新数据里（文件保留，不主动删除）
- 迁移结果在下一次自动保存时写回

---

## 5. Host API

同源前缀：`/plugin/sleepy-character-lab/api`

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/library` | 读取草稿和卡列表，v1 自动迁移 |
| PUT | `/library` | 原子写入 `library.json` |
| GET | `/image/:id` | 读取图片，按文件扩展名返回 MIME |
| PUT | `/image/:id` | 写入图片，按文件头嗅探 PNG / JPG / WebP |
| DELETE | `/image/:id` | 删除图片（所有支持扩展名） |
| POST | `/generate` | `{ prompt, referenceImageId }`，返回图片二进制 |
| GET | `/health` | busy、库目录、Codex 命令、模型 |
| GET | `/prompts.js` | 给浏览器动态导入的提示词模块 |

约束：

- `/generate` 要求 `referenceImageId` 且文件存在；同时只跑一个任务
- 提示词上限 6000 字符
- 图片请求体上限 25 MB；JSON 上限 8 MB
- 全部请求走 `connection.admit` 同源认证
- 生成失败返回 JSON 错误，附 Codex 输出尾部

---

## 6. 图片与存储

```text
~/Documents/character-lab/
  library.json
  images/
    img_xxx.png
    img_yyy.jpg
    img_zzz.webp
```

- `SCL_LIBRARY_DIR` 可覆盖目录
- 参考图按原格式保存，不转码、不压缩
- 生成的卡图保留 Codex 返回的原始 PNG
- 图片 GET 设置 `immutable` 长缓存；图片 ID 唯一，不会读到大图
- 写入使用临时文件 + rename，避免半截 JSON / 图片

---

## 7. 提示词结构

`prompts.js` 的 `buildCardPrompt(profile, notes)`：

```text
任务与参考图优先级
+ 角色资料（只列有值的字段）
+ 参考图一致性规则
+ 性别对应的选角段落（缺省为中性）
+ 妆发与神情
+ 固定初始服装
+ 固定 4:3 版式（页眉 / 三栏 / 细节 / 表情 / 页脚）
+ 用光
+ 卡面文字约束
+ 补充要求（可选）
```

### 版式要点

- 全页：页眉 8%、主体 88%、页脚 4%
- 主体三栏：23% / 30% / 47%
- 左栏：正面全身 + 身高尺 + 头身比
- 中栏：三视图 + 身体比例线稿
- 右栏：头部三视图 + 细节 + 6 表情
- 页眉档案栏：AGE / REGION / HEIGHT；OCCUPATION / INTERESTS
- 缺项用短横；没有资料的数值不编造
- 页脚：SAME PERSON / SAME BODY / INITIAL CHARACTER CARD

### 参考图规则

- 同一张脸、同一骨相、同一肤色、同一发型、同一身高和体型
- 所有视图同一个人；不能换脸、换族裔或出现第二个人
- 不复制参考图的背景、姿势、服装、文字和排版
- 卡内统一素色运动内衣 + 平角短裤、赤足
- 痣、疤痕、耳饰、发缝等标志保持在人物同一侧

### 外层 Codex 指令

`buildCodexImagePrompt` 要求 Codex：

- 只调用一次图片生成工具
- 不用 shell / 文件 / 浏览器等其他工具
- 不问问题、不解释
- 只返回生成图片的绝对路径
- 把附件当作人物身份参考

---

## 8. Codex 生成

```text
POST /generate
→ 校验参考图存在
→ mkdtemp 工作目录
→ codex exec -m gpt-6-sol -i <reference> -- <instruction>
→ 从输出路径或 ~/.codex/generated_images 找最新图片
→ 读取字节，按扩展名返回 MIME
```

- 超时 240 秒；超时先 SIGTERM 再 SIGKILL
- 一次只跑一个任务，返回 409 表示忙
- `CODEX_COMMAND` 可覆盖命令；否则依次找 `~/.local/bin/codex`、Homebrew、`/usr/local/bin`
- 不保存 API Key；不把图片上传到第三方图床
- 生成内容仍受 Codex / 模型服务的内容政策约束

---

## 9. 视觉

- 继承 DSH 主题：`--dsw-alias-*` token
- 等宽字体用于品牌行、状态、小标签；正文用无衬线
- 细边框、低对比、暖白卡面背景
- 生成按钮用主按钮填充色，不另造品牌色
- 卡图本身是暖白纸底、墨黑衬线字的产品图，与面板 UI 区分
- 窄窗口：字段单列、卡图区最小高度 300px

---

## 10. 验收标准

已实现并验证：

- 侧边栏出现「角色实验室」，点击打开角色卡页
- 旧 v1 数据自动迁移，卡图保留，资料进入草稿
- 上传 PNG / JPG 参考图，Host 正确识别格式并返回对应 MIME
- 未上传参考图时生成按钮禁用；接口返回 400
- 用真实参考图 + 基本信息跑通完整生成：新卡包含角色名、年龄、地区、身高、职业、爱好
- 新卡自动成为主预览，历史 +1
- 删除卡和参考图会删除对应图片文件
- 刷新后草稿与卡仍在
- 亮色主题正常

尚未验证：

- 暗色主题的实际对比度
- 窄窗口 / 移动端布局的实机观感
- 12 张上限滚动淘汰的长期表现
- 真实照片参考图的生成质量（测试用的是生成图裁切）
- 用户桌面 Electron 窗口中的刷新后观感（测试在独立浏览器会话完成）

---

## 11. 已知限制与后续

- 一次只生成一张卡；不支持批量或队列
- 参考图只有一张；不支持多角度参考
- 卡面文字仍可能出现模型拼写偏差或多余标签
- 版式固定，不能选择横版 / 竖版、内裤 / 短裤等变体
- 迁移会丢弃旧的 `look` 图记录（文件不删）
- 后续若需要，优先补：多参考图、生成失败重试、卡面文字容错、可选版式

---

## 12. 代码入口

| 文件 | 职责 |
| --- | --- |
| `index.js` | Host：本地库、图片、Codex 调用、同源 API |
| `client.js` | 浏览器：侧边栏 / 主面板注册、上传、表单、预览、历史 |
| `prompts.js` | 字段定义、提示词编译、Codex 外层指令、旧模板迁移 |
| `locale/*.json` | 插件标题与详情描述 |
| `docs/DETAIL.md` | 插件详情页 |
| `docs/DESIGN.md` | 本文档 |
