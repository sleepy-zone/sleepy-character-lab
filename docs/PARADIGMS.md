# 角色生成范式 v0.1

> 从 Mio 设计档案、服装提示词库、AI 绘图素材库三套数据中抽取的**可复用结构**。  
> 只使用分类、字段和方法，不复制原站图片、原提示词或第三方角色。

- 状态：分析稿
- 日期：2026-11-30
- 用途：Character Lab 的默认范式、模板与提示词编译器
- 合规前提：成年角色；原创或有明确授权的角色；不使用真实人物、现有 IP 或第三方素材

---

## 0. 一句话结论

三个库真正可复用的不是“图”，而是三种拆分方式：

- **Mio**：同一角色 × 九宫格 × 固定/可变分层
- **服装库**：一件衣服 × 六个结构段 × 风格族
- **AI 素材库**：脸/姿势/服装的检索分类 × 四个姿势系列 × 五个机位

把它们合起来，得到一条角色生成公式：

```text
身份锁定 + 身体参数 + 服装语法 + 姿势镜头 + 场景光线 + 渲染提示词
```

---

## 1. 三个库各拿什么

| 库 | 数据规模 | 最值得拿的部分 | 不拿的部分 |
| --- | --- | --- | --- |
| Mio 设计档案 | 54 卷 / 493 件：发型 72、服装 153、姿势 268 | 九宫格组织、固定/可变、英文 prompt + 中文对照、卷/件归档 | 图片、原 prompt 原文、原角色 |
| 服装提示词库 | 48 套 / 2 位设计师 / 15 个风格族 | 外套 / 主服装 / 腿部 / 鞋履 / 配饰 / 材质六段式；风格公式；色卡；结构细节 | 设计图、试穿图、原提示词 |
| AI 绘图素材库 | 脸 1,499、姿势 288 组 / 1,439 张、服装 1,407 | 脸/造型分区、四种姿势系列、五个机位、季节/场景分类、中英标签 | 缩略图、原图、作者角色 |

### 1.1 Mio 的范式

- 一卷 = 一个主题
- 一件 = 一个可复用的变量
- 一条 prompt = 主体 + 构图 + 特征 + 背景
- 九宫格 = 同一角色下九个可比较的变体

**可立即用的规则**：

1. 同一张角色卡只改一个变量。
2. 每个变体都带中文解释，不只存英文 prompt。
3. 先固定脸和发型，再换服装/姿势。
4. 九宫格不要指望模型一次画对；先生成 9 张单图，再排版。

### 1.2 服装库的范式

每套衣服拆成六段：

```text
外套 / 主服装 / 腿部 / 鞋履 / 配饰 / 材质与细节
```

一套衣服还有一个“风格公式”：

```text
家族（如暗黑朋克） × 风格 A × 风格 B × 季节/场景
```

以及一组可执行参数：

- 轮廓
- 层次
- 面料
- 工艺细节
- 配色（建议 3–5 个色，带 hex）
- 配饰

**可立即用的规则**：

1. 不要写“好看的裙子”，写“钟形三层荷叶边迷你裙，三层各自独立叠放”。
2. 先写轮廓，再写层次，再写面料，最后写细节。
3. 配色用比例描述，不要只列颜色名。
4. 同一套衣服至少写一个“结构记忆点”（例如三层裙摆、束身腰封、裂心符号）。

### 1.3 AI 素材库的范式

**脸**

- 分区：脸部特写 / 造型
- 发型长度：短发 / 中发 / 中长发 / 长发
- 每条素材带中文造型描述、日文原文、标签

**姿势**

- 四个系列：全身标准 / 全身表现型 / 上半身 / 双人互动
- 每个姿势五个机位：正面 / 俯视 / 仰视 / 侧面 / 斜 45°
- 每个姿势还有分类：站立、坐姿、跪立、躺卧、蹲姿、前倾、后仰、扭转等

**服装**

- 季节：春 / 夏 / 秋 / 冬
- 场景：派对 / 泳装 / 度假等
- 每条带中英关键词、颜色、单品、材质标签

**可立即用的规则**：

1. 同一个姿势至少生成正面 / 侧面 / 斜 45° 三个机位。
2. 先定“站 / 坐 / 跪 / 躺 / 蹲”，再定手和头。
3. 服装先定季节/场景，再定家族。
4. 标签用英文，解释用中文，两边都保留。

---

## 2. 总公式

```text
[主体] + [身份锁定] + [身体参数] + [服装语法] + [姿势镜头] + [场景光线] + [渲染] + [负面]
```

建议顺序：

1. 主体与年龄（成年）
2. 身份锁定（脸、眼、发、体型、肤色、标志）
3. 服装（轮廓 → 层次 → 面料 → 细节 → 配色）
4. 姿势（姿势 → 手 → 头/视线 → 机位 → 构图）
5. 场景与光线
6. 画风与质量
7. 负面提示词

