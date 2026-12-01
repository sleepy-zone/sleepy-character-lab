// 修改角色模板、衍生图选项和 Codex 工作指令都从这里开始。

// 新角色模板与旧角色资料转换
export const DEFAULT_CHARACTER_TEMPLATE = `【基础信息】
名字：
性别：女
年龄：24
地域：东亚
身高：

【外形】
脸：
发型：
皮肤：
妆容：

【身体】
身材：

【气质】
性格：
核心主题：
`
function parseField(template, label) {
  const match = new RegExp('^[ \\t]*' + label + '[ \\t]*[：:][ \\t]*(.*)$', 'm').exec(template || '')
  return match ? match[1].trim().split(/[\n【]/)[0].trim() : ''
}

export function parseName(template) {
  const value = parseField(template, '名字')
  if (!value || /^(性别|年龄|地域|身高|【|初始)/.test(value)) return '未命名角色'
  return value
}

function field(template, label) {
  return parseField(template, label)
}

function compact(values) {
  return values.map((value) => (value || '').trim()).filter(Boolean).join('，')
}

export function condenseTemplate(template) {
  if (!template || template.includes('【外形】')) return template
  const face = compact([
    field(template, '脸型'),
    field(template, '眼睛'),
    field(template, '眉毛'),
    field(template, '鼻子'),
    field(template, '嘴唇'),
  ])
  const mark = field(template, '标志')
  const hair = compact([
    field(template, '发型'),
    field(template, '发色'),
    field(template, '发质'),
  ])
  const skin = compact([
    field(template, '面部肤色'),
    field(template, '面部肤质'),
    field(template, '身体肤色'),
    field(template, '身体肤质'),
    field(template, '光泽'),
  ])
  const makeup = compact([
    field(template, '底妆'),
    field(template, '眉妆'),
    field(template, '眼妆'),
    field(template, '睫毛 / 眼线'),
    field(template, '腮红'),
    field(template, '唇妆'),
    field(template, '美甲'),
  ])
  const body = compact([
    field(template, '肩'),
    field(template, '胸部'),
    field(template, '腰'),
    field(template, '胯'),
    field(template, '腿'),
    field(template, '手'),
    field(template, '脚'),
  ])
  return `【基础信息】
名字：${field(template, '名字')}
性别：${field(template, '性别') || '女'}
年龄：${field(template, '年龄') || '24'}
地域：${field(template, '地域') || '东亚'}
身高：${field(template, '身高')}

【外形】
脸：${face}${mark ? '，标志：' + mark : ''}
发型：${hair}
皮肤：${skin}
妆容：${makeup}

【身体】
身材：${body}

【气质】
性格：${field(template, '性格')}
核心主题：${field(template, '核心主题')}
`
}

export function legacyTemplate(raw) {
  const id = raw.identity || {}
  const profile = raw.cardProfile || {}
  return `【基础信息】
名字：${raw.name || ''}
性别：${profile.gender || '女'}
年龄：${profile.age || '24'}
地域：${profile.ethnicity || '东亚'}
身高：${id.height || ''}

【脸】
脸型：${id.face || ''}
眼睛：${id.eyes || ''}
眉毛：${id.brows || ''}
鼻子：${id.nose || ''}
嘴唇：${id.mouth || ''}
发型：${id.hair || ''}
发色：
发质：
标志：${Array.isArray(id.signature) ? id.signature.join('，') : ''}

【妆容】
底妆：轻薄半哑光，保留真实皮肤纹理
眉妆：自然毛流眉
眼妆：低饱和大地色
睫毛 / 眼线：自然纤长睫毛，细眼线
腮红：低饱和薄腮红
唇妆：玫瑰豆沙或裸粉
美甲：裸粉色短甲

【皮肤】
面部肤色：${id.skin || ''}
面部肤质：${id.skinTexture || ''}
身体肤色：
身体肤质：
光泽：自然柔光

【身体】
肩：${id.build || ''}
胸部：
腰：
胯：
腿：
手：
脚：

【气质】
性格：${profile.personality || ''}
核心主题：${profile.theme || raw.tagline || ''}

【初始服装】
素色运动内衣 + 平角短裤
`
}

