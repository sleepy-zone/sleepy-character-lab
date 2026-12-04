# 发布前配置化设计

> 设计稿。P0 已落地：`settings.js`、`GET /config`、客户端配置消费、上传/超时/能力开关；P1 的 UI 文案、prompt 拆分和额外排除项尚未做。  
> 目标：把“随产品发布的内容”和“每个安装可调的环境”分开，避免发布后还靠改源码、环境变量或手改数据目录。

## 结论

建议分四层：

| 层 | 归属 | 例子 | 是否让用户改 |
| --- | --- | --- | --- |
| L0 契约 | 代码，不可配置 | API 路径、面板 ID、schemaVersion、迁移、鉴权、路径穿越校验、Codex 只读/临时参数 | 否 |
| L1 代码配置 | 随包发布、版本化 | 品牌名、提示词模板、素材类型/字段、UI 布局、文案 locale、默认值 | 否（随版本升级） |
| L2 插件配置 | DSH `Config` + `cordis.patch.yml` | 数据目录、Codex 命令、模型、超时、上限、能力开关 | 是 |
| L3 用户数据 | 本地库 | 角色、素材、角色图、参考图 | 是（通过 UI） |

核心判断：

- **环境相关、每个安装可能不同的**，放插件配置（L2）。
- **产品内容、安全规则、数据契约、UI 文案**，不放插件配置；产品内容进代码配置，UI 文案进 locale。
- **完整提示词不要开放给用户配置**。开放少量安全旋钮（额外排除项、模型、超时），保留基础质量/安全规则。
- **客户端不直接读 `cordis.patch.yml`**；宿主新增只读 `/config` 返回客户端需要的那部分有效配置。

P0 已补上：`apply(ctx, config)` 会读取并校验 `config`，`cordis.patch.yml` 带默认配置，`GET /config` 把有效值交给客户端；`SCL_LIBRARY_DIR`、`CODEX_COMMAND`、`CODEX_HOME` 仅保留为开发回退。

---

## 1. 现状盘点

### 1.1 现在已经在环境变量里的

| 变量 | 默认 | 位置 | 问题 |
| --- | --- | --- | --- |
| `SCL_LIBRARY_DIR` | `~/Documents/character-lab` | `index.js` | 未写进插件配置；README 才有；客户端仍硬编码路径文案 |
| `CODEX_COMMAND` | 自动查找 | `index.js` | 同上 |
| `CODEX_HOME` | `~/.codex` | `index.js` | 同上 |

发布后这三个应该变成插件配置的正式字段，环境变量只保留为开发/CI 回退。

### 1.2 硬编码内容分类

| 类别 | 典型内容 | 现在的位置 | 建议层 |
| --- | --- | --- | --- |
| 数据路径 | `~/Documents/character-lab`、`library/`、`images/` | `index.js`、`client.js` 文案、README | 默认值进 L1；根目录进 L2 |
| Codex 命令 | 查找路径、`codex exec`、`-s read-only`、`--ephemeral` | `index.js` | 命令/安全参数 L1；可执行文件路径 L2 |
| 模型 | `gpt-6-sol`、`model_reasoning_effort="low"` | `index.js` | 默认 L1；值 L2 |
| 超时 | 生成 240s、解析 180s、补全 120s、客户端 300s | `index.js`、`client.js` | 默认 L1；值 L2 |
| 上传/请求上限 | 宿主图片 25MB、客户端 20MB、JSON 8MB、prompt 6000 字符 | `index.js`、`client.js` | 统一默认 L1；公开上限 L2 |
| 角色字段上限 | `PROFILE_LIMITS` 各字段长度 | `index.js` | L1（数据契约） |
| 素材类型 | hair / outfit / shoe / pose，字段定义 | `prompts.js` | L1（数据契约 + UI 元数据） |
| 素材图规格 | 3:4、暖白背景、服装隐形人台、鞋履产品图、姿势灰模 | `prompts.js` | L1（提示词内容） |
| 角色卡规格 | 4:3、页眉 8%、三栏 23/30/47%、固定字段 | `prompts.js` | L1（提示词内容） |
| 品牌 | `SLEEPYZONE / CHARACTER LAB`、面板名、topbar、kicker | `prompts.js`、`client.js`、locale | L1 + locale；**卡面仍是旧名，发布前必须统一** |
| UI 文案 | 约 900 处中文：tab、按钮、占位、toast、错误、确认、日期格式 | `client.js` | locale（L1），不是插件配置 |
| UI 布局 | 1240 最大宽、约 400 左栏、460 预览/缩略图、断点 | `client.js` CSS | L1；少量暴露为 L2 |
| 历史/缩略图 | 最近 8 张、缩略图 460px | `client.js` | 默认 L1；值 L2 |
| 版本 | `2.6.3` 同时出现在 package.json 和 `CLIENT_VERSION` | `package.json`、`client.js` | 单一来源（L1/发布脚本） |
| 协议/ID | API 前缀、`PANEL_ID`、`NS`、slot、路由 | `index.js`、`client.js` | L0 |
| schema | `library.json` v3、素材 index v1、`assets.schema.json`、`profile.schema.json` | 代码 | L0 |
| Codex 安全参数 | `-s read-only`、`--ephemeral`、`--skip-git-repo-check` | `index.js` | L0，不开放 |
| 数据迁移 | v1/v2 → v3、素材目录兼容、README 品牌替换 | `index.js` | L0 |
| 发布元数据 | `private: true`、`files`、`engines`、license、README 权限 | `package.json` / 仓库 | 发布检查项 |

