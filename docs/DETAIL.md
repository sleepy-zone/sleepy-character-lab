# 角色实验室 / Character Lab

SleepyZone Character Lab 在 DeepSeek Harness 里做两件事：

1. **角色卡**：一张参考图 + 可选的基本信息 → 一张可复用的初始角色卡。
2. **素材库**：一张参考图 → 拆出发型、服装、姿势三类素材，各生成一张白底素材图并入库。

两个页面共用侧边栏入口，顶部标签切换。

## 角色卡

```text
上传参考图（必填）
→ 填写基本信息（全选填）
→ 点「生成角色卡」
→ 预览、复制、下载
```

参考图是人物身份的唯一依据；基本信息（姓名、性别、年龄、地区、身高、职业、爱好、性格）只补足参考图没有说明的部分。

输出一张横版 4:3、目标 4K 的初始角色卡，固定版式：页眉档案栏、左侧全身与身高尺、中间三视图与比例线稿、右侧头部三视图与细节、6 格表情。最近生成保留 12 张。

## 素材库

### 入库

```text
上传参考图 / 粘贴图片 URL
→ 勾选发型 / 服装 / 姿势
→ 点「解析参考图」
→ 校对解析出的名称、描述、prompt、字段
→ 点「生成选中 N 项」
→ 三类白底素材图依次入库
```

一张参考图默认解析出三类；不想入库的类型可以取消勾选。解析和出图都走本机 Codex，一次只跑一个任务。

新图的形态：

- **发型**：光滑、无五官的米白色人台头和肩颈，四分之三正面；只展示发型。
- **服装**：隐形人台（ghost mannequin）上的正面全身服装展示；不出现人体、脸、头发或皮肤。
- **姿势**：中性、哑光灰、无五官的关节人偶复刻姿势；全身，不强调性别和解剖细节。

三类图都是 3:4 竖版、暖白无缝背景，目标 1086×1448 或更高。生成时使用参考图作为结构依据，但不复制原人物身份、背景、文字或排版。

### 库

「素材库」子页按类型浏览、搜索、查看详情：

- 类型筛选：全部 / 发型 / 服装 / 姿势
- 搜索名称、描述、标签或 prompt
- 详情：大图、描述、结构化字段、英文 prompt、复制图片、复制 prompt、删除
- 「复制路径」得到库目录，方便其他项目引用

## 库文件

```text
~/Documents/character-lab/
  library.json                 # 角色卡草稿和卡列表
  images/                      # 角色卡和角色参考图
  library/                     # 素材库
    index.json                 # 汇总：各类型索引路径和数量
    README.md                  # 格式说明
    hair/index.json            # 发型
    hair/images/
    hair/thumbs/               # 460px WebP 缩略图
    outfit/index.json          # 服装
    outfit/images/
    outfit/thumbs/
    pose/index.json            # 姿势
    pose/images/
    pose/thumbs/
    _sources/                  # 参考图来源，不参与展示
```

每个类型索引：

```json
{
  "schemaVersion": 1,
  "type": "hair",
  "updatedAt": "2026-12-02T00:00:00.000Z",
  "items": [
    {
      "id": "hair_...",
      "name": "侧分短波波头",
      "nameEn": "Side-Parted Short Bob",
      "desc": "中文描述",
      "prompt": "英文复用片段",
      "tags": ["短发", "侧分"],
      "fields": { "length": "下颌附近", "bangs": "侧分", "texture": "略蓬松", "color": "深棕色", "styling": "自然侧分" },
      "image": "hair/images/hair_....png",
      "thumb": "hair/thumbs/hair_....webp",
      "width": 1086,
      "height": 1448,
      "source": { "image": "_sources/ref_....png", "url": "" },
      "createdAt": "2026-12-02T00:00:00.000Z",
      "updatedAt": "2026-12-02T00:00:00.000Z"
    }
  ]
}
```

- `image`、`thumb` 和 `source.image` 都相对于 `library/`
- 其他项目直接读 `index.json`，按 `fields` 或 `prompt` 使用
- 参考图原样保存在 `_sources/`，方便追溯；不参与素材展示
- 入库后浏览器会生成 460px WebP 缩略图，列表用缩略图，详情用原图

## 生成方式

角色卡和素材图都走本机 Codex CLI：

```text
浏览器 → 同源 Host API → codex exec → 图片/JSON → 写本地库 → 返回浏览器
```

- 需要本机已安装并登录 Codex CLI，`codex` 在 PATH 中
- 角色卡：一次一张，通常 30–90 秒
- 素材库：一次解析约 20–40 秒，每张素材图约 30–90 秒
- 生成时请保持页面打开
- 不保存 API Key；不把图片上传到第三方图床
- 生成内容仍受 Codex / 模型服务的内容政策约束

## 修改提示词

角色卡版式、素材解析和素材图规则都在 [prompts.js](../prompts.js)。

| 想改的内容 | 对应位置 |
| --- | --- |
| 角色卡字段 | `PROFILE_FIELDS` |
| 角色卡版式、妆发、用光 | `buildCardPrompt` |
| 素材类型和字段 | `ASSET_TYPES`、`ASSET_FIELD_DEFS` |
| 参考图解析指令 | `buildAssetAnalysisPrompt` |
| 素材图指令 | `buildAssetImagePrompt` |
| 发给 Codex 的外层指令 | `buildCodexImagePrompt`、`buildAssetCodexInstruction` |
| 解析结果的 JSON Schema | `assets.schema.json` |

模型名称与思考强度在 `index.js` 的 Codex 调用参数里。

## 边界

- 只做角色卡和素材库，不做换装合成、云同步、账号或付费
- 素材库一次处理一张参考图，一张图默认出三类
- 只支持成年角色；不生成裸露、性化或色情内容
- 参考图必须是你有权使用的图片；不复制品牌标志或现有 IP
- 素材图不保留原人物身份、背景和文字
