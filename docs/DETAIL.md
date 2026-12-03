# 角色铸造所 / Character Foundry

SleepyZone Character Foundry（角色铸造所）在 DeepSeek Harness 里做三件事：

1. **角色卡**：管理角色列表；新建角色时支持上传参考图、用 Codex 生成参考图，或直接输入本地图片路径；补全基本信息，再生成角色卡。
2. **素材库**：从参考图拆出发型、服装、姿势三类素材，生成白底素材图并入库。
3. **角色图**：选一张角色卡或上传图片，配上素材和其他信息，生成一张新的角色图。

三个页面共用侧边栏入口，顶部标签切换。

## 角色卡

### 角色列表

打开插件默认进入「角色」列表：

- 角色卡封面、姓名、年龄 / 地区 / 职业
- 草稿角色显示「草稿 · 未生成角色卡」
- 搜索姓名、地区、职业
- 新建、打开、删除
- 按最近修改排序

### 新建角色：第一步 参考图

第一步是左右两栏：左边选来源，右边展示参考图；顶部有明确的「← 返回列表 / 下一步：基本信息 →」。

参考图必填，三种来源：

- **上传**：拖入或选择 PNG / JPG / WebP，20 MB 内。
- **Codex 生成**：输入角色提示词，例如「日本女性，28 岁，齐颈短发，摄影师，米色背景，全身正面参考图」；Codex 生成一张干净的身份参考图。
- **本地路径**：输入绝对路径、`~/...` 或 `file://` 路径；Host 读取后复制进本地库。

参考图会作为角色身份依据。设置后点「下一步：基本信息」。

### 新建角色：第二步 基本信息 + 生成

- 8 个字段：姓名、性别、年龄、地区、身高、职业、爱好、性格
- **Codex 补全**：完全由 Codex 生成，只补空字段，不覆盖已填内容
- 补全时会参考第一步的参考图提示词和参考图本身作为背景知识；名称仍按地区文化生成
- 第二步顶部有「← 上一步：参考图 / 生成角色卡 →」
- 姓名按地区文化生成：地区填「日本」→ 日式姓名；填「成都 / 中国」→ 中文姓名；填「巴黎 / 法国」→ 法文名；填「纽约 / 美国」→ 英文名
- 年龄保持成年；身高和职业、爱好、性格与整体设定协调
- 补充要求（选填）
- 点「生成角色卡」→ 横版 4:3 初始角色卡

已有角色直接打开到第二步。没有参考图也能查看已有卡、修改资料和补全信息；设置参考图后才能重新生成。重新生成会替换旧卡。

## 素材库

### 入库

```text
上传参考图 / 粘贴图片 URL
→ 勾选发型 / 服装 / 姿势
→ 点「解析参考图」
→ 校对名称、描述、prompt、字段
→ 点「生成选中 N 项」
→ 三类白底素材图依次入库
```

新图形态：

- **发型**：无面人台头，四分之三正面
- **服装**：隐形人台，正面全身
- **姿势**：灰色关节人偶，全身

三类图都是 3:4 竖版、暖白无缝背景，目标 1086×1448 或更高。参考图只作为结构依据，不复制原人物身份、背景、文字或排版。

解析和出图会明确忽略工牌、挂绳、工作牌、平板、书、手机、杯子、包和手持道具；即使参考图里出现，也不会写进素材字段，也不会画进新图。

### 库

- 类型筛选、搜索、详情、复制图片 / prompt、删除
- 列表使用 460px WebP 缩略图，详情用原图
- 「复制路径」得到库目录

## 角色图

顶部「角色图」tab：

- **角色参考（可选）**：
  - 选择角色库里的角色卡
  - 或上传自己的图片（角色卡 / 参考图）
  - 不选也可以生成
- **素材（可选）**：发型 / 服装 / 姿势各选一个；只选一个也可以
- **其他信息（可选）**：场景、光线、表情、风格等
- 点「生成角色图」

输出是一张新的角色图，不是角色卡：3:4 竖版、单人、全身或七分身，保留角色的脸、肤色、身高和体型；不会复制参考图的卡面排版、多视图或文字。