// 衍生图选项：id 用于记录历史选项，name 显示在界面，prompt 写入提示词。
export const HAIR_LIBRARY = [
  { id: 'long-straight', name: '长直发', prompt: '黑色长直发，中分，发尾过胸，发丝顺直有光泽' },
  { id: 'long-wavy', name: '长卷发', prompt: '深棕色长卷发，大波浪，发量蓬松' },
  { id: 'mid-straight', name: '中长直发', prompt: '黑色中长直发，侧分，发尾停在上胸' },
  { id: 'shoulder-wave', name: '齐肩波浪', prompt: '深棕齐肩发，微卷，发尾自然外翻' },
  { id: 'short', name: '短发', prompt: '黑色短发，后颈留长，空气刘海' },
  { id: 'low-pony', name: '低马尾', prompt: '黑色低马尾，鬓角留少量碎发' },
  { id: 'high-pony', name: '高马尾', prompt: '黑色高马尾，头顶蓬松，发尾利落' },
  { id: 'bun', name: '盘发', prompt: '黑色低盘发，发髻松散，少量碎发落在颈侧' },
  { id: 'twin', name: '双马尾', prompt: '深棕双马尾，发尾微卷，发绳简洁' },
  { id: 'side-braid', name: '侧编发', prompt: '深棕侧编发，辫子松散，耳侧留碎发' },
]

export const OUTFIT_LIBRARY = [
  { id: 'french', name: '法式日常', prompt: '法式日常，条纹上衣，直筒长裤，乐福鞋，细腰带，松弛自然' },
  { id: 'dark-punk', name: '暗黑朋克', prompt: '暗黑朋克，短款机车皮夹克，网纱内搭，迷你裙，厚底短靴，银色金属件' },
  { id: 'college', name: '学院运动', prompt: '学院运动，校队棒球夹克，衬衫，百褶裙，中筒袜，复古运动鞋' },
  { id: 'new-chinese', name: '东方新中式', prompt: '新中式，立领盘扣上衣，围裹长裙，布面平底鞋，玉饰，真丝织锦' },
  { id: 'utility', name: '户外工装', prompt: '户外工装，多口袋外套，功能上衣，工装裤，徒步鞋，织带和腰包' },
  { id: 'y2k', name: 'Y2K 辣妹', prompt: 'Y2K 风格，短款紧身上衣，低腰牛仔，厚底鞋，水钻腰链，蝴蝶发夹' },
  { id: 'tech', name: '未来科技', prompt: '未来科技，机能短外套，拼接紧身衣，机能长靴，护目镜，冷光饰条' },
  { id: 'night', name: '夜场华丽', prompt: '夜场华丽，垂坠缎面上衣，开衩长裙，细带高跟，水晶耳坠，手拿包' },
  { id: 'ballet', name: '芭蕾少女', prompt: '芭蕾少女，围裹上衣，层叠薄纱裙，绑带平底鞋，丝带和珍珠发夹' },
  { id: 'jirai', name: '地雷系少女', prompt: '地雷系，连帽短斗篷，层叠连衣裙，半透丝袜，厚底短靴，心形包' },
  { id: 'racing', name: '赛车摩托', prompt: '赛车摩托，机能皮夹克，拼接皮裤，赛车长靴，手套，赛车条纹' },
  { id: 'resort', name: '度假泳装', prompt: '度假风，亚麻罩衫，泳装，围裹裙，平底凉鞋，草帽和编织包' },
]

export const SHOE_LIBRARY = [
  { id: 'sneakers', name: '运动鞋', prompt: '白色复古运动鞋' },
  { id: 'ankle-boots', name: '短靴', prompt: '黑色系带短靴' },
  { id: 'long-boots', name: '长靴', prompt: '黑色机能长靴' },
  { id: 'mary-jane', name: '玛丽珍', prompt: '黑色玛丽珍鞋' },
  { id: 'loafers', name: '乐福鞋', prompt: '棕色乐福鞋' },
  { id: 'heels', name: '细高跟', prompt: '黑色细带高跟' },
  { id: 'sandals', name: '凉鞋', prompt: '棕色平底凉鞋' },
  { id: 'platform', name: '厚底鞋', prompt: '黑色厚底鞋' },
]

