# SleepyZone Character Studio / 角色工坊

[English](README.md) | **简体中文**

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/G4F32C69BJ)

SleepyZone Character Studio（角色工坊）是运行在 DeepSeek Harness 侧边栏里的本地优先角色设计工作台。它把角色灵感整理成一套可复用的参考资产：**参考图 → 角色卡 → 素材库 → 角色图**。所有数据都以 JSON + 图片保存在本地，其他项目可以直接读取。

![参考图到角色卡到素材库到角色图](docs/images/workflow.svg)

## 角色卡模板

生成角色卡时可以选择模板；在界面里把鼠标悬停在模板上，可以查看版式示意。

| 经典设定表 | 灰棚四格 | 白底六格 | 套装参考 |
| --- | --- | --- | --- |
| <img src="docs/images/card-classic.jpg" width="290" alt="经典设定表角色卡" /> | <img src="docs/images/card-studio.jpg" width="290" alt="灰棚四格角色卡" /> | <img src="docs/images/card-lineup.jpg" width="290" alt="白底六格角色卡" /> | （暂无示例预览） |
| **4:3** · 档案栏、全身视图、头部研究、细节 | **3:2** · 左侧大特写 + 正面 / 侧面 / 背面全身，浅灰棚拍 | **16:9** · 正面 / 侧面 / 背面全身 + 三个头部角度，纯白背景 | **套装参考**<br>3:2 · 三视图 + 套装拆解 + 色卡；沿用参考套装 |

**套装参考**（新增）— 3:2，左侧正面/侧面/背面三视图，右侧套装拆解：隐形人台上的上装正反面、领口/领结/袖口/裙子/袜饰局部、独立鞋履、面料细节与 4–6 色色卡；使用简洁模块标签，不做人体比例、皮肤细节和表情格。它与经典设定表、灰棚四格、白底六格不同，会沿用参考图中的完整套装，而不是经典卡面服装。示例卡使用 Codex 本地生成的合成演示角色。

## 界面与效果

### 素材库

<img src="docs/images/asset-library.jpg" width="820" alt="素材库：发型、服装、鞋履、姿势" />

把同一角色的多张参考图解析成四类素材，校对描述和 prompt 后生成白底素材图入库。发型、服装、鞋履、姿势分别保存在独立 JSON 索引里，支持搜索和标签。

### 角色最终图

<img src="docs/images/character-render.jpg" width="320" alt="3:4 角色最终图" />

用角色卡、服装、姿势和场景文字组合出的 3:4 角色图。角色卡（或上传图）和每个选中的素材图都会作为参考图发送；素材图只提供设计细节，不会被当成第二个人。示例角色是 Codex 本地生成的合成演示角色。

### 360° 角色展示