### 1.3 已知不一致

发布前应先解决：

1. **上传上限不一致**：客户端 20 MiB，宿主 25 MiB，文档写 20 MiB。建议统一为 **20 MiB**，或统一为 25 MiB 并同步 UI/README；只能有一个来源。
2. **客户端超时大于宿主**：客户端 300s，宿主 240s。应由宿主超时派生客户端超时（例如 `imageTimeoutMs + 60_000`），不要两边各写一个数。
3. **版本号三处**：`package.json`、`CLIENT_VERSION`、`/health` 都没有统一；卡面品牌还残留 `CHARACTER LAB`。
4. **日期固定 `zh-CN`**：英文 UI 下日期仍是中文格式。
5. **路径文案硬编码**：加载空态直接写 `~/Documents/character-lab`，改数据目录后文案不跟着变。
6. **`README.md` 权限 600**，`generated_images/` 还在工作区（已被 `.gitignore` 和 `files` 排除，但发布前应清掉）。
7. **`private: true` 与“对外发布”需要明确**：如果只做本地插件安装，保持 private 可以；如果要 npm/市场分发，要改包名、private、engines/peer 依赖。
8. **完整 `prompts.js` 同时被客户端导入**：客户端为了 `buildRenderPrompt`、`ASSET_TYPES` 等加载了全部提示词。发布时建议把渲染提示词组装收归宿主，客户端只接收结构化素材/配置，减少耦合。

---

## 2. 代码配置（L1）

“代码配置”不是让用户改，而是把散落在代码里的产品常量集中、可审查、可版本化。

建议目标结构：

```text
config/
  brand.js          # 产品名、英文名、卡面页眉、面板文案 key
  defaults.js       # 数据目录、模型、超时、上限、历史、缩略图的默认值
  codex.js          # codex exec 参数模板、安全参数、模型/effort 占位
  assets.js         # ASSET_TYPES、ASSET_FIELD_DEFS、schema 映射
  ui.js             # 最大宽、栏宽、预览高度、缩略图、断点、历史展示
  version.js        # 发布脚本生成，host/client 共用
prompts/
  shared.js         # 品牌、安全、成人、负向词、默认服装/鞋履
  card.js
  reference.js
  profile.js
  assets.js
  render.js
schemas/
  assets.schema.json
  profile.schema.json
locale/
  zh.json
  en.json
```

### 2.1 应放进代码配置的内容