**一次只改一层。**  
同时改脸、衣服、姿势、光线，任何模型都会漂。

---

## 3. Body Token：身体参数表

> 所有角色默认成年。身体描述保持中性、可识别，不写露骨内容。

| 区域 | Token | 可填内容 | 是否锁定 |
| --- | --- | --- | --- |
| 年龄 | age | adult, young adult, mature adult | 是 |
| 性别呈现 | presentation | feminine / masculine / androgynous | 是 |
| 脸型 | face shape | oval, round, angular, square, heart-shaped | 是 |
| 下颌/下巴 | jaw / chin | soft jaw, defined jaw, pointed chin | 是 |
| 颧骨/面颊 | cheeks | high cheekbones, full cheeks, hollow cheeks | 是 |
| 眼睛 | eyes | almond, round, hooded, monolid, upturned | 是 |
| 眼瞳 | iris | dark brown, amber, green, heterochromia | 是 |
| 眉毛 | brows | straight, arched, thick, thin, slanted | 是 |
| 鼻子 | nose | straight, aquiline, button, broad | 是 |
| 嘴/唇 | mouth / lips | full lips, thin lips, cupid's bow | 是 |
| 耳朵 | ears | small, pointed, pierced | 是 |
| 发长 | hair length | short, medium, mid-long, long | 是 |
| 发色 | hair color | black, brown, blonde, silver, dyed | 是 |
| 发质 | hair texture | straight, wavy, curly, coily, glossy | 是 |
| 分缝 | parting | center, side, zigzag, no part | 是 |
| 刘海 | bangs | wispy, blunt, curtain, side-swept, none | 是 |
| 发饰 | hair accessory | ribbon, clip, headband, veil | 可变 |
| 颈部 | neck | short, long, slender | 是 |
| 肩 | shoulders | narrow, broad, square, sloped | 是 |
| 躯干 | torso | short, long, balanced | 是 |
| 胸部 | chest | flat, moderate, full（中性描述） | 是 |
| 腰 | waist | high, natural, defined, straight | 是 |
| 胯 | hips | narrow, balanced, wide | 是 |
| 手臂 | arms | slender, toned, muscular, soft | 是 |
| 手 | hands | small, long-fingered, broad palm | 是 |
| 手指 | fingers | slender, short, knuckle-defined | 是 |
| 腿 | legs | short, long, toned, soft | 是 |
| 脚 | feet | small, narrow, wide | 是 |
| 身高 | height | petite, average, tall | 是 |
| 体型 | build | slim, athletic, curvy, stocky, plus-size | 是 |
| 肤色 | skin tone | fair, light, medium, tan, deep | 是 |
| 肤质 | skin texture | smooth, matte, dewy, freckled | 是 |
| 印记 | marks | mole, scar, tattoo, birthmark | 是 |
| 体态 | posture | upright, relaxed, slouched, military | 可变 |
| 标志动作 | gesture | hand on hip, arms crossed, hair touch | 可变 |

**锁定原则**：

- `age / presentation / face / eyes / hair / body / skin / signature` 默认锁定。
- `hair accessory / posture / gesture` 可以随场景变化，但要单独标注。
- 不要在每张图里重写所有字段；把锁定块原样复制。

---

## 4. Outfit Token：服装语法

### 4.1 六段式

```text
Outerwear 外套
Main garment 主服装
Legwear 腿部
Footwear 鞋履
Accessories 配饰
Material & details 材质与细节
```

### 4.2 十个字段

```text
family / silhouette / top / bottom / outerwear / legwear / footwear / accessories / fabric / detail / palette
```

### 4.3 十五个风格族

来自服装库的实际分类，可直接做预设：

`高定裁缝`、`暗黑朋克`、`学院运动`、`东方新中式`、`户外工装`、`Y2K辣妹`、`未来科技`、`夜场华丽`、`芭蕾少女`、`地雷系少女`、`复古流行`、`法式日常`、`赛车摩托`、`度假泳装`、`军装机能`。

### 4.4 服装 Prompt 骨架

```text
{family} outfit,
{silhouette} silhouette,
{top} + {bottom} + {outerwear},
{legwear} + {footwear},
{accessories},
{fabric} with {detail},
{palette} color palette
```

### 4.5 例子（原创结构示例，不是原库提示词）

```text
dark punk outfit, fitted silhouette,
cropped leather jacket over a black knit top,
pleated mini skirt with hardware,
sheer tights, platform ankle boots,
silver earrings and a chain belt,
matte leather with silver buckles and topstitching,
black 60% / charcoal 25% / silver 10% / white 5%
```

### 4.6 结构记忆点

每套服装至少保留一个能记住的结构：