export const ACCESSORY_LIBRARY = [
  { id: 'none', name: '不戴', prompt: '' },
  { id: 'silver-earrings', name: '银耳饰', prompt: '银色耳饰' },
  { id: 'pearl-earrings', name: '珍珠耳饰', prompt: '珍珠耳饰' },
  { id: 'necklace', name: '项链', prompt: '细银项链' },
  { id: 'choker', name: '颈圈', prompt: '黑色细颈圈' },
  { id: 'hair-clip', name: '发夹', prompt: '银色发夹' },
  { id: 'hat', name: '帽子', prompt: '简洁帽子' },
  { id: 'glasses', name: '眼镜', prompt: '细框眼镜' },
  { id: 'belt', name: '腰带', prompt: '细腰带' },
  { id: 'bag', name: '包', prompt: '小型手提包' },
  { id: 'gloves', name: '手套', prompt: '黑色手套' },
]

export const POSE_LIBRARY = [
  { id: 'stand', name: '自然站立', prompt: '自然站立，重心均匀，双臂自然下垂' },
  { id: 's-curve', name: 'S形站姿', prompt: 'S形站姿，腰向一侧送出，肩膀放松' },
  { id: 'seated', name: '坐姿', prompt: '放松坐姿，双腿自然交叠' },
  { id: 'side-seated', name: '侧坐', prompt: '侧坐，身体转向一侧' },
  { id: 'crouch', name: '蹲姿', prompt: '低蹲，双手搭在膝上' },
  { id: 'lean', name: '前倾', prompt: '身体前倾，靠近镜头' },
  { id: 'walk', name: '行走', prompt: '向前行走，手臂自然摆动' },
  { id: 'glance', name: '回眸', prompt: '背对镜头，回头看向肩膀后方' },
]

export const ANGLE_LIBRARY = [
  { id: 'front', name: '正面', prompt: '正面机位' },
  { id: 'three-quarter', name: '斜45度', prompt: '斜45度机位' },
  { id: 'side', name: '侧面', prompt: '正侧面机位' },
  { id: 'high', name: '俯视', prompt: '轻微俯视机位' },
  { id: 'low', name: '仰视', prompt: '轻微仰视机位' },
]

export const EXPRESSION_LIBRARY = [
  { id: 'calm', name: '平静', prompt: '平静表情，眼神稳定' },
  { id: 'curious', name: '好奇', prompt: '好奇表情，头部微侧' },
  { id: 'smile', name: '微笑', prompt: '轻微微笑，眼神柔和' },
  { id: 'confident', name: '自信', prompt: '自信表情，直视镜头' },
  { id: 'surprised', name: '惊讶', prompt: '轻微惊讶，眼睛睁大' },
  { id: 'soft', name: '放松', prompt: '放松表情，嘴唇自然' },
]