| 内容 | 建议文件 | 说明 |
| --- | --- | --- |
| 品牌名、英文名、卡面页眉/页脚、面板/顶栏文案 key | `config/brand.js` + locale | 卡面提示词现在仍是 `SLEEPYZONE / CHARACTER LAB`，必须与 UI 的 `CHARACTER STUDIO` 统一 |
| 默认数据目录、模型、effort、超时、上限、历史、缩略图 | `config/defaults.js` | 同一份默认值供 Config schema 和客户端 fallback 使用 |
| Codex 参数模板和安全参数 | `config/codex.js` | `-s read-only`、`--ephemeral`、输出路径解析留在代码 |
| 素材类型/字段 key/顺序 | `config/assets.js` | 数据契约，UI label/hint 从 locale 取 |
| 角色卡/素材图/角色图的提示词 | `prompts/*.js` | 基础安全、版式、负向词、默认服装/鞋履；**完整提示词不开放给用户** |
| 额外排除道具的基础列表 | `prompts/shared.js` | 工牌、平板、书、手机等；L2 只允许追加 |
| UI 布局/尺寸/断点/缩略图算法 | `config/ui.js` | 460px、最大宽、栏宽、预览高度 |
| 版本 | `config/version.js` | 发布脚本从 package.json 生成；client 显示、prompts `?v=` 缓存键、`/health` |
| 素材/角色 schema | `schemas/` | 数据契约，不配置 |
| 全部 UI 文案 | `locale/zh.json`、`locale/en.json` | 现在 900 处中文散在 client.js；发布前至少把主流程抽干净 |
| 发布元数据 | `package.json` / README / icon / LICENSE | 见第 5 节 |

### 2.2 必须留在代码（L0）的内容

不要把下面这些放进插件配置，否则升级、安全和数据兼容都会失控：

- API 前缀、面板 ID、slot、`NS`、包名。
- `library.json` / 素材 index 的 `schemaVersion`、迁移函数、字段 key。
- 路由、鉴权、`connection.admit`、路径穿越校验、原子写入、图片头识别。
- Codex 的 `-s read-only`、`--ephemeral`、`--skip-git-repo-check`、输出路径校验。
- 成人/非性化、不得复制品牌/IP、卡面固定版式等安全与质量规则。
- 完整提示词、schema、素材类型/字段的语义。
- 用户数据内容、图片文件、角色/素材/角色图记录。

### 2.3 提示词的边界

建议把提示词拆成“代码内的版本化模板”，只开放少量安全旋钮：

- 开放：额外排除道具列表（追加）、模型、effort、超时、默认选中类型。
- 不开放：整段 prompt、卡面版式、成人/安全规则、素材 schema 字段。
- 如果以后要做“风格预设”，预设本身进 `prompts/presets/`，配置只选择 `preset` 名称；不要允许任意 prompt 文件路径。

---

## 3. 插件配置（L2）

### 3.1 DSH 机制

> 当前首版实现：插件是本地 linked bundle，不额外依赖 schemastery，因此用 `settings.js` 做同样的字段校验和默认值；打包发行时可把同一组默认值包装成 DSH `Config` schema，行为不变。


按 DSH Host plugin 约定：

- `index.js` 用 `export function apply(ctx, config)`，并导出 `Config` schema（schemastery `z.object`，带默认值和 JSDoc）。
- 用户在 profile 的 `cordis.patch.yml` 对应 row 写 `config`。
- 配置变化会重启插件；`apply` 重建状态。
- 用户 patch 层在升级后保留；匹配 override 会**整体替换** `config`，不是深合并，所以文档要提醒写全。
- 如需应用内改配置，后续用 `ctx.get('configEditor')` 的 `edit(entry, ...)`；第一版可以先只支持 YAML。
- 插件配置不放 secret。Codex 登录由 Codex CLI 自己管理；未来若有 API Key，用 `ctx.credentials`，不要放 Config。

示意（实现时以 DSH 当前版本的 `Config` API 为准）：

```js
export const Config = z.object({
  libraryDir: z.string().default('~/Documents/character-lab'),
  imageModel: z.string().default('gpt-6-sol'),
  imageTimeoutMs: z.number().min(30_000).max(900_000).default(240_000),
  // ...
})

export function apply(ctx, config) {
  const resolved = resolveSettings(config)
  // ...
}
```

`cordis.patch.yml` 示例：

```yaml
- insert:
    - id: character-lab
      name: '@local/sleepy-character-lab'
      config:
        libraryDir: ~/Documents/character-lab
        imageModel: gpt-6-sol
        analysisModel: gpt-6-sol
        imageTimeoutMs: 240000
        analysisTimeoutMs: 180000
        maxUploadBytes: 20971520
        allowRemoteImageFetch: true
        allowLocalImagePaths: true
```

