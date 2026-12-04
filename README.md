# SleepyZone Character Studio / 角色工坊

> 一个本地优先的角色设计工作台：角色卡、发型/服装/鞋履/姿势素材库，以及角色图二创。  
> A local-first character design studio for DeepSeek Harness: character cards, reusable asset libraries, and character renders.

角色工坊是 DeepSeek Harness 的侧边栏插件。它把角色设计拆成三段：

```text
参考图 / 提示词
      ↓
角色资料 + 初始角色卡
      ↓
发型 / 服装 / 鞋履 / 姿势素材库
      ↓
角色图（选角色卡 + 选素材 + 场景/光线）
```

所有数据都在本地，素材库是普通 JSON + 图片，其他项目可以直接读取。

## 功能

### 角色卡

- 角色列表：封面、姓名、年龄 / 地区 / 职业、草稿状态；搜索、新建、打开、删除
- 两步创建：
  1. **参考图**：上传 / Codex 生成（输入角色提示词）/ 本地路径
  2. **基本信息 + 生成**：8 个字段，Codex 补全空字段，姓名按地区文化生成
- 生成横版 4:3 初始角色卡；已有角色可重新生成
- 生成时以参考图作为身份依据；没有参考图也能查看已有卡、编辑资料

### 素材库

- 从一张参考图解析 **发型 / 服装 / 鞋履 / 姿势** 四类素材
- 支持上传或粘贴图片 URL
- 白底素材图：
  - 发型：无面人台头
  - 服装：隐形人台，保留整套造型的鞋履
  - 鞋履：独立产品图，可单独替换
  - 姿势：灰色关节人偶
- 解析和出图会忽略工牌、挂绳、平板、书、手机、杯子、包和手持道具
- 460px WebP 缩略图；详情用原图
- 结构化 `index.json`：描述、英文 prompt、标签、字段、来源

### 角色图

- 选角色卡，或上传自己的图片（都可不选）
- 从素材库选发型 / 服装 / 鞋履 / 姿势（只选一个也可以）
- 服装自带鞋履；额外选鞋履时替换套装里的鞋
- 填场景、光线、表情、风格等补充信息
- 生成 3:4 竖版单人角色图，保留角色的脸、肤色、身高和体型
- 最近生成保留 8 张

## 环境要求

- **DeepSeek Harness Desktop**（开发时使用 `0.2.2-rc.5`；其他 0.2.x 版本未逐一验证）
- 本机安装并登录 **Codex CLI**，`codex` 在 `PATH` 中
- 默认模型写在 `index.js` 里；如果你的 Codex 账号不可用这些模型，改成可用模型
- 主要在 macOS 上开发和测试；Windows / Linux 未验证

## 安装

这是一个 DSH 本地插件，不是独立网页应用。

1. 克隆或下载本目录
2. 打开 DSH → **Plugins** → **Add plugin**，选择本目录
3. 重启或刷新 DSH
4. 侧边栏出现「角色工坊 / Character Studio」

插件通过 `package.json` 的 `dsh.bundle` 和 `dsh.client` 加载；不需要单独构建。

这个包保持 `private: true`，不发布到 npm；按本地插件安装即可。

## 配置

插件配置写在 profile 的 `cordis.patch.yml` 对应 row 的 `config` 里；也可以直接改本包 `cordis.patch.yml` 的默认值。修改后需要重启/刷新插件。字段由 Host 在加载时校验，无效值会直接报错。

```yaml
- id: character-lab
  name: '@local/sleepy-character-lab'
  config:
    libraryDir: '~/Documents/character-lab'
    codexCommand: ''
    codexHome: '~/.codex'
    imageModel: gpt-6-sol
    analysisModel: gpt-6-sol
    imageReasoningEffort: low
    analysisReasoningEffort: low
    imageTimeoutMs: 240000
    analysisTimeoutMs: 180000
    profileTimeoutMs: 120000
    maxUploadBytes: 20971520
    maxPromptChars: 6000
    maxRecentRenders: 8
    thumbnailMaxSide: 460
    allowRemoteImageFetch: true
    allowLocalImagePaths: true
```

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `libraryDir` | `~/Documents/character-lab` | 角色库/素材库根目录；支持 `~` |
| `codexCommand` | 空＝自动查找 | `codex` 可执行文件 |
| `codexHome` | `~/.codex` | Codex home；同时用于查找生成图和设置子进程 `CODEX_HOME` |
| `imageModel` | `gpt-6-sol` | 角色卡、参考图、素材图、角色图模型 |
| `analysisModel` | `gpt-6-sol` | 素材解析、资料补全模型 |
| `imageReasoningEffort` | `low` | `low` / `medium` / `high` |
| `analysisReasoningEffort` | `low` | `low` / `medium` / `high` |
| `imageTimeoutMs` | `240000` | 图片生成超时；客户端请求超时由此派生 |
| `analysisTimeoutMs` | `180000` | 素材解析超时 |
| `profileTimeoutMs` | `120000` | 资料补全超时 |
| `maxUploadBytes` | `20971520`（20 MiB） | 参考图上传上限；客户端和宿主共用 |
| `maxPromptChars` | `6000` | 生成提示词上限 |
| `maxRecentRenders` | `8` | 最近生成展示数量 |
| `thumbnailMaxSide` | `460` | 素材缩略图最长边 |
| `allowRemoteImageFetch` | `true` | 是否允许素材库抓取网络图片 |
| `allowLocalImagePaths` | `true` | 是否允许角色参考图从本地路径导入 |