没有选择服装素材时，默认给角色穿简洁、日常、非暴露的服装，不会沿用角色卡里的运动内衣。

最近生成最多显示 8 张；生成记录存在 `library.json` 的 `renders` 里，图片存在 `images/`。

## 本地数据

```text
~/Documents/character-lab/
  library.json                 # 角色卡：schemaVersion 3
  images/                      # 角色卡、角色参考图
  library/                     # 素材库
    index.json
    README.md
    hair/index.json
    hair/images/
    hair/thumbs/
    outfit/index.json
    ...
    _sources/
```

### 角色卡库

`library.json`：

```json
{
  "schemaVersion": 3,
  "characters": [
    {
      "id": "char_...",
      "profile": {
        "name": "佐藤美咲",
        "gender": "女",
        "age": "28 岁",
        "region": "日本",
        "height": "160 cm",
        "occupation": "摄影师",
        "hobbies": "街头摄影、暗房冲洗",
        "personality": "细心沉静，善于观察"
      },
      "notes": "",
      "referenceImageId": "img_...",
      "referenceSource": "generated",
      "referencePrompt": "日本女性，28 岁，齐颈短发，摄影师……",
      "card": {
        "imageId": "img_...",
        "prompt": "...",
        "width": 1448,
        "height": 1086,
        "createdAt": "2026-12-02T07:35:00.000Z"
      },
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```

- 一个角色一张当前角色卡；重新生成替换旧卡
- `referenceSource`：`upload` / `generated` / `path`
- `renders`：最近生成的角色图记录，字段包括 `imageId`、`prompt`、`characterId`、`characterName`、`sourceType`、`assetIds`、`assetLabels`、`notes`、`createdAt`
- 旧 v2（draft + cards）会在读取时迁移成每个卡一个角色；旧 v1 先迁移到 v2 再迁移到 v3
- 旧草稿如果和已有角色同名，不重复创建

### 素材库

每个类型 `index.json` + 图片 + 缩略图，条目包含 `name`、`nameEn`、`desc`、`prompt`、`tags`、`fields`、`image`、`thumb`、`source`。格式说明由 `library/README.md` 自动生成，其他项目直接读 JSON。

## 网络参考图

素材库支持 `POST /assets/fetch` 抓取网络图片；只允许 `http/https`，20 秒超时、25 MB 上限，按文件头识别 PNG / JPG / WebP。

## 生成方式

角色卡、参考图、素材图都走本机 Codex CLI：

- 需要本机已安装并登录 Codex CLI，`codex` 在 PATH 中
- 角色卡：一次一张，通常 30–90 秒
- Codex 参考图：通常 30–90 秒
- 基本信息补全：通常 20–40 秒
- 素材库：解析 20–40 秒，每张素材图 30–90 秒
- 生成时请保持页面打开
- 不保存 API Key；不把图片上传到第三方图床

## 修改提示词

角色卡、参考图、基本信息补全和素材图规则都在 [prompts.js](../prompts.js)。

| 想改的内容 | 对应位置 |
| --- | --- |
| 角色卡字段 | `PROFILE_FIELDS` |
| 角色卡版式、妆发、用光 | `buildCardPrompt` |
| 参考图生成 | `buildReferencePrompt`、`buildReferenceCodexInstruction` |
| 基本信息补全 | `buildProfileCompletePrompt`、`profile.schema.json` |
| 素材类型和字段 | `ASSET_TYPES`、`ASSET_FIELD_DEFS` |
| 素材解析 | `buildAssetAnalysisPrompt`、`assets.schema.json` |
| 素材图 | `buildAssetImagePrompt`、`buildAssetCodexInstruction` |

模型名称与思考强度在 `index.js` 的 Codex 调用参数里。

## 边界

- 只做角色卡、素材库和角色图，不做云同步、账号或付费
- 角色卡只支持成年角色；不生成裸露、性化或色情内容
- 参考图必须是你有权使用的图片；不复制品牌标志或现有 IP
- 素材库一次处理一张参考图，一张图默认出三类
- 素材库入库后暂不支持改元数据，只能删除重做