const APPEARANCE_VARIATIONS = [
  {
    face: '鹅蛋脸，颧骨柔和，下颌线轻收',
    eyes: '明亮的杏眼，双眼皮，卧蚕清晰',
    brows: '自然毛流平眉，眉色比发色略浅',
    nose: '鼻梁直，鼻尖小而圆',
    lips: '薄厚适中的玫瑰唇，唇峰柔和',
    hair: '黑色长直发，中分，发尾过胸',
    hairColor: '自然黑',
    hairTexture: '顺直，发丝有细软光泽',
    mark: '左耳垂下一颗小痣',
    base: '轻薄半哑光底妆，保留鼻翼和脸颊纹理',
    browMakeup: '自然毛流眉，眉尾轻扫',
    eyeMakeup: '低饱和灰棕眼影，眼尾轻晕',
    lash: '纤长自然睫毛，细内眼线',
    blush: '低饱和粉杏色薄腮红',
    lipMakeup: '玫瑰豆沙唇，保留自然唇纹',
    nails: '裸粉色短甲，边缘干净',
    faceTone: '白皙自然，面颊有轻微血色',
    faceTexture: '细腻，保留毛孔、绒毛和少量肤色不均',
    bodyTone: '与面部一致，肩颈略浅',
    bodyTexture: '真实细腻，肘膝处有自然色差',
    sheen: '自然柔光，鼻尖和颧骨有细小高光',
  },
  {
    face: '心形脸，额头舒展，下巴小巧',
    eyes: '偏圆的鹿眼，虹膜清亮',
    brows: '细弯眉，眉峰柔和',
    nose: '小巧上翘的鼻尖，鼻梁短而直',
    lips: '柔软的花瓣唇，唇珠明显',
    hair: '深棕色长卷发，大波浪',
    hairColor: '深棕',
    hairTexture: '蓬松微卷，发尾有层次',
    mark: '右眼下方一颗浅色小痣',
    base: '水润轻薄底妆，保留真实皮肤质感',
    browMakeup: '浅棕细弯眉，边缘柔化',
    eyeMakeup: '淡粉棕眼影，眼中提亮',
    lash: '自然卷翘睫毛，眼尾细线',
    blush: '蜜桃色腮红，集中在面中',
    lipMakeup: '裸粉水光唇，轻微透明感',
    nails: '奶白色短甲，圆润修整',
    faceTone: '暖白皮，面颊偏粉',
    faceTexture: '柔软细腻，保留绒毛和轻微红血丝',
    bodyTone: '与面部一致，关节处略深',
    bodyTexture: '柔软真实，有自然光泽',
    sheen: '柔光，唇部和眼窝有细腻高光',
  },
  {
    face: '偏长脸，颧骨清晰，下颌角利落',
    eyes: '细长丹凤眼，眼尾微挑',
    brows: '野生剑眉，毛流感明显',
    nose: '鼻梁高直，鼻尖清晰',
    lips: '薄唇，唇线利落',
    hair: '黑色长直发，侧分，发尾齐腰',
    hairColor: '冷调黑',
    hairTexture: '垂顺，发丝偏硬有光泽',
    mark: '右侧眉尾有极浅的断眉',
    base: '半哑光底妆，保留骨相阴影',
    browMakeup: '野生眉，眉峰清晰',
    eyeMakeup: '冷棕眼影，眼尾拉长',
    lash: '根根分明的睫毛，细上扬眼线',
    blush: '低饱和豆沙腮红，斜扫',
    lipMakeup: '冷调玫瑰唇，哑光质地',
    nails: '酒红色短甲，干净利落',
    faceTone: '冷白皮，轮廓处阴影自然',
    faceTexture: '细腻但有真实毛孔，颧骨处微干',
    bodyTone: '与面部一致，偏冷调',
    bodyTexture: '紧致真实，膝盖和手肘有自然纹理',
    sheen: '克制的柔光，颧骨和鼻梁有细高光',
  },
  {
    face: '偏圆的柔和脸型，面颊饱满',
    eyes: '圆润的小鹿眼，眼距略宽',
    brows: '浅色柔眉，弧度平缓',
    nose: '短鼻，鼻头圆润',
    lips: '饱满圆唇，唇色自然',
    hair: '栗棕色齐肩短发，发尾外翻',
    hairColor: '栗棕',
    hairTexture: '柔软蓬松，发尾微卷',
    mark: '左脸颊有一粒浅褐色小痣',
    base: '轻透水光底妆，保留面颊绒毛',
    browMakeup: '浅棕柔眉，边缘轻扫',
    eyeMakeup: '低饱和杏色眼影，卧蚕提亮',
    lash: '自然短密睫毛，几乎无眼线',
    blush: '杏粉色腮红，横向轻扫',
    lipMakeup: '蜜桃裸色唇，水润',
    nails: '裸杏色短甲，圆润',
    faceTone: '暖白皮，面颊有自然红润',
    faceTexture: '柔软，保留毛孔和细小绒毛',
    bodyTone: '与面部一致，偏暖',
    bodyTexture: '柔软真实，肩臂有自然光',
    sheen: '柔和自然光，面中饱满',
  },
  {
    face: '方圆脸，轮廓利落，面颊有体积',
    eyes: '上扬的凤眼，眼神直接',
    brows: '自然粗眉，眉尾收窄',
    nose: '直鼻，鼻翼窄',
    lips: '偏厚的哑光唇，唇峰圆润',
    hair: '深棕长发，低马尾，鬓角留碎发',
    hairColor: '深棕黑',
    hairTexture: '顺滑，发尾有轻微弧度',
    mark: '右耳前有一小段浅色发际线',
    base: '哑光底妆，保留真实肤质',
    browMakeup: '自然粗眉，毛流向上',
    eyeMakeup: '大地色眼影，眼尾加深',
    lash: '浓密但自然的睫毛，细眼线',
    blush: '焦糖色腮红，低位斜扫',
    lipMakeup: '砖玫瑰唇，哑光',
    nails: '深豆沙色短甲',
    faceTone: '自然暖白皮，轮廓有阴影',
    faceTexture: '真实，有毛孔和轻微肤色不均',
    bodyTone: '与面部一致，肩颈偏暖',
    bodyTexture: '紧实真实，肘膝处略深',
    sheen: '低饱和柔光，面部不过度出油',
  },
  {
    face: '鹅蛋脸，面部骨骼轻，轮廓干净',
    eyes: '清冷的灰蓝色杏眼，双眼皮窄',
    brows: '浅灰棕细眉，弧度平缓',
    nose: '鼻梁细直，鼻尖微翘',
    lips: '薄而柔软的裸粉唇',
    hair: '银灰色中长发，发尾微卷',
    hairColor: '银灰',
    hairTexture: '细软，发丝有冷调光泽',
    mark: '左眉上方有一道很浅的旧痕',
    base: '冷调轻薄底妆，保留真实毛孔',
    browMakeup: '灰棕细眉，边缘柔化',
    eyeMakeup: '冷灰眼影，眼尾轻扫',
    lash: '纤长睫毛，极细眼线',
    blush: '冷粉色薄腮红',
    lipMakeup: '裸粉唇，轻微水光',
    nails: '透明裸色短甲',
    faceTone: '冷白皮，面颊偏淡',
    faceTexture: '细腻但保留真实纹理和绒毛',
    bodyTone: '与面部一致，偏冷白',
    bodyTexture: '细腻真实，肩颈可见自然阴影',
    sheen: '冷调柔光，鼻梁和唇峰有细高光',
  },
]