### 3.2 建议字段

默认值是建议值，最终以产品决定为准。

| 字段 | 类型 | 默认 | 作用 | 客户端可见 | 优先级 |
| --- | --- | --- | --- | --- | --- |
| `libraryDir` | string | `~/Documents/character-lab` | 角色库/素材库根目录 | 是（目录展示） | P0 |
| `codexCommand` | string | 空＝自动查找 | Codex 可执行文件 | 否 | P0 |
| `codexHome` | string | 空＝`~/.codex` | Codex home/生成图目录 | 否 | P0 |
| `imageModel` | string | `gpt-6-sol` | 卡/参考图/素材图/角色图 | 可选 | P0 |
| `analysisModel` | string | `gpt-6-sol` | 素材解析/资料补全 | 可选 | P0 |
| `imageReasoningEffort` | `low`/`medium`/`high` | `low` | 图片生成 effort | 否 | P0 |
| `analysisReasoningEffort` | `low`/`medium`/`high` | `low` | 文本/视觉解析 effort | 否 | P0 |
| `imageTimeoutMs` | number | `240000` | 图片生成超时；客户端超时由此派生 | 是（只读） | P0 |
| `analysisTimeoutMs` | number | `180000` | 素材解析超时 | 是（只读） | P0 |
| `profileTimeoutMs` | number | `120000` | 资料补全超时 | 是（只读） | P0 |
| `maxUploadBytes` | number | `20971520`（20 MiB） | 参考图上传上限；客户端/宿主共用 | 是 | P0 |
| `maxPromptChars` | number | `6000` | 生成提示词上限 | 否 | P0 |
| `maxRecentRenders` | number | `8` | 最近生成展示数 | 是 | P1 |
| `thumbnailMaxSide` | number | `460` | 素材缩略图边长 | 是 | P1 |
| `allowRemoteImageFetch` | boolean | `true` | 是否允许 URL 抓图 | 是（隐藏入口） | P0 |
| `allowLocalImagePaths` | boolean | `true` | 是否允许本地路径导入参考图 | 是（隐藏入口） | P0 |
| `extraExcludedProps` | string[] | `[]` | 追加到基础负向道具列表 | 否 | P1 |
| `defaultAssetTypes` | enum[] | 全部四类 | 入库默认勾选；后续可做 | 是 | P1 |

不建议放进插件配置的字段：

- `maxJsonBodyBytes`、`maxReferencePromptChars`、`ID_PATTERN`：内部约束，跟协议绑定。
- `codexArgs`、任意 prompt、schema 路径：安全/质量/升级风险。
- `brandName`、`panelId`、`apiPath`：产品契约；如需白标，单独做品牌构建，不要混进运行时配置。
- `configVersion`：schemastery 默认值 + 兼容字段即可；不要为配置再造版本号。
- 任何 secret。

### 3.3 合并、校验、生效

- **优先级**：插件 `config` > 环境变量（仅开发回退）> `config/defaults.js`。  
  环境变量保留 `SCL_LIBRARY_DIR`、`CODEX_COMMAND`、`CODEX_HOME` 作为开发/CI 回退，README 注明“正式安装用插件配置”。
- **校验**：
  - 路径支持 `~`，解析为绝对路径；必须是可创建目录；不允许空字符串。
  - 模型名非空；effort 枚举。
  - 超时范围建议 30s–15min；上传 1MiB–100MiB；prompt 1k–50k；history 1–50；thumbnail 128–1024。
  - `defaultAssetTypes` 必须是 `ASSET_TYPES` 子集。
  - 无效配置在激活时直接报错，不要静默 fallback 到默认值；用户需要知道。
- **生效**：普通字段修改重启插件；文档写“改完需重启/刷新”。`volatile()` 只用于以后不需要重建状态的字段，第一版不用。
- **升级**：新增字段给默认值；不改名/不删除已发布字段；必须改名时保留旧名 alias。
- **安全**：`codexCommand` 是用户指定的本机可执行文件；`libraryDir` 是用户目录；`allowLocalImagePaths` 允许读本机文件；`allowRemoteImageFetch` 有 SSRF 风险。README 必须明确这些开关的边界。

### 3.4 客户端如何拿到配置