开发/CI 仍可用环境变量作为回退（优先级低于插件 `config`）：`SCL_LIBRARY_DIR`、`CODEX_COMMAND`、`CODEX_HOME`。正式安装请使用插件配置。

客户端通过 `GET /plugin/sleepy-character-lab/api/config` 读取只读的有效配置（不含 Codex 命令/路径等内部字段）；版本、上传上限、超时、URL/本地路径能力都以这里为准。

配置化设计见 [docs/CONFIG-DESIGN.md](docs/CONFIG-DESIGN.md)。

## 数据

```text
~/Documents/character-lab/
  library.json                 # 角色卡、渲染记录
  images/                      # 角色卡、角色参考图、角色图
  library/                     # 素材库
    index.json
    README.md
    hair/index.json
    hair/images/
    hair/thumbs/
    outfit/index.json
    outfit/images/
    outfit/thumbs/
    shoe/index.json
    shoe/images/
    shoe/thumbs/
    pose/index.json
    pose/images/
    pose/thumbs/
    _sources/                  # 素材参考图
```

- 角色库 `library.json` 当前是 `schemaVersion: 3`
- 素材索引 `library/<type>/index.json` 是 `schemaVersion: 1`
- 图片按实际格式保存（PNG / JPG / WebP），缩略图是 WebP
- 数据完全在本地；可以用插件配置 `libraryDir`（或开发环境变量 `SCL_LIBRARY_DIR`）指到别的目录
- 备份：直接复制整个 `character-lab` 目录

格式细节见 [docs/DESIGN.md](docs/DESIGN.md) 和 [docs/DETAIL.md](docs/DETAIL.md)。

## 隐私与边界

- 插件不收集遥测，不上传角色数据到作者服务器
- 使用 Codex 生成时，提示词和参考图会交由本机 Codex CLI 及其模型服务处理
- 插件不保存 API Key；生成能力来自你本机的 Codex 登录态
- 参考图必须是你有权使用的图片；不要用真实人物做未经同意的角色化再创作
- 只支持成年角色；不生成裸露、性化或色情内容
- 生成结果仍受 Codex / 模型服务的内容政策约束

## 已知限制

- 早期项目；接口、数据格式和 UI 仍可能变化
- 需要本机 Codex；没有 Codex 时无法生成
- 一个角色一张当前角色卡；没有卡历史
- 一个角色一张参考图；没有多参考图
- 素材库入库后暂不支持改元数据，只能删除重做
- 没有云同步、账号、多人协作、付费
- 生成质量受参考图、提示词和 Codex 模型影响

## 开发

没有构建步骤，直接改 JS：

```bash
node --check index.js
node --check client.js
node --check prompts.js
```

改完重载插件/刷新 DSH 页面。主要文件：

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host：本地库、图片、Codex 调用、同源 API |
| `client.js` | 浏览器：侧边栏、角色列表、两步创建、素材库、角色图 |
| `prompts.js` | 角色卡 / 参考图 / 补全 / 素材 / 角色图提示词 |
| `profile.schema.json` | 基本信息补全输出 Schema |
| `assets.schema.json` | 素材解析输出 Schema |

欢迎 Issue 和 PR。开始前请读 [CONTRIBUTING.md](CONTRIBUTING.md)；不要提交用户数据、生成图片或第三方素材。

## License / 许可

本项目是 **source-available**，不是 OSI 开源项目：

- **免费**：个人、爱好、学习、研究、评测、非商业组织等非商业用途，按 [PolyForm Noncommercial 1.0.0](LICENSE)
- **商业用途需要单独授权**，包括公司内部工具、客户交付、付费产品/内容、SaaS、工作室生产、转售等；见 [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md)
- 代码可见、可改、可在非商业范围内分发；不包含商用权利

商用授权请联系 [@sleepy-zone](https://github.com/sleepy-zone) 或在仓库开一个 `commercial-license` Issue。

本项目与 DeepSeek、OpenAI / Codex 没有隶属关系。Codex CLI 是独立产品，请遵守其服务条款。
