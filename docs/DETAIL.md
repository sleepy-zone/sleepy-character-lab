# 角色实验室 / Character Lab

SleepyZone Character Lab 是 DeepSeek Harness 里的初始角色卡生成器。

它只做一件事：**一张参考图 + 可选的基本信息 → 一张可复用的角色卡。**

## 使用

```text
上传参考图（必填）
→ 填写基本信息（全选填）
→ 点“生成角色卡”
→ 预览、复制、下载
```

参考图是人物身份的唯一依据：脸型、五官、发型、肤色、体型和年龄感都以它为准。基本信息只用来补足参考图没有说明的部分。

基本信息包含：姓名、性别、年龄、地区、身高、职业、爱好、性格。留空不会影响生成。

“补充要求”可以写版式内的额外约束，例如“保留参考图的短发”“职业感更强”“不要戴饰品”。

## 输出

一张横版 4:3、目标 4K 的初始角色卡：

- 页眉：`SLEEPYZONE / CHARACTER LAB`、角色名、`INITIAL CHARACTER CARD`
- 右侧档案栏：年龄、地区、身高、职业、爱好
- 左栏：正面全身、身高尺和头身比
- 中栏：正面 / 左侧 / 背面全身 + 身体比例线稿
- 右栏：头部三视图、细节图、6 格表情
- 全卡统一素色运动内衣和平角短裤、赤足
- 页脚：`SAME PERSON / SAME BODY / INITIAL CHARACTER CARD`

最近生成会保留最多 12 张，可以回看、复制、下载或删除。

## 生成方式

生成走本机 Codex CLI：

```text
浏览器
→ POST /plugin/sleepy-character-lab/api/generate
→ Host 启动 codex exec
→ 把参考图作为 -i 附件
→ 读取生成的图片
→ 以二进制返回浏览器
→ 存入本地库 images/
```

- 需要本机已安装并登录 Codex CLI，`codex` 在 PATH 中
- 一次只跑一个任务，通常 30–90 秒
- 生成时请保持页面打开
- 参考资料和基本信息在浏览器本地；使用 Codex 生成时提示词会交由本机 Codex 的模型服务处理

## 本地数据

```text
~/Documents/character-lab/
  library.json          # schemaVersion 2：draft + cards
  images/               # 参考图和生成的卡图，原样保存
```

- 可用 `SCL_LIBRARY_DIR` 覆盖目录
- 图片支持 PNG / JPG / WebP，按实际格式存储
- 旧版 `schemaVersion: 1` 的角色库会在读取时自动迁移：卡图保留为最近生成，最近编辑的角色模板转成草稿
- 生成结果不压缩，保留 Codex 返回的原始图片

## 修改提示词

角色卡版式、妆发、用光和参考图规则都在 [prompts.js](../prompts.js)。

| 想改的内容 | 对应位置 |
| --- | --- |
| 表单字段 | `PROFILE_FIELDS` |
| 角色卡版式、页眉、栏位、细节和用光 | `buildCardPrompt` |
| 发给 Codex 的外层指令 | `buildCodexImagePrompt` |
| 旧模板到结构化字段的迁移 | `profileFromTemplate` |

修改后重载插件，让面板和宿主一起读取新版文件。模型名称与思考强度在 `index.js` 的 Codex 调用参数里。

## 边界

- 只生成初始角色卡，不做换装、姿势库、衍生图或模板库
- 不做云同步、账号、付费
- 不生成裸露、性化或色情内容；只支持成年角色
- 参考图必须是你有权使用的图片

## 已移除

- 角色列表和多角色编辑器
- 服装库、鞋履库、配饰库、姿势库、机位库、表情库
- 衍生角色图
- Codex 模板补全和“换外观”
- 模板页
- JSON 导入 / 导出、文件夹备份
- Markdown 规格板