const DEFAULT_APPEARANCE_VALUES = {
  '底妆': '轻薄半哑光，保留毛孔和真实皮肤纹理',
  '眉妆': '自然毛流眉，低饱和',
  '眼妆': '低饱和大地色，干净层次',
  '睫毛 / 眼线': '自然纤长睫毛，细眼线',
  '腮红': '低饱和薄腮红',
  '唇妆': '玫瑰豆沙或裸粉，自然唇纹',
  '美甲': '裸粉色短甲，干净修整',
  '面部肤色': '白皙自然',
  '面部肤质': '细腻，保留真实毛孔、绒毛和轻微肤色不均',
  '光泽': '自然柔光，不油光',
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function replaceAppearanceField(template, label, value, force) {
  const re = new RegExp('^(' + escapeRegExp(label) + '[ \\t]*[：:][ \\t]*)([^\\n]*)$', 'm')
  return template.replace(re, (line, prefix, current) => {
    const trimmed = current.trim()
    const isDefault = DEFAULT_APPEARANCE_VALUES[label] && trimmed === DEFAULT_APPEARANCE_VALUES[label]
    if (force || !trimmed || isDefault) return prefix + value
    return line
  })
}

export function seedAppearance(template, variation, force = false) {
  const fields = {
    '脸': compact([variation.face, variation.eyes, variation.lips]) + (variation.mark ? '，标志：' + variation.mark : ''),
    '发型': variation.hair,
    '皮肤': compact([variation.faceTone, variation.faceTexture]),
    '妆容': compact([variation.base, variation.eyeMakeup, variation.lipMakeup]),
    '脸型': variation.face,
    '眼睛': variation.eyes,
    '眉毛': variation.brows,
    '鼻子': variation.nose,
    '嘴唇': variation.lips,
    '发型': variation.hair,
    '发色': variation.hairColor,
    '发质': variation.hairTexture,
    '标志': variation.mark,
    '底妆': variation.base,
    '眉妆': variation.browMakeup,
    '眼妆': variation.eyeMakeup,
    '睫毛 / 眼线': variation.lash,
    '腮红': variation.blush,
    '唇妆': variation.lipMakeup,
    '美甲': variation.nails,
    '面部肤色': variation.faceTone,
    '面部肤质': variation.faceTexture,
    '身体肤色': variation.bodyTone,
    '身体肤质': variation.bodyTexture,
    '光泽': variation.sheen,
  }
  let next = template
  for (const [label, value] of Object.entries(fields)) {
    next = replaceAppearanceField(next, label, value, force)
  }
  return next
}

function pickAppearance() {
  return APPEARANCE_VARIATIONS[Math.floor(Math.random() * APPEARANCE_VARIATIONS.length)]
}

// 用户可复制的提示词
export function buildCardPrompt(character) {
  const template = character.template || ''
  const imageRequirements = character.imageRequirements?.trim()
  const name = parseName(template)
  const title = name === '未命名角色' ? 'UNNAMED CHARACTER' : name
  const notes = template.split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^【[^】]+】$/.test(line) && !/^[^：:]+[：:]$/.test(line))
    .join('\n')
  return [
    '创作一张横版 4:3 游戏初始角色卡，目标 4K。把一位原创成年角色拍成可供后续换装复用的选角档案。默认是成年东亚女性，具体外形、年龄感、肤色和妆发均以角色资料为准。',
    '供摄影和造型参考的角色资料（不印在卡面）：',
    notes,
    '',
    '女性选角：以日系影视女主角的清透、柔美为默认审美。先看素妆正面和安静的四分之三侧脸是否都动人。未指定处，正面让眉眼舒展，虹膜上下有自然眼睑包覆，唇线柔和；脸颊保留柔软体积，下颌转角往颏尖缓缓收拢。侧面让眉心至鼻梁的起伏细腻、鼻尖有清晰转折，唇峰与下巴衔接自然。角色已有的脸型、眼型、肤色和发型优先，在各自轮廓内协调比例。',
    '妆发与神情：依资料造型。缺省眉色接近发色而略浅，睫毛在眼尾细细散开，眼线藏在睫毛根部，低饱和玫瑰唇保留自然唇纹。鬓发勾出面颊弧度，两眼清晰可见。目光安静专注，嘴唇自然放松，表情以角色性格为准。柔光均匀照亮眼周，留下鼻翼与下唇的细薄阴影，让五官本身读得清楚。',
    '造型：全卡同一套无标识、哑光、不透的素色运动内衣和平角运动短裤，赤足。款色依资料，缺省用石墨灰。发缝、发长、身体比例、衣物下缘及腰线高度在每幅都可对照；标志性细节保持在人物自身同一侧。',
    '',
    '严格执行固定的横版4:3角色设定表。按全页高度分配：页眉8%、主体88%、页脚4%。主体三栏宽23%、30%、47%。暖白纸底、墨黑衬线字、极细暖灰分隔线，紧凑窄栏沟。中右栏模块用细圆角边框，左上角嵌浅米色英文标签。',
    '页眉左上 SLEEPYZONE / CHARACTER LAB；中间上行大号角色名「' + title + '」，下行小号疏排 INITIAL CHARACTER CARD；右侧以细竖线隔开，两行档案文字，上行 AGE、REGION、PERSONALITY，下行 CORE THEME，采用角色资料，缺项用短横。页眉下方通栏细线。',
    '左栏贯穿主体全高：同一角色正面全身自然A姿，双臂稍离身，赤足双脚落地，完整发顶与足底。左缘竖直身高尺、虚线刻度和头身比；尺寸依角色设定。',
    '中栏上下两块各约一半。上块 FULL BODY VIEWS，正面、左侧面、背面三个全身，由左至右等高并列。下块 BODY PROPORTIONS，中央是同套运动装的正面及侧面浅色人体比例线稿，两侧用细引线标身高、肩、胸、腰、胯和腿长。有数字的身体数据须标明“原创设定值”，无资料的部位只标名称。',
    '右栏从上到下严格三块，高度约31%、47%、22%。HEAD VIEWS 一行三幅等大头肩照：正面、四分之三侧面、严格侧面，后两幅均面朝画面左。DETAILS 共三行，首行三幅：眼部、颈肩锁骨、运动内衣正面；次行三幅：上衣侧缝、腰线与裤腰、短裤后侧剪裁；末行四幅：手、双脚、脚后跟、肤纹。窄白缝分隔，细节为中性设定资料。',
    'EXPRESSIONS (6) 横排六幅等宽脸部照片，相同机位、相同裁幅，下方依次印：平静、好奇、紧张、惊讶、坚定、放松。页脚顶边细线，左 SAME PERSON，中 SAME BODY，右 INITIAL CHARACTER CARD。所有视图服装、发型、骨相、身材与肤色统一。',
    '照明：大型柔光箱靠近镜头轴线、略偏左上，脸下方白板补亮眼窝与下颌；双眼有明亮高光，颧面柔亮，远侧脸颊留浅影，深色头发边缘与背景分明。中长焦透视，背景与肤色分离，织物保留细针纹。所有视图白平衡统一。',
    ...(imageRequirements ? ['', '【补充生图要求】', '在固定版式内执行以下要求，要求本身不印在卡面。', imageRequirements] : []),
  ].join('\n')
}