- 三层裙摆
- 束身腰封
- 不对称门襟
- 可拆卸披肩
- 心形/星形/裂口符号
- 特定鞋跟或鞋底

---

## 5. Pose & Camera：姿势与镜头

### 5.1 四个姿势系列

- 全身 · 标准系
- 全身 · 表现型（默认保持非露骨）
- 上半身
- 双人互动（成年、双方自愿、非露骨）

### 5.2 基础姿势

`站立 / 坐姿 / 跪立 / 躺卧 / 蹲姿 / 前倾 / 后仰 / 扭转 / 行走 / 奔跑 / 跳跃`

### 5.3 手部单独写

模型最容易画坏手。把手从姿势里拆出来：

```text
left hand: {hand action}
right hand: {hand action}
```

例：

```text
left hand resting on hip, right hand touching hair
```

### 5.4 头部与视线

```text
head tilt: {none / left / right / down / up}
gaze: {at viewer / away / down / side / closed eyes}
expression: {neutral / calm / confident / surprised / sad / smiling}
```

### 5.5 五个机位

来自 AI 素材库的实际机位：

`正面 / 俯视 / 仰视 / 侧面 / 斜 45°`

### 5.6 构图与镜头

| 字段 | 可选 |
| --- | --- |
| framing | close-up / portrait / upper body / cowboy shot / full body / wide shot |
| lens | 35mm / 50mm / 85mm |
| angle | eye level / low angle / high angle / dutch angle |
| composition | centered / rule of thirds / negative space / symmetrical |

### 5.7 姿势 Prompt 骨架

```text
{pose family}, {base pose},
left hand {action}, right hand {action},
head {tilt}, gaze {direction}, expression {expression},
{camera angle}, {framing}, {lens}
```

---

## 6. 八个立即可以用的范式

### P0 · Character Card（先填卡，再生成）

用途：生成前把角色定死，避免“每次都不一样”。

```text
Name:
Role:
Age: adult
Presentation:
Face shape:
Eyes:
Brows:
Nose / mouth:
Hair length / color / texture:
Bangs / parting:
Body / height / build:
Skin tone / texture:
Signature marks:
Locked traits:
Palette (3–5):
Wardrobe family:
Default pose:
Default framing:
```

这张卡是后续所有 prompt 的**固定块**。

---

### P1 · Character Turnaround / 三视图

用途：确认脸、发型、体型、服装比例是否成立。

```text
{name}, adult {presentation}, {face}, {eyes}, {hair}, {body}, {skin}, {signature},
character turnaround, front view / side view / back view,
neutral standing pose, arms at sides,
{same outfit}, plain light background,
full body, consistent design, {style}, {quality}
```

检查：

- 三张脸是否是同一个人
- 发型长度和分缝是否一致
- 体型和肩宽是否一致
- 服装结构是否在三视图里成立

---

### P2 · Expression Sheet / 表情九宫格

用途：锁定脸和情绪范围。

```text
same character, expression sheet, 3x3 grid,
{expression 1}, {expression 2}, ... {expression 9},
same face, same hair, same outfit,
neutral background, consistent design
```

注意：模型画网格容易串脸。更稳的做法是生成 9 张单图再排版。

---

### P3 · Hair Matrix / 发型矩阵

用途：只改发型，不动脸和服装。

```text
same character, same outfit, same pose,
nine hairstyles: {length variants} × {bangs variants} × {parting variants},
same face and body, white background,
character sheet, consistent design
```

推荐轴：

- 发长：short / medium / mid-long / long
- 刘海：none / wispy / blunt / curtain
- 分缝：center / side
- 发质：straight / wavy / curly

---

### P4 · Outfit Family Sheet / 风格族换装

用途：同一角色穿同一风格族的不同结构。

```text
same character, same pose, same camera,
{family} wardrobe sheet, 3x3 grid,
nine outfits varying in silhouette / layer / fabric / detail,
same palette family, consistent character, plain background
```

优先从 15 个风格族里选一个，不要一次跨三个族。

---

### P5 · Pose × Angle Matrix / 姿势与机位

用途：同一角色、同一套衣服，检查姿势和镜头。

```text
same character, same outfit,
{pose}, left hand {action}, right hand {action},
{camera angle}, {framing}, {lens},
plain background, consistent design
```

每个姿势至少生成：

- 正面
- 侧面
- 斜 45°
- 俯视或仰视（二选一）

---

### P6 · Detail Sheet / 细节页

用途：手、脚、鞋、配饰、面料，补全身体和服装的“近景可信度”。

```text
character detail sheet,
hand study: {hand description},
footwear study: {shoe description},
accessory study: {accessory description},
fabric close-up: {fabric + construction},
same character, same palette, neutral background
```

特别适合检查：

- 手指数量与关节
- 鞋跟结构
- 金属件与缝线
- 蕾丝/毛绒/缎面/针织的质感

---