[下载 V4-A.6 交互 Demo（ZIP）](https://github.com/sleepy-zone/sleepy-character-lab/raw/refs/heads/main/research/demo/Ivory-360.zip) · [查看旋转动图与调研记录](research/README.md)

解压后，用浏览器打开 `Ivory-360.html`。横向拖动旋转，或用原速、半速、四分之一速播放整圈 384 帧。可放大查看脸部和鞋履。演示可离线运行，无需安装角色工坊。

**用自己的角色生成演示**。让支持参考图生图和本地命令的 agent 加载 [sleepy-character-orbit](skills/sleepy-character-orbit/SKILL.md)，上传一张角色全身图并说「用 $sleepy-character-orbit 生成 360° 交互 Demo」。Skill 自带脚本和播放器模板，可单独复制整个目录使用。侧背面由模型根据原图推测。

## 功能

- **角色卡**：管理角色列表；两步创建（参考图 → 基本信息 + 生成）；同一角色可放多张参考图；Codex 补全资料，姓名按地区文化生成并避开已有角色名；四种卡面模板，带悬停版式示意。
- **素材库**：从同一角色的多张参考图解析发型 / 服装 / 鞋履 / 姿势；第一张为主参考，姿势以主参考为准；生成白底素材图入库；服装自带鞋履，选中的鞋履可以替换套装鞋。
- **角色图**：选角色卡或上传图片，组合发型 / 服装 / 鞋履 / 姿势素材和场景文字，生成 3:4 单人角色图；选中的素材图会作为图片参考一起发送，不只是文字；保留最近生成记录。
- **本地优先**：没有遥测，也没有作者服务器；生成时由本机 Codex CLI 访问模型服务，图片和元数据留在本地库。
  可选的**外部姿势库**面板可在粘贴一次 MCP token 的值（不是登录密码，不要带 `Bearer` 前缀）后连接 AI Pose Database，搜索并预览姿势，把选中的姿势导入为姿势参考；用户不用填 poseId/angle/map，分享码由插件自动生成。
- **中英文双语界面**：跟随 DSH 的 `设置 → 通用 → 语言`；支持中文和 English，切换实时生效；其他 DSH 语言回退到英文。生成提示词和模型输出也跟随界面语言；用户输入内容不翻译。
- **工作现场保留**：当前页签、选中的角色、编辑步骤、素材解析草稿、角色图选择和进行中的生成，在切换到其他 DSH 主面板或会话再返回后都会恢复。整页刷新或重启 DSH 会清空这部分内存状态。
  顶部右侧的刷新按钮会重新从磁盘读取 `library.json` 和素材索引，外部 agent / skill 写入的新角色和素材会立即显示，不必切换面板。

## 环境要求

- DeepSeek Harness Desktop `0.3.0-rc.1` 或更新版本
- 本机安装并登录 Codex CLI，`codex` 在 `PATH` 中
- 主要在 macOS 开发；Windows / Linux 未验证

## 安装

这是 DSH 本地插件，不是独立网页应用。

1. 克隆或下载本目录
2. 打开 DSH → **Plugins** → **Add plugin**，选择本目录
3. 重启或刷新 DSH
4. 侧边栏出现「角色工坊 / Character Studio」

插件通过 `package.json` 的 `dsh.bundle` 和 `dsh.client` 加载，不需要构建。

### 从 Git 安装

仓库是 public 的，也可以让 DSH agent 用 `plugin_manager install_bundle` 安装，`target` 用：

```text
git+https://github.com/sleepy-zone/sleepy-character-lab.git#<完整 commit>
```

建议指向完整 commit；分支 / tag 不会自动更新。安装后重启 DSH。

不需要 npm publish；`package.json` 的 `private: true` 只影响 npm 发布，不影响 Git 安装。如果要进插件市场，需要市场索引里登记这个 Git 源（或发布后的 npm 包）；DSH Discover 没有默认的第三方市场。

## 快速使用

1. **角色卡**：新建角色 → 上传、粘贴或 Codex 生成同一角色的多张参考图 → 填资料，点「Codex 补全」→ 选卡面模板 → 生成角色卡。
2. **素材库**：添加同一角色的多张参考图（第一张是姿势主参考，也可以点「设为主参考」调整）→ 解析四类素材 → 校对描述和 prompt → 生成素材图。
3. **角色图**：选角色卡（或上传图片）→ 选服装（自带鞋履）→ 需要换鞋时再选鞋履 → 填场景 / 光线 / 风格 → 生成。

没有角色卡也能只上传图片；没有素材也能只填文字生成。所有生成都需要本机 Codex。

## 独立 Skill

仓库直接携带一个与工具无关的 **SleepyZone Character Studio** 方法 skill：[`skills/sleepy-character-studio`](skills/sleepy-character-studio/SKILL.md)。它随仓库一起提供，不需要安装、全局软链或命令行程序。

这是**方法，不是执行器**：告诉任意 agent 如何读取和安全更新本地角色库、解析参考图、补全资料、制作角色卡、建立素材条目和生成角色图。视觉分析与生图都使用当前 agent 自己的工具，不依赖特定图片后端、模型或外部命令。

插件配置仍是数据设置：

- `libraryDir`（默认 `~/Documents/character-lab`）
- `maxUploadBytes`、`maxPromptChars`、`maxRecentRenders`、`thumbnailMaxSide`
- `allowRemoteImageFetch`、`allowLocalImagePaths`

skill 没有单独配置文件，也不设置模型、超时或执行器参数。其 `references/` 内含数据模型、工作流程、prompt 方法和验证清单；仓库里的 `prompts.js`、`assets.schema.json`、`profile.schema.json` 仍是最权威的 prompt 与 schema 来源。

其他 agent 可按路径加载这个目录。DSH 默认的项目 skill 根目录不包含顶层 `skills`；如果希望 DSH 自动发现，需要把仓库的 `skills` 目录加入 skill provider 的 custom skill directories。

## 配置

插件配置写在 profile 的 `cordis.patch.yml` 对应 row 的 `config` 里，也可以改本包 `cordis.patch.yml` 的默认值。修改后重启 / 刷新插件。

常用字段：

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `libraryDir` | `~/Documents/character-lab` | 角色库 / 素材库根目录 |
| `codexCommand` | 空＝自动查找 | Codex 可执行文件 |
| `imageModel` | `gpt-6-sol` | 图片生成模型 |
| `analysisModel` | `gpt-6-sol` | 解析 / 资料补全模型 |
| `maxUploadBytes` | `20971520`（20 MiB） | 上传上限，客户端和宿主共用 |
| `imageTimeoutMs` | `240000` | 图片生成超时 |
| `maxRecentRenders` | `8` | 最近生成展示数量 |
| `allowRemoteImageFetch` | `true` | 是否允许抓取网络参考图 |
| `allowLocalImagePaths` | `true` | 是否允许从本地路径导入参考图 |

完整字段和默认值见 [cordis.patch.yml](cordis.patch.yml) 和 [docs/CONFIG-DESIGN.md](docs/CONFIG-DESIGN.md)。开发时仍可用 `SCL_LIBRARY_DIR`、`CODEX_COMMAND`、`CODEX_HOME` 作为回退。

## 数据

```text
~/Documents/character-lab/
  library.json        # 角色卡 + 角色图记录
  images/             # 角色卡、参考图、角色图
  library/            # 素材库
    hair/ outfit/ shoe/ pose/
    _sources/         # 素材参考图
```

- 角色库 `schemaVersion: 3`，素材索引 `schemaVersion: 1`
- 图片按 PNG / JPG / WebP 保存，缩略图是 WebP
- 备份：直接复制整个 `character-lab` 目录
- 可以用 `libraryDir` 换位置；数据格式细节见 [docs/DETAIL.md](docs/DETAIL.md)

## 开发

没有构建步骤，直接改 JS：

```bash
node --check index.js
node --check client.js
node --check settings.js
node --check prompts.js
```

改完重载插件 / 刷新 DSH 页面。主要文件：

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host：本地库、图片、Codex 调用、同源 API |
| `client.js` | 浏览器：角色列表、两步创建、素材库、角色图 |
| `settings.js` | 插件配置默认值、校验和有效配置 |
| `prompts.js` | 角色卡 / 参考图 / 补全 / 素材 / 角色图提示词 |
| `profile.schema.json` | 基本信息补全输出 Schema |
| `assets.schema.json` | 素材解析输出 Schema |

开发时建议用干净的测试数据目录，不要拿真实角色库跑生成。欢迎 Issue / PR；开始前读 [CONTRIBUTING.md](CONTRIBUTING.md)，不要提交用户数据、生成图片或第三方素材。

## 隐私与限制

- 插件不收集遥测，不把角色数据上传到作者服务器
- 使用 Codex 生成时，提示词和参考图会交由本机 Codex CLI 及其模型服务处理
- 使用可选的外部姿势库时，搜索/读取姿势会请求 AI Pose Database 的 MCP 服务；MCP token 存在当前浏览器的本地存储中，只发给该 MCP 端点
- 不保存 API Key；生成能力来自本机 Codex 登录态
- 只支持成年角色；不生成裸露、性化或色情内容
- 参考图必须是你有权使用的图片
- 传给 Codex 的参考图会自动缩小到最长边 1024px 的 JPEG，并压缩到 160KB 以内（必要时继续缩小），避免大图导致 Codex 图片输入断流；本地库里的原图不变
- 早期项目：一个角色一张当前卡；参考图可多张；素材入库后暂不支持改元数据；没有云同步

## License / 许可

本项目是 **source-available**，不是 OSI 开源项目：

- **免费**：个人、爱好、学习、研究、评测、非商业组织等非商业用途，按 [PolyForm Noncommercial 1.0.0](LICENSE)
- **商业用途需要单独授权**：公司内部工具、客户交付、付费产品 / 内容、SaaS、工作室生产、转售等，见 [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md)
- 商用授权请联系 [@sleepy-zone](https://github.com/sleepy-zone)，或在仓库开 `commercial-license` Issue

本项目与 DeepSeek、OpenAI / Codex 没有隶属关系。

---

[English](README.md) | **简体中文**