export function findLibraryItem(list, id) {
  return list.find((item) => item.id === id) || null
}

export function buildLookPrompt(character, selection) {
  const hair = selection.hair === 'keep' ? null : findLibraryItem(HAIR_LIBRARY, selection.hair)
  const outfit = findLibraryItem(OUTFIT_LIBRARY, selection.outfit)
  const shoes = selection.shoes === 'follow' ? null : findLibraryItem(SHOE_LIBRARY, selection.shoes)
  const accessory = selection.accessory === 'none' ? null : findLibraryItem(ACCESSORY_LIBRARY, selection.accessory)
  const pose = findLibraryItem(POSE_LIBRARY, selection.pose)
  const angle = findLibraryItem(ANGLE_LIBRARY, selection.angle)
  const expression = findLibraryItem(EXPRESSION_LIBRARY, selection.expression)
  return [
    '【任务】',
    '基于附件的初始角色卡，生成一张同一角色的完整日常插画。',
    '这是角色展示图，不是角色卡，不要复制参考图的排版、网格、文字或色板。',
    '',
    '【参考图】',
    '附件是基础角色卡：只提取脸、骨相、发型基础、肤色、身高、体型和身体比例；保持同一角色 ID。',
    '',
    '【角色模板】',
    character.template || '',
    '',
    '【本次变化】',
    hair ? '发型：' + hair.prompt : '发型：保持角色卡中的发型',
    outfit ? '服装：' + outfit.prompt : '服装：保持角色卡中的初始内衣',
    shoes ? '鞋履：' + shoes.prompt : '鞋履：与服装自然搭配',
    accessory ? '配饰：' + accessory.prompt : '配饰：不额外添加',
    pose ? '姿势：' + pose.prompt : '姿势：自然站立',
    angle ? '机位：' + angle.prompt : '机位：斜45度',
    expression ? '表情：' + expression.prompt : '表情：平静',
    '',
    '【输出】',
    '单人、全身或七分身、3:4 竖版、4K；真实摄影质感，柔和影棚光，简洁浅灰或米白背景；',
    '服装、鞋履、配饰和发型的材质、结构、颜色清晰可读；不出现角色卡模块、九宫格或文字标签。',
    '',
    '【一致性】',
    '同一张脸、同一骨相、同一肤色、同一身高和体型；年龄保持成年；不换人、不换族裔、不出现第二个人。',
    '',
    '【负向】',
    '角色卡，九宫格，设定板，文字标签，水印，logo，换脸，不同人物，重复人物，错误手指，多余肢体，服装不一致，鞋履不一致，配饰缺失，插画，动漫，3D 塑料感，低分辨率，模糊，过曝，裸露，性化',
  ].join('\n')
}

