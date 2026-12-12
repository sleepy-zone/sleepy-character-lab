# SleepyZone Character Studio / 角色工坊

[English](README.md) | **简体中文**

SleepyZone Character Studio（角色工坊）是运行在 DeepSeek Harness 侧边栏里的本地优先角色设计工作台。它把角色灵感整理成一套可复用的参考资产：**参考图 → 角色卡 → 素材库 → 角色图**。所有数据都以 JSON + 图片保存在本地，其他项目可以直接读取。

![参考图到角色卡到素材库到角色图](docs/images/workflow.svg)

## 角色卡模板

生成角色卡时可以选择模板；在界面里把鼠标悬停在模板上，可以查看版式示意。

| 经典设定表 | 灰棚四格 | 白底六格 |
| --- | --- | --- |
| <img src="docs/images/card-classic.jpg" width="290" alt="经典设定表角色卡" /> | <img src="docs/images/card-studio.jpg" width="290" alt="灰棚四格角色卡" /> | <img src="docs/images/card-lineup.jpg" width="290" alt="白底六格角色卡" /> |
| **4:3** · 档案栏、全身视图、头部研究、细节 | **3:2** · 左侧大特写 + 正面 / 侧面 / 背面全身，浅灰棚拍 | **16:9** · 正面 / 侧面 / 背面全身 + 三个头部角度，纯白背景 |

三套模板目前统一使用经典卡面服装：素色运动内衣 + 平角运动短裤，赤足。角色卡服装选择后续再做。示例卡使用 Codex 本地生成的合成演示角色。

## 界面与效果

### 素材库

<img src="docs/images/asset-library.jpg" width="820" alt="素材库：发型、服装、鞋履、姿势" />

把同一角色的多张参考图解析成四类素材，校对描述和 prompt 后生成白底素材图入库。发型、服装、鞋履、姿势分别保存在独立 JSON 索引里，支持搜索和标签。

### 角色最终图

<img src="docs/images/character-render.jpg" width="320" alt="3:4 角色最终图" />

用角色卡、服装、姿势和场景文字组合出的 3:4 角色图。示例角色是 Codex 本地生成的合成演示角色。

## 功能

- **角色卡**：管理角色列表；两步创建（参考图 → 基本信息 + 生成）；同一角色可放多张参考图；Codex 补全资料，姓名按地区文化生成并避开已有角色名；三种卡面模板，带悬停版式示意。
- **素材库**：从同一角色的多张参考图解析发型 / 服装 / 鞋履 / 姿势；第一张为主参考，姿势以主参考为准；生成白底素材图入库；服装自带鞋履，选中的鞋履可以替换套装鞋。
- **角色图**：选角色卡或上传图片，组合发型 / 服装 / 鞋履 / 姿势素材和场景文字，生成 3:4 单人角色图；保留最近生成记录。
- **本地优先**：没有遥测，也没有作者服务器；生成时只由本机 Codex CLI 访问模型服务，图片和元数据留在本地库。

## 环境要求

- DeepSeek Harness Desktop（开发时使用 `0.2.2-rc.5`，其他 0.2.x 未逐一验证）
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
- 不保存 API Key；生成能力来自本机 Codex 登录态
- 只支持成年角色；不生成裸露、性化或色情内容
- 参考图必须是你有权使用的图片
- 早期项目：一个角色一张当前卡；参考图可多张；素材入库后暂不支持改元数据；没有云同步

## License / 许可

本项目是 **source-available**，不是 OSI 开源项目：

- **免费**：个人、爱好、学习、研究、评测、非商业组织等非商业用途，按 [PolyForm Noncommercial 1.0.0](LICENSE)
- **商业用途需要单独授权**：公司内部工具、客户交付、付费产品 / 内容、SaaS、工作室生产、转售等，见 [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md)
- 商用授权请联系 [@sleepy-zone](https://github.com/sleepy-zone)，或在仓库开 `commercial-license` Issue

本项目与 DeepSeek、OpenAI / Codex 没有隶属关系。

---

[English](README.md) | **简体中文**