客户端不能读 `cordis.patch.yml`，新增：

```http
GET /plugin/sleepy-character-lab/api/config
```

返回只读、无 secret 的有效配置，例如：

```json
{
  "version": "2.6.3",
  "libraryDir": "/Users/.../Documents/character-lab",
  "maxUploadBytes": 20971520,
  "maxRecentRenders": 8,
  "thumbnailMaxSide": 460,
  "imageTimeoutMs": 240000,
  "allowRemoteImageFetch": true,
  "allowLocalImagePaths": true,
  "assetTypes": ["hair", "outfit", "shoe", "pose"]
}
```

- 客户端启动时拉取；失败时用 `config/defaults.js` 的 fallback。
- 上传校验、渲染 abort、最近生成数量、缩略图尺寸、URL/本地路径入口都由它驱动，删掉客户端重复常量。
- `/health` 也加 `version`，方便诊断。
- 配置变化重启插件后，客户端刷新即可；不做实时推送。

### 3.5 配置 UI

第一版（发布）可以先只文档化 YAML。第二版再加“设置”：

- 用 DSH `configEditor` 写入 profile patch，保留用户其他配置。
- 只暴露安全字段（数据目录、模型、超时、上限、能力开关）。
- 改数据目录、模型、超时提示“需要重启插件”。
- 不提供完整 prompt 编辑。

---

## 4. 客户端/UI 侧的配置化

这里主要是**代码配置 + locale**，不是插件配置：

| 内容 | 现在 | 目标 |
| --- | --- | --- |
| 主流程文案 | 900 处中文在 `client.js` | `locale/zh.json` / `en.json`，按页面/组件 key |
| 日期格式 | `Intl.DateTimeFormat('zh-CN')` | 跟随 DSH locale 或配置 |
| 数据目录文案 | 硬编码 `~/Documents/character-lab` | 用 `/config`/`/assets` 返回的 `libraryDir` |
| 上传上限 | 三处 20MiB | `/config.maxUploadBytes` |
| 渲染超时 | 300000 | `/config.imageTimeoutMs + 60_000` |
| 最近生成 | 8 | `/config.maxRecentRenders` |
| 缩略图 | 460 | `/config.thumbnailMaxSide` |
| 品牌行/kicker | `client.js` 硬编码 | `config/brand.js` + locale |
| 版本 | `CLIENT_VERSION` 2.6.3 | `config/version.js` 或 `/config.version` |
| 布局尺寸 | CSS 硬编码 | `config/ui.js` / CSS 变量 |

完整 UI 文案抽取可以放到 P1；但发布前至少把主流程、错误、空态、确认、日期格式抽干净，否则英文 DSH 下仍是中文 UI。

---

## 5. 发布检查清单

### 5.1 配置/代码（P0）

- [ ] 新增 Host `Config` schema；`apply(ctx, config)` 真正使用。
- [ ] `libraryDir`、`codexCommand`、`codexHome` 从环境变量升级为配置字段；环境变量仅回退。
- [ ] `imageModel`、`analysisModel`、effort、三个超时进配置。
- [ ] 统一 `maxUploadBytes`（建议 20 MiB）并让客户端/宿主共用。
- [ ] `maxPromptChars` 进配置；内部 JSON/ID 限制留在代码。
- [ ] 新增 `GET /config`；客户端去掉重复常量。
- [ ] `/health` 返回 `version`。
- [ ] 版本单一来源；client 版本、prompts 缓存键、docs 版本由发布脚本同步。
- [ ] 卡面页眉从 `CHARACTER LAB` 改成统一品牌（`CHARACTER STUDIO`）。
- [ ] `README` 写清配置表、优先级、重启要求；环境变量标为开发回退。
- [ ] 配置示例加入 `cordis.patch.yml` 或 README。
- [ ] 清理 `generated_images/`；`README.md` 权限改 644。
- [ ] 明确 `private: true` 是否发布 npm；如需发布，补 `engines.dsh`/peer、包名、files。
- [ ] `files` 包含新增的 config/prompts/schemas/locale/docs；`npm pack --dry-run` 检查。
- [ ] 用干净 profile 安装一次，不依赖链接目录；验证默认配置、数据目录创建、重启。

### 5.2 发布质量（P1）