// 发送给 Codex CLI 的指令
export function buildCodexImagePrompt(prompt, hasReferenceImage) {
  return [
    'You are an image generation worker.',
    'Use the image generation tool exactly once to produce one image.',
    'Do not use shell commands, file editing, browser tools, or any other tool.',
    'Do not ask questions. Do not explain.',
    'After generating the image, reply with only the absolute path of the generated image.',
    hasReferenceImage ? 'A reference image is attached. It is the base character card: preserve the same face, bone structure, hair, skin, body proportions and simple underwear. Do not copy the card layout.' : '',
    '',
    'Image prompt:',
    prompt,
  ].join('\n')
}

export function buildTemplateFillPrompt(template, options = {}) {
  const appearanceOnly = Boolean(options.appearanceOnly)
  const variation = pickAppearance()
  const prepared = seedAppearance(template, variation, appearanceOnly)
  return [
    '你是角色卡模板填写助手。',
    '保留模板的【区块】和“字段：值”格式，补全空字段；旧格式不要改。',
    '只输出填写后的完整模板，不要解释，不要 markdown 代码块。',
    appearanceOnly
      ? '本次只重写【外形】里的脸、发型、皮肤、妆容，其他已填写内容保持不变；让这四项围绕一个新外观方向展开。'
      : '以用户已填写的设定为依据，保留有值的字段；有值的五官、发型、妆容和皮肤字段不要改写。',
    '本次外观方向（只用于这三节，不要写进模板正文）：' + variation.face + '；' + variation.eyes + '；' + variation.lips + '；' + variation.lipMakeup,
    '如果你需要补全空缺的五官、妆容或皮肤字段，围绕上述方向展开，让它们彼此协调。',
    '默认角色为亚洲成年女性；使用非露骨、非性化的描述。',
    '初始服装固定为简单的素色运动内衣和短裤，不要设计外衣。',
    '模板：',
    prepared,
  ].join('\n')
}