### P7 · Scene / Story Beat / 场景叙事

用途：把角色放进一个真实场景，而不是白底立绘。

```text
same character, {outfit}, {pose},
{location}, {time of day}, {weather},
{light direction} + {light quality},
{composition}, {lens},
{style}, {quality}
```

场景只加一层。不要在同一张图里同时换角色、服装、姿势和场景。

---

### P8 · Consistency Regression / 一致性回归

用途：每次改版后，确认角色没有“换人”。

```text
same character as reference,
{identity block copied exactly},
{outfit}, {pose}, {camera},
{style}, {quality}
```

检查表：

- 脸型/眼睛/鼻子/嘴是否一致
- 发型长度、分缝、刘海是否一致
- 肤色、痣、耳饰是否一致
- 体型、肩宽、腿长是否一致
- 服装结构记忆点是否还在

---

## 7. Negative 与一致性

### 7.1 通用 Negative 基线

```text
lowres, bad anatomy, bad hands, extra fingers, missing fingers,
fused fingers, extra limbs, deformed, disfigured, watermark,
text, signature, jpeg artifacts, multiple views
```

按模型调整；不要把所有模型的 negative 混在一起。

### 7.2 一致性协议

1. **固定块**：P0 的 identity 字段每次原样复制。
2. **只改一个变量**：这次只换衣服，就不要同时换发型/场景。
3. **固定 seed**：同角色同 seed 做对照。
4. **固定模型/checkpoint**：不要跨模型比较一致性。
5. **参考图**：有图生图 / IP-Adapter / ControlNet 时优先用。
6. **先低分辨率试**：确认结构，再放大。
7. **4 选 1**：每次生成 4 张，选最不漂的，不追“最好看”。

### 7.3 提示词顺序

```text
subject → identity → body → outfit → pose → camera → scene → light → render → negative
```

顺序稳定比“堆更多词”更重要。

---

## 8. 质量检查表

生成后逐项检查：

- [ ] 还是同一个人
- [ ] 脸没有换
- [ ] 发型长度/分缝/刘海没变
- [ ] 体型与肩宽没变
- [ ] 手指数量正确
- [ ] 左右手动作写得清
- [ ] 服装轮廓成立
- [ ] 层次关系成立
- [ ] 面料没有混成一块
- [ ] 配色比例正确
- [ ] 鞋/配饰结构可读
- [ ] 机位与构图一致
- [ ] 光线方向一致
- [ ] 没有水印/文字/多余肢体

---

## 9. 合规与边界

- 所有角色默认**成年**；不生成未成年人或看起来未成年的角色。
- 不使用真实人物肖像；不做换脸。
- 不使用现有影视/游戏/动漫 IP 角色。
- 不复制 Mio、服装库、AI 素材库的图片、原提示词或原角色。
- 只使用分类、字段、结构和方法。
- 原库中存在成人/性感分类；本范式默认只采用**非露骨**部分。
- 双人互动必须是成年、双方自愿、非露骨。
- AI 生成图的版权与模型条款由使用者自行确认。
- 商业使用前确认角色、服装、模型和参考图的授权。

---

## 10. 30 天落地计划

### 第 1 周：角色卡

- 做 3 个原创成年角色
- 每个填一张 P0 卡
- 每个角色先做 P1 三视图

### 第 2 周：身份与表情

- P2 表情九宫格
- P3 发型矩阵
- 确认脸、发型、体型稳定

### 第 3 周：服装与姿势

- 每个角色选 1 个风格族，做 P4
- 做 P5 姿势 × 机位
- 做 P6 细节页

### 第 4 周：场景与回归

- 每个角色做 1 张 P7
- 用 P8 做一致性回归
- 整理成角色规格板

---

## 11. 映射到 Character Lab 插件

| 范式 | 插件位置 |
| --- | --- |
| P0 Character Card | 角色 Identity |
| P1 三视图 | Images + Prompt |
| P2 表情 | Poses / Images |
| P3 发型 | Identity / Outfits |
| P4 风格族 | Outfits |
| P5 姿势 × 机位 | Poses + Prompt |
| P6 细节 | Images / Export |
| P7 场景 | Prompt |
| P8 回归 | Export / 检查表 |

v1 先不做自动生图；这些范式先作为：

- 默认字段
- 提示词模板
- 规格板章节
- 后续模板市场

---

## 12. 最短可执行路径

如果你今天就要开始：

1. 选一个成年原创角色，填 P0。
2. 用 P1 生成三视图，只选一张脸。
3. 用 P4 选一个风格族，生成 9 套服装。
4. 用 P5 给最好的一套做 3 个机位。
5. 用 P6 补手、鞋、配饰、面料。
6. 把结果上传到 Character Lab，导出规格板。

**先做 1 个角色 × 1 个风格族 × 9 套，不要一开始做 50 套。**