- [ ] `prompts.js` 拆成 `prompts/*`；品牌/安全/负向词/默认服装鞋履集中。
- [ ] 客户端不再加载全部提示词；渲染 prompt 由宿主组装，客户端只传结构化选择。
- [ ] `ASSET_TYPES`/`ASSET_FIELD_DEFS` 与 schema 单一来源，labels 进 locale。
- [ ] UI 全部主流程文案进 locale；英文 UI 无中文残留（提示词内容除外）。
- [ ] `extraExcludedProps`、`defaultAssetTypes`、`maxRecentRenders`、`thumbnailMaxSide` 开放。
- [ ] 配置 UI（configEditor）或至少设置文档。
- [ ] 配置无效、路径不可写、Codex 不可用的错误提示。
- [ ] 数据迁移/旧库兼容测试；改 `libraryDir` 不迁移，文档说明。
- [ ] 远程抓图/本地路径开关的 UI 隐藏和宿主拒绝。
- [ ] 隐私说明：Codex CLI 会把参考图发给模型服务；本地库不外传，但生成不是离线。

### 5.3 后续（P2）

- [ ] 风格预设、按素材类型默认值、批量出图。
- [ ] 配置迁移/兼容别名。
- [ ] 插件市场/版本兼容/自动更新。
- [ ] 主题和更多 locale。

---

## 6. 验收用例

1. `libraryDir=/tmp/scl-config-test`：启动后角色/素材/图都落在该目录；空态显示该路径。
2. `imageModel` 改为不可用模型：生成报可读错误，不崩溃。
3. `imageTimeoutMs=30000`：客户端约 90s 后 abort，宿主 30s 后报超时。
4. `maxUploadBytes=1048576`：客户端在上传前拒绝 1.1MB 图片；宿主也拒绝绕过客户端的请求。
5. `allowRemoteImageFetch=false`：素材库不显示 URL 输入；直接调 `/assets/fetch` 被拒绝。
6. `allowLocalImagePaths=false`：参考图不显示本地路径；`/reference/import` 被拒绝。
7. `extraExcludedProps=["雨伞"]`：素材/角色图提示词里出现追加排除项；基础负向列表仍在。
8. 配置写错（负数超时/未知 effort）：插件的配置校验报错；不会用坏值运行。
9. 客户端 `/config` 不含 `codexCommand`、路径 secret 或任何 prompt。
10. 版本：改 package.json 后 client 顶栏、`/health`、prompts 缓存键一致；没有第二处手写版本。
11. 卡面页眉与 UI 品牌一致。
12. `npm pack --dry-run` 文件清单完整；干净 profile 安装可用；旧库仍可读。

---

## 7. 风险与取舍

- **不要把完整 prompt 变成用户配置**：图像质量和安全规则会分叉，升级无法回滚；只开放追加型旋钮。
- **客户端/宿主配置漂移**：所有共享值从 `/config` 来，客户端只留 fallback；禁止两边各写一份。
- **配置改了要重启**：文档必须写；不要让用户以为保存即生效。
- **路径配置的安全边界**：`libraryDir`、本地路径导入、远程 URL、Codex 命令都是本机执行面；发布说明要写清。
- **模型可用性**：`gpt-6-sol` 是当前默认；用户环境可能没有，错误提示要指向配置。
- **DSH Config API 版本**：实现时用当前安装版的 `cordis_inspect_query`/包 README 校验 `Config` 写法、`configEditor` 和 `schemastery` 依赖，不要凭记忆写。
- **代码配置不是用户配置**：品牌、版式、schema、提示词仍随插件版本走；这样升级可控。

---

## 8. 实施顺序建议

1. **P0 配置骨架**：Config + defaults + `/config` + libraryDir/codex/models/timeouts/upload/capabilities + README/示例。
2. **P0 发布清理**：品牌、版本单一来源、上限统一、README 权限、私有/发布决策、干净 profile 验收。
3. **P1 代码配置拆分**：prompts 拆分、asset taxonomy、ui.js、locale 主流程、配置 UI。
4. **P2**：风格预设、批量、更多平台。

P0 完成前不建议对外发布：现在用户改数据目录/模型只能靠环境变量，客户端和宿主上限不一致，且卡面品牌仍是旧名。
