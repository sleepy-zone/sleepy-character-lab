window.__ModuleLoader__.load({
  id: '@local/sleepy-character-lab',
  factory(require) {
    const React = require('react')
    const createElement = React.createElement
    const h = (type, props, ...children) => createElement(type, translateProps(props), ...children.map(translateChild))
    const { useState, useEffect, useRef, useCallback } = React

    const NS = 'characterLab'
    const CLIENT_VERSION = '2.15.3'
    const PANEL_ID = 'character-lab'
    const API = '/plugin/sleepy-character-lab/api'
    const MAX_REFERENCE_IMAGES = 6
    const POSE_DB_MCP_PAGE = 'https://ai-pose-database.pages.dev/mcp'
    const POSE_DB_TOKEN_KEY = 'sleepy-character-studio.pose-db-token'
    const DEFAULT_SETTINGS = {
      version: CLIENT_VERSION,
      libraryDir: '~/Documents/character-lab',
      maxUploadBytes: 20 * 1024 * 1024,
      imageTimeoutMs: 240000,
      analysisTimeoutMs: 180000,
      profileTimeoutMs: 120000,
      maxRecentRenders: 8,
      thumbnailMaxSide: 460,
      allowRemoteImageFetch: true,
      allowLocalImagePaths: true,
    }

    function formatBytes(bytes) {
      const mb = bytes / (1024 * 1024)
      return (Number.isInteger(mb) ? String(mb) : mb.toFixed(1)) + ' MB'
    }

    function fileArray(input) {
      if (!input) return []
      if (Array.isArray(input)) return input.filter(Boolean)
      if (typeof File !== 'undefined' && input instanceof File) return [input]
      if (typeof input.length === 'number') return Array.from(input).filter(Boolean)
      return [input]
    }

    async function fetchConfig() {
      try {
        const response = await fetch(API + '/config', {
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
        })
        if (!response.ok) throw new Error('HTTP ' + response.status)
        const data = await response.json()
        return { ...DEFAULT_SETTINGS, ...(data && typeof data === 'object' ? data : {}) }
      } catch (error) {
        return { ...DEFAULT_SETTINGS }
      }
    }
    let prompts

    const EN_TEXT = {
  "角色工坊": "Character Studio",
  "无法读取本地库（HTTP ": "Could not read local library (HTTP ",
  "本地库保存失败（HTTP ": "Could not save local library (HTTP ",
  "图片保存失败（HTTP ": "Could not save image (HTTP ",
  "图片删除失败（HTTP ": "Could not delete image (HTTP ",
  "无法读取图片": "Could not read image",
  "无法转换为 PNG": "Could not convert to PNG",
  "读取图片失败": "Failed to read image",
  "复制失败": "Copy failed",
  "已复制图片": "Image copied",
  "复制图片失败，请改用下载": "Could not copy image; download it instead",
  "图片读取失败": "Failed to load image",
  "缩略图生成失败": "Could not generate thumbnail",
  "查看大图": "View full size",
  "查看大图：": "View full size:",
  "大图": "Full-size image",
  "复制图片": "Copy image",
  "关闭": "Close",
  "适应窗口": "Fit to window",
  "查看原图": "View original",
  "保存失败": "Save failed",
  "保存中…": "Saving…",
  "已保存": "Saved",
  "角色卡": "Character card",
  "素材库": "Asset library",
  "角色图": "Character render",
  " 项素材": " assets",
  "清除搜索": "Clear search",
  "请求失败（HTTP ": "Request failed (HTTP ",
  "已复制": "Copied",
  "复制失败，请手动选择": "Copy failed; select manually",
  "素材": "Asset",
  "详情": "Details",
  "未命名": "Untitled",
  "已复制 prompt": "prompt copied",
  "复制 prompt": "Copy prompt",
  "删除素材": "Delete asset",
  "来源：": "Source:",
  "创建于 ": "Created ",
  "无法读取素材库（HTTP ": "Could not read asset library (HTTP ",
  "无法读取素材库": "Could not read asset library",
  "最多 ": "Up to ",
  " 张参考图": " reference images",
  "已移除参考图": "Reference image removed",
  "已设为姿势主参考": "Set as primary pose reference",
  "请选择 PNG、JPG 或 WebP 图片": "Choose a PNG, JPG, or WebP image",
  "参考图不能超过 ": "Reference image must be under ",
  "参考图上传失败": "Reference image upload failed",
  "已添加 ": "Added ",
  "参考图已上传": "Reference image uploaded",
  "参考图上传失败：": "Reference image upload failed:",
  "未知错误": "Unknown error",
  "先粘贴图片链接": "Paste an image link first",
  "当前配置禁用了网络图片抓取": "Network image fetching is disabled",
  "抓取参考图失败": "Could not fetch reference image",
  "参考图已抓取，可以继续添加": "Reference image fetched; you can add more",
  "抓取参考图失败：": "Could not fetch reference image:",
  "参考图已移除": "Reference image removed",
  "请先上传或抓取参考图": "Upload or fetch a reference image first",
  "Codex 正在解析参考图…": "Codex is analyzing reference images…",
  "解析失败": "Analysis failed",
  "解析完成，校对资料后生成素材图": "Analysis complete. Review details, then generate asset images",
  "解析失败：": "Analysis failed:",
  "素材生成失败": "Asset generation failed",
  "素材已入库": "Asset added to library",
  "生成失败": "Generation failed",
  "生成失败：": "Generation failed:",
  "没有待生成的素材": "No assets to generate",
  "删除「": "Delete “",
  "删除失败": "Deletion failed",
  "素材已删除": "Asset deleted",
  "删除失败：": "Deletion failed:",
  "参考图上传中…": "Uploading reference images…",
  "添加参考图": "Add reference images",
  "上传参考图": "Upload reference images",
  "拖入、粘贴图片，或点击选择（可多选）": "Drop or paste images, or click to select multiple",
  "PNG / JPG / WebP · 每张 ": "PNG / JPG / WebP · Each under ",
  " 内 · 最多 ": " · Up to ",
  " 张": " images",
  "参考图": "Reference images",
  "主参考决定姿势，其他图片用于补充细节。": "The primary reference sets the pose; other images add detail.",
  "必填": "Required",
  "素材参考图 ": "Asset reference image ",
  "主参考": "Primary reference",
  "设为主参考": "Set as primary reference",
  "移除": "Remove",
  "移除全部": "Remove all",
  "参考图网址": "Reference image URL",
  "或粘贴图片 URL": "Or paste an image URL",
  "抓取中…": "Fetching…",
  "抓取": "Fetch",
  "请使用你有权使用的参考图。": "Use reference images you have permission to use.",
  "入库类型": "Asset types",
  "勾选需要入库的素材。服装含鞋履，也可单独保存鞋履。": "Select assets to add to the library. Outfits include shoes; you can save shoes separately.",
  "解析中…": "Analyzing…",
  "解析参考图": "Analyze reference images",
  "先上传或抓取一张参考图；可以一次放多张。": "Upload or fetch a reference image first; you can add several at once.",
  "Codex 正在解析，通常 20–40 秒。": "Codex is analyzing; this usually takes 20–40 seconds.",
  "解析约 20–40 秒；同一角色的多张图会一起解析。": "Analysis takes about 20–40 seconds; images of the same character are analyzed together.",
  "查看": "View",
  "中文名": "Chinese name",
  "英文名": "English name",
  "描述": "Description",
  "标签（逗号分隔）": "Tags (comma-separated)",
  "生成中…": "Generating…",
  "重试": "Retry",
  "生成素材图": "Generate asset images",
  "素材类型": "Asset type",
  "全部": "All",
  "搜索名称、描述、标签或 prompt": "Search names, descriptions, tags, or prompt",
  "复制路径 ": "Copy path ",
  "已复制库路径": "Library path copied",
  "没有匹配的素材": "No matching assets",
  "素材库还是空的": "Asset library is empty",
  "换个关键词或类型试试。": "Try another keyword or type.",
  "在「素材入库」添加参考图，解析后生成第一张素材。": "Add reference images in “Add assets,” then analyze and generate your first asset.",
  "清除筛选": "Clear filters",
  "去入库": "Add assets",
  "库目录：": "Library directory:",
  "素材入库": "Add assets",
  "浏览素材": "Browse assets",
  "正在读取素材库…": "Loading asset library…",
  "素材库读取失败": "Could not load asset library",
  "解析结果": "Analysis results",
  "解析后在这里校对描述和 prompt，再生成白底素材图。": "Review descriptions and prompts here, then generate asset images on a white background.",
  "生成选中 ": "Generate selected ",
  " 项": " assets",
  "正在解析参考图": "Analyzing reference images",
  "等待解析": "Waiting for analysis",
  "通常需要 20–40 秒。": "Usually takes 20–40 seconds.",
  "点击「解析参考图」开始。": "Click “Analyze reference images” to start.",
  "添加参考图后，选择需要的素材类型。": "Add reference images, then select asset types.",
  "至少勾选一类素材。": "Select at least one asset type.",
  "角色工坊加载失败": "Could not load Character Studio",
  "刷新页面": "Refresh page",
  "素材库加载失败": "Could not load asset library",
  "角色图加载失败": "Could not load character renders",
  "角色卡 · ": "Character card · ",
  "上传图片": "Upload image",
  "未选择": "None selected",
  "图片不能超过 ": "Image must be under ",
  "图片已上传": "Image uploaded",
  "图片上传失败：": "Image upload failed:",
  "已清除参考": "Reference cleared",
  "正在生成，请等当前任务完成": "Generation in progress; wait for the current task",
  "图片上传中，请稍候": "Image uploading; please wait",
  "提示词模块未更新，请完全退出 DSH 后重开": "Prompt module was not updated. Fully quit DSH and reopen it",
  "Codex 正在生成角色图…": "Codex is generating a character render…",
  "角色图生成失败": "Character render generation failed",
  "角色图已生成": "Character render generated",
  "生成超时，请重试": "Generation timed out; try again",
  "删除这张角色图？": "Delete this character render?",
  "正在生成，完成后可以复制": "Generating; you can copy it when done",
  "还没有生成角色图": "No character renders yet",
  "正在生成，完成后可以下载": "Generating; you can download it when done",
  "已开始下载": "Download started",
  "图片上传中…": "Uploading image…",
  "拖入、粘贴图片，或点击选择": "Drop or paste an image, or click to select",
  " 内": " max",
  "选择": "Select",
  "清除": "Clear",
  "读取中…": "Loading…",
  "素材库暂无": "No assets yet",
  "3:4 · 单人角色图": "3:4 · Single-character render",
  "角色参考": "Character reference",
  "可选": "Optional",
  "选择角色卡": "Select character card",
  "角色库里还没有可用的卡；也可以直接上传一张图片。": "No usable cards in the character library yet. You can upload an image instead.",
  "更换": "Change",
  "当前参考：": "Current reference:",
  "清除参考": "Clear reference",
  "生成时保持同一张脸、肤色、身高和体型；不复制参考图的排版和服装。": "Keep the same face, skin tone, height, and build; do not copy the reference image’s layout or outfit.",
  "不选角色卡也可以生成；会按素材和文字生成一位原创成年角色。": "You can generate without a character card; assets and text will guide an original adult character.",
  "已选 ": "Selected ",
  "选择素材类型": "Select asset types",
  "每类可选一项；选中的素材图会和角色卡一起作为参考图发送。服装自带鞋履，另选鞋履可替换套装鞋。": "Choose one per type. Selected asset images and the character card are sent as reference images. Outfits include shoes; separate shoes replace the outfit’s shoes.",
  "其他信息": "Other details",
  "选填场景、光线、表情和风格。": "Optional scene, lighting, expression, and style.",
  "例如：傍晚的河堤，穿深色外套，表情放松，电影感。": "For example: A riverbank at dusk, dark jacket, relaxed expression, cinematic style.",
  "上传中…": "Uploading…",
  "生成角色图": "Generate character render",
  "生成预览": "Generation preview",
  "生成后可复制或下载。": "Copy or download after generation.",
  "下载图片": "Download image",
  "通常需要 30–90 秒，请不要关闭页面。": "Usually takes 30–90 seconds. Keep this page open.",
  "角色图预览": "Character render preview",
  "选择角色与素材，或只填写场景描述即可生成。": "Select a character and assets, or describe a scene to generate.",
  "最近生成": "Recently generated",
  "删除角色图": "Delete character render",
  "未命名角色": "Unnamed character",
  " 岁": " years old",
  "打开 ": "Open ",
  "已生成角色卡": "Character card generated",
  "待完善资料": "Details needed",
  "草稿": "Draft",
  "预览": "Preview",
  "删除角色 ": "Delete character ",
  "无法读取本地库": "Could not read local library",
  "本地库保存失败：": "Could not save local library:",
  "正在读取本地库": "Loading local library",
  "本地库读取失败": "Could not load local library",
  "Codex 生成": "Codex generated",
  "本地路径": "Local path",
  "本地上传": "Local upload",
  "未设置": "Not set",
  "角色已删除": "Character deleted",
  "先写一段角色提示词": "Write a character prompt first",
  "Codex 正在生成参考图…": "Codex is generating a reference image…",
  "参考图生成失败": "Reference image generation failed",
  "参考图已生成，可以继续添加或下一步": "Reference image generated; add more or continue",
  "参考图生成失败：": "Reference image generation failed:",
  "先填写图片路径": "Enter an image path first",
  "参考图导入失败": "Reference image import failed",
  "参考图已导入": "Reference image imported",
  "参考图导入失败：": "Reference image import failed:",
  "基本信息补全失败": "Could not fill in basic information",
  "已补全：": "Filled in:",
  "没有需要补全的字段": "No empty fields to fill",
  "补全失败：": "Could not fill in:",
  "先设置参考图": "Set a reference image first",
  "仅支持生成成年角色": "Only adult characters are supported",
  "Codex 正在生成角色卡…": "Codex is generating a character card…",
  "生成失败（HTTP ": "Generation failed (HTTP ",
  "角色卡已生成": "Character card generated",
  "还没有角色卡": "No character cards yet",
  "角色图已删除": "Character render deleted",
  "我的角色": "My characters ",
  "新建角色": "New character",
  "角色状态": "Character status",
  "已生成": "Generated",
  "搜索姓名、地区、职业": "Search name, region, or occupation",
  "显示方式": "View",
  "网格视图": "Grid view",
  "列表视图": "List view",
  "没有匹配的角色": "No matching characters",
  "试试其他关键词，或切换角色状态。": "Try another keyword or character status.",
  "创建第一个角色": "Create your first character",
  "上传或生成参考图，补全角色资料，再选择喜欢的卡面版式。": "Upload or generate reference images, fill in character details, then choose a card layout.",
  "参考图来源": "Reference image source",
  "上传": "Upload",
  "角色提示词": "Character prompt",
  "例如：日本女性，27 岁，短发，摄影师，米色背景，全身正面参考图。": "For example: Japanese woman, 27, short hair, photographer, beige background, full-body front reference image.",
  "生成参考图": "Generate reference image",
  "Codex 生成参考图通常需要 30–90 秒。": "Codex usually takes 30–90 seconds to generate a reference image.",
  "参考图本地路径": "Local reference image path",
  "/Users/you/Pictures/ref.png 或 ~/Pictures/ref.png": "/Users/you/Pictures/ref.png or ~/Pictures/ref.png",
  "导入中…": "Importing…",
  "导入": "Import",
  "路径由本机 Host 读取，图片会复制进本地库。": "The local Host reads this path and copies the image into the local library.",
  "仅支持成年角色，请使用你有权使用的参考图。": "Only adult characters are supported. Use reference images you have permission to use.",
  "下一步 · 基本信息": "Next · Basic information",
  "参考图预览": "Reference image preview",
  "角色参考图 ": "Character reference image ",
  "等待添加参考图": "Waiting for reference images",
  "添加同一角色的不同角度，有助于保持细节一致。": "Add different angles of the same character to keep details consistent.",
  "设置": "Set",
  " 张 · ": " images · ",
  "会一起用于下一次生成": "Used together for the next generation",
  "未设置参考图": "No reference image set",
  "当前角色卡仍可查看": "You can still view this character card",
  "设置参考图后才能重新生成": "Set a reference image to generate again",
  "参考图提示词：": "Reference image prompt:",
  "基本信息": "Basic information",
  "补全中…": "Filling in…",
  "Codex 补全": "Fill in with Codex",
  "补充要求": "Additional instructions",
  "例如：保留参考图的短发；职业感更强；不要戴饰品。": "For example: Keep the short hair in the reference image; look more professional; no accessories.",
  "Codex 参考图片和提示词，只补全空白项，按地区生成姓名。": "Codex uses the reference images and prompt to fill only empty fields and names the character for their region.",
  "重新生成": "Generate again",
  "生成角色卡": "Generate character card",
  "角色卡预览": "Character card preview",
  "点「生成角色卡」开始。": "Click “Generate character card” to start.",
  "先回第一步设置参考图。": "Return to step one to set a reference image.",
  "当前角色卡可以查看；设置参考图后才能重新生成。": "You can view this character card; set a reference image to generate again.",
  "重新生成将替换当前角色卡。点击图片可查看大图。": "Generating again will replace this character card. Click the image to view full size.",
  "经典设定表、灰棚四格、白底六格使用经典卡面服装；套装参考沿用参考图中的完整穿搭。悬停可查看版式示意。": "Classic, Studio, and Lineup use the classic card outfit; Outfit reference uses the complete outfit from the references. Hover to preview a layout.",
  "返回角色列表": "Back to character list",
  "角色卡制作步骤": "Character card steps",
  "基本信息与生成": "Basic information and generation",
  "删除角色": "Delete character",
  "姓名": "Name",
  "性别": "Gender",
  "年龄": "Age",
  "地区": "Region",
  "身高": "Height",
  "职业": "Occupation",
  "爱好": "Hobbies",
  "性格": "Personality",
  "例如 宋栖": "e.g. Song Qi",
  "例如 女": "e.g. Female",
  "例如 24": "e.g. 24",
  "例如 成都": "e.g. Chengdu",
  "例如 168 cm": "e.g. 168 cm",
  "例如 插画师": "e.g. Illustrator",
  "例如 摄影、夜跑": "e.g. Photography, night running",
  "例如 安静、观察力强": "e.g. Quiet, observant",
  "经典设定表": "Classic character sheet",
  "灰棚四格": "Gray studio four-panel",
  "白底六格": "White background six-panel",
  "套装参考": "Outfit reference",
  "4:3 · 档案栏 + 三视图 + 细节": "4:3 · Profile + three views + details",
  "3:2 · 大特写 + 三视图": "3:2 · Close-up + three views",
  "16:9 · 三视图 + 三个头部角度": "16:9 · Three views + three head angles",
  "3:2 · 三视图 + 套装拆解 + 色卡": "3:2 · Three views + outfit breakdown + palette",
  "发型": "Hair",
  "服装": "Outfit",
  "鞋履": "Shoes",
  "姿势": "Pose",
  "长度、分缝、刘海、发色、质感与造型": "Length, part, bangs, color, texture, and style",
  "廓形、单品、层次、面料、细节与配色": "Silhouette, pieces, layers, fabric, details, and colors",
  "鞋型、鞋头、鞋跟、材质、颜色与细节": "Style, toe, heel, material, color, and details",
  "姿势、机位、构图与情绪": "Pose, camera angle, composition, and mood",
  "长度": "Length",
  "刘海": "Bangs",
  "质感": "Texture",
  "发色": "Hair color",
  "造型": "Style",
  "廓形": "Silhouette",
  "单品": "Pieces",
  "层次": "Layers",
  "面料": "Fabric",
  "细节": "Details",
  "配色": "Color scheme",
  "鞋型": "Shoe style",
  "鞋头": "Toe",
  "鞋跟": "Heel",
  "材质": "Material",
  "颜色": "Color",
  "机位": "Camera angle",
  "构图": "Composition",
  "情绪": "Mood",
  "自拍": "Selfie",
  "请先上传参考图": "Upload a reference image first",
  "参考图不存在，请重新上传": "Reference image not found; upload it again",
  "缺少提示词": "Prompt is required",
  "提示词不能超过 ": "Prompt cannot exceed ",
  "缺少素材资料": "Asset details are required",
  "未知的素材类型": "Unknown asset type",
  "素材不存在": "Asset not found",
  "素材图片不存在": "Asset image not found",
  "图片内容为空": "Image is empty",
  "参考图 ID 不合法": "Invalid reference image ID",
  "选中的素材不存在": "Selected asset not found",
  "选中的素材图片不存在": "Selected asset image not found",
  "至少需要一张参考图": "At least one reference image is required",
  "已有一个生成任务在运行": "A generation task is already running",
  "已有一个素材生成任务在运行": "An asset generation task is already running",
  "已有一个角色图生成任务在运行": "A character render task is already running",
  "不支持的 library schemaVersion": "Unsupported library schema version",
  "library.json 不是有效的 JSON": "library.json is not valid JSON",
  "刷新本地库": "Refresh local library",
  "正在刷新…": "Refreshing…",
  "已刷新本地库": "Local library refreshed",
  "刷新失败：": "Refresh failed: ",
  "有任务进行中，完成后再刷新": "A task is running; refresh after it finishes",
  "只支持 PNG、JPG、WebP 图片": "Only PNG, JPG, or WebP images are supported",
  "外部姿势库": "External pose library",
  "AI Pose Database": "AI Pose Database",
  "从 AI Pose Database 搜索并导入姿势参考。不需要填写 poseId、angle 或 map。": "Search and import pose references from AI Pose Database. No need to fill in poseId, angle, or map.",
  "打开姿势库 MCP 页面": "Open pose library MCP page",
  "粘贴 MCP token": "Paste MCP token",
  "连接中…": "Connecting…",
  "连接": "Connect",
  "已连接姿势库。搜索姿势，点一个结果查看预览，再导入为姿势参考。": "Pose library connected. Search, click a result to preview, then import it as a pose reference.",
  "在 AI Pose Database 登录后，从 MCP 页面复制 token，粘贴到这里；只需要连接一次。": "Sign in to AI Pose Database, copy the token from the MCP page, and paste it here; you only need to connect once.",
  "搜索": "Search",
  "姿势名称、标签或 prompt": "Pose name, tag, or prompt",
  "分类": "Category",
  "全部分类": "All categories",
  "搜索中…": "Searching…",
  "搜索姿势": "Search poses",
  "分享码（可选）": "Share code (optional)",
  "打开分享码": "Open share code",
  "输入关键词搜索，或粘贴别人分享的姿势分享码。": "Search by keyword, or paste a pose share code someone sent you.",
  "没有找到匹配的姿势。": "No matching poses found.",
  "正在读取姿势…": "Loading pose…",
  "角度": "Angle",
  "图片类型": "Image type",
  "导入中…": "Importing…",
  "导入为姿势参考": "Import as pose reference",
  "复制分享码": "Copy share code",
  "导入后会回到素材入库，点击「解析参考图」继续。": "After import you return to asset ingest; click “Analyze reference” to continue.",
  "分享码格式不正确": "Invalid share code format",
  "请先粘贴姿势库 MCP token": "Paste the pose library MCP token first",
  "连接姿势库失败：": "Could not connect to the pose library: ",
  "搜索失败：": "Search failed: ",
  "读取姿势失败：": "Could not load pose: ",
  "导入失败：": "Import failed: ",
  "已复制姿势分享码": "Pose share code copied",
  "已导入姿势参考，点击「解析参考图」继续": "Pose reference imported; click “Analyze reference” to continue",
  "请先连接姿势库：缺少 MCP token": "Connect the pose library first: MCP token is missing",
  "无法连接姿势库：": "Could not connect to the pose library: ",
  "姿势库接口失败": "Pose library request failed",
  "姿势库返回无法解析：": "Pose library returned an unreadable response: ",
  "姿势库错误：": "Pose library error: ",
  "姿势库没有返回结果": "Pose library returned no result",
  "姿势库没有返回可解析的内容": "Pose library returned no readable content",
  "姿势库返回的内容不是 JSON": "Pose library response is not JSON",
  "缺少姿势 ID": "Pose ID is required",
  "未知的姿势角度": "Unknown pose angle",
  "未知的姿势图片类型": "Unknown pose image type",
  "未知的姿势分类": "Unknown pose category",
  "姿势库没有返回图片地址": "Pose library returned no image URL",
  "姿势库返回空响应": "Pose library returned an empty response",
  "姿势库返回了无法解析的流式响应": "Pose library returned an unreadable streaming response",
  "站姿": "Standing",
  "坐姿": "Sitting",
  "上半身": "Upper body",
  "双人": "Couple",
  "动作": "Action",
  "行走 / 回眸": "Walking / turning",
  "手部 / 道具": "Hands / props",
  "广告 / 视频": "Ad / video",
  "写真": "Gravure",
  "正面": "Front",
  "斜侧": "Three-quarter",
  "侧面": "Side",
  "俯视": "High angle",
  "仰视": "Low angle",
  "人台线稿": "Mannequin",
  "深度图": "Depth map",
  "Canny 线稿": "Canny map",
  "姿势": "Pose",
  "姿势预览": "Pose preview",
  "粘贴 MCP token 的值（不要带 Bearer）": "Paste the MCP token value (without Bearer)",
  "在 AI Pose Database 登录后，从 MCP 页面复制 token 的值（不要带 Bearer 前缀，也不是登录密码），粘贴到这里；只需要连接一次。": "Sign in to AI Pose Database, copy the token value from the MCP page (not the login password, and do not include the Bearer prefix), then paste it here; you only need to connect once.",
  "MCP token 无效或已过期，请从姿势库 MCP 页面重新复制 token（只复制值，不要带 Bearer）": "The MCP token is invalid or expired. Copy the token value again from the pose library MCP page (value only, no Bearer prefix).",
  "已保存 token；粘贴新 token 可替换": "Token saved; paste a new token to replace it"
}

    Object.assign(EN_TEXT, {
      '缩略图不存在': 'Thumbnail not found',
      '素材文件不存在': 'Asset file not found',
      ' 字符': ' characters',
      '图片不存在': 'Image not found',
      'Codex 生成超时': 'Codex generation timed out',
      '找不到 codex 命令，请确认 Codex CLI 已安装并在 PATH 中': 'Codex command not found. Make sure Codex CLI is installed and on PATH.',
      '无法启动 Codex CLI': 'Could not start Codex CLI',
      'Codex 生成失败（退出码 ': 'Codex generation failed (exit code ',
      'Codex 没有返回图片路径': 'Codex did not return an image path',
      '选中的素材不存在：': 'Selected asset not found: ',
      '选中的素材图片路径不合法：': 'Selected asset image path is invalid: ',
      '选中的素材图片不存在：': 'Selected asset image not found: ',
      'Codex 没有返回结果': 'Codex returned no result',
      '请先填写角色提示词': 'Enter a character prompt first',
      '请填写图片路径': 'Enter an image path',
      '图片路径不合法': 'Invalid image path',
      '请使用绝对路径或 ~/ 开头的路径': 'Use an absolute path or a path starting with ~/',
      '找不到这个文件': 'File not found',
      '这个路径不是文件': 'This path is not a file',
      '/index.json 不是有效的 JSON': 'index.json is not valid JSON',
      '图片链接不合法': 'Invalid image URL',
      '只支持 http/https 图片链接': 'Only http/https image URLs are supported',
      '下载参考图失败：': 'Could not download reference image: ',
      '网络错误': 'Network error',
      '下载参考图失败（HTTP ': 'Could not download reference image (HTTP ',
      '链接不是支持的 PNG / JPG / WebP 图片': 'The URL is not a supported PNG / JPG / WebP image',
      '解析结果格式不正确': 'Invalid analysis result format',
      '解析结果缺少 ': 'Analysis result is missing ',
      'Codex 没有返回有效的 JSON': 'Codex did not return valid JSON',
      'Codex 没有返回解析结果': 'Codex returned no analysis result',
      '缺少图片链接': 'Image URL is required',
      '参考图不存在': 'Reference image not found',
      '参考图内容为空': 'Reference image is empty',
      '已有一个解析任务在运行': 'An analysis task is already running',
      '缩略图内容为空': 'Thumbnail is empty',
      '已有一个补全任务在运行': 'A profile fill task is already running',
      '基本信息补全失败': 'Could not fill in basic information',
      '已有一个参考图生成任务在运行': 'A reference image generation task is already running',
      '参考图生成失败': 'Reference image generation failed',
      '当前配置禁用了本地路径导入': 'Local path import is disabled',
      '参考图导入失败': 'Reference image import failed',
      '图片生成失败': 'Image generation failed',
    })

    const ZH_TEXT = { panel: '角色工坊' }
    for (const key of Object.keys(EN_TEXT)) ZH_TEXT[key] = key

    const COPY = {
      zh: ZH_TEXT,
      en: { panel: 'Character Studio', ...EN_TEXT },
    }

    let localeRuntime = null
    let translate = (value) => value

    function isEnglishUI() {
      if (!localeRuntime) return true
      const active = localeRuntime.getLocale?.().active
      return typeof active !== 'string' || !active.toLowerCase().startsWith('zh')
    }

    function promptLanguage() {
      return isEnglishUI() ? 'en' : 'zh'
    }

    function uiWord(value) {
      if (typeof value !== 'string' || !value) return value
      const translated = translate(value)
      return translated && translated !== value ? translated : value
    }

    const DYNAMIC_TRANSLATIONS = [
      [/^删除「(.*)」？$/, (m) => 'Delete “' + m[1] + '”?'],
      [/^(经典设定表|灰棚四格|白底六格|套装参考)，(.+)$/, (m) => uiWord(m[1]) + ', ' + translateText(m[2])],
      [/^找到 (\d+) 个姿势，显示 (\d+) 个。$/, (m) => 'Found ' + m[1] + ' poses, showing ' + m[2] + '.'],
      [/^(.+)大图$/, (m) => uiWord(m[1]) + ' full size'],
      [/^(.+)详情$/, (m) => uiWord(m[1]) + ' details'],
      [/^查看大图：(.*)$/, (m) => 'View full size: ' + m[1]],
      [/^查看(.+)$/, (m) => 'View ' + m[1]],
      [/^移除(.+) · (.+)$/, (m) => 'Remove ' + uiWord(m[1]) + ' · ' + m[2]],
      [/^打开 (.*)$/, (m) => 'Open ' + m[1]],
      [/^预览(.*)$/, (m) => 'Preview ' + m[1]],
      [/^删除角色 (.*)$/, (m) => 'Delete character ' + m[1]],
      [/^角色卡 · (.*)$/, (m) => 'Character card · ' + m[1]],
      [/^当前参考：(.*)$/, (m) => 'Current reference: ' + translateText(m[1])],
      [/^参考图提示词：(.*)$/, (m) => 'Reference image prompt: ' + m[1]],
      [/^来源：(.*)$/, (m) => 'Source: ' + m[1]],
      [/^创建于 (.*)$/, (m) => 'Created ' + m[1]],
      [/^库目录：(.*)$/, (m) => 'Library directory: ' + m[1]],
      [/^复制路径 (.+)$/, (m) => 'Copy path ' + m[1]],
      [/^已补全：(.*)$/, (m) => 'Filled in: ' + m[1].split('、').map(uiWord).join(', ')],
      [/^已添加 (\d+) 张参考图$/, (m) => 'Added ' + m[1] + (Number(m[1]) === 1 ? ' reference image' : ' reference images')],
      [/^最多 (\d+) 张参考图$/, (m) => 'Up to ' + m[1] + (Number(m[1]) === 1 ? ' reference image' : ' reference images')],
      [/^(\d+) 张参考图$/, (m) => m[1] + (Number(m[1]) === 1 ? ' reference image' : ' reference images')],
      [/^(\d+) 张$/, (m) => m[1] + (Number(m[1]) === 1 ? ' image' : ' images')],
      [/^已选 (\d+)$/, (m) => 'Selected ' + m[1]],
      [/^生成选中 (\d+) 项$/, (m) => 'Generate selected ' + m[1] + (Number(m[1]) === 1 ? ' asset' : ' assets')],
      [/^(\d+) 项素材$/, (m) => m[1] + (Number(m[1]) === 1 ? ' asset' : ' assets')],
      [/^(\d+) 张 · (.*)$/, (m) => m[1] + (Number(m[1]) === 1 ? ' image · ' : ' images · ') + translateText(m[2])],
      [/^(.+) 岁 · (.*)$/, (m) => m[1] + ' years old · ' + m[2]],
      [/^(.+) 岁$/, (m) => m[1] + ' years old'],
      [/^角色参考图 (\d+)$/, (m) => 'Character reference image ' + m[1]],
      [/^素材参考图 (\d+)$/, (m) => 'Asset reference image ' + m[1]],
      [/^参考图不能超过 (.*)$/, (m) => 'Reference image must be under ' + m[1]],
      [/^图片不能超过 (.*)$/, (m) => 'Image must be under ' + m[1]],
      [/^PNG \/ JPG \/ WebP · 每张 (.*) 内 · 最多 (\d+) 张$/, (m) => 'PNG / JPG / WebP · Each under ' + m[1] + ' · Up to ' + m[2] + ' images'],
      [/^PNG \/ JPG \/ WebP · (.*) 内$/, (m) => 'PNG / JPG / WebP · ' + m[1] + ' max'],
      [/^请求失败（HTTP (\d+)）$/, (m) => 'Request failed (HTTP ' + m[1] + ')'],
      [/^无法读取本地库（HTTP (\d+)）$/, (m) => 'Could not read local library (HTTP ' + m[1] + ')'],
      [/^本地库保存失败（HTTP (\d+)）$/, (m) => 'Could not save local library (HTTP ' + m[1] + ')'],
      [/^图片保存失败（HTTP (\d+)）$/, (m) => 'Could not save image (HTTP ' + m[1] + ')'],
      [/^图片删除失败（HTTP (\d+)）$/, (m) => 'Could not delete image (HTTP ' + m[1] + ')'],
      [/^无法读取素材库（HTTP (\d+)）$/, (m) => 'Could not read asset library (HTTP ' + m[1] + ')'],
      [/^生成失败（HTTP (\d+)）$/, (m) => 'Generation failed (HTTP ' + m[1] + ')'],
      [/^提示词不能超过 (.*) 字符$/, (m) => 'Prompt cannot exceed ' + m[1] + ' characters'],
      [/^选中的素材不存在：(.*)$/, (m) => 'Selected asset not found: ' + m[1]],
      [/^选中的素材图片路径不合法：(.*)$/, (m) => 'Selected asset image path is invalid: ' + m[1]],
      [/^选中的素材图片不存在：(.*)$/, (m) => 'Selected asset image not found: ' + m[1]],
      [/^下载参考图失败：(.*)$/, (m) => 'Could not download reference image: ' + m[1]],
      [/^下载参考图失败（HTTP (.*)$/, (m) => 'Could not download reference image (HTTP ' + m[1]],
      [/^解析结果缺少 (.*)$/, (m) => 'Analysis result is missing ' + m[1]],
      [/^Codex 生成失败（退出码 (.*)$/, (m) => 'Codex generation failed (exit code ' + m[1]],
      [/^参考图上传失败：(.*)$/, (m) => 'Reference image upload failed: ' + m[1]],
      [/^抓取参考图失败：(.*)$/, (m) => 'Could not fetch reference image: ' + m[1]],
      [/^解析失败：(.*)$/, (m) => 'Analysis failed: ' + m[1]],
      [/^参考图生成失败：(.*)$/, (m) => 'Reference image generation failed: ' + m[1]],
      [/^参考图导入失败：(.*)$/, (m) => 'Reference image import failed: ' + m[1]],
      [/^补全失败：(.*)$/, (m) => 'Could not fill in: ' + m[1]],
      [/^删除失败：(.*)$/, (m) => 'Delete failed: ' + m[1]],
      [/^生成失败：(.*)$/, (m) => 'Generation failed: ' + m[1]],
      [/^(发型|服装|鞋履|姿势)生成失败：(.*)$/, (m) => uiWord(m[1]) + ' generation failed: ' + m[2]],
      [/^(.+)素材已入库$/, (m) => uiWord(m[1]) + ' asset added to library'],
      [/^素材库暂无(.+)$/, (m) => 'No ' + uiWord(m[1]) + ' in the asset library.'],
      [/^选择(.+)$/, (m) => 'Select ' + uiWord(m[1])],
      [/^参考图已导入[：:](.+)$/, (m) => 'Reference image imported: ' + m[1]],
      [/^(.+)角色图$/, (m) => uiWord(m[1]) + ' character render'],
      [/^(.+)角色卡$/, (m) => uiWord(m[1]) + ' character card'],
      [/^(.+)参考图$/, (m) => uiWord(m[1]) + ' reference image'],
    ]

    function translateDynamic(value) {
      for (const [pattern, build] of DYNAMIC_TRANSLATIONS) {
        const match = pattern.exec(value)
        if (match) return build(match)
      }
      return value
    }

    function translateText(value) {
      if (typeof value !== 'string' || !value) return value
      if (!/[\u4e00-\u9fff]/.test(value)) return value
      if (!isEnglishUI()) return value
      const translated = translate(value)
      if (translated && translated !== value) return translated
      return translateDynamic(value)
    }

    function translateChild(child) {
      if (typeof child === 'string') return translateText(child)
      if (Array.isArray(child)) return child.map(translateChild)
      return child
    }

    function translatePropValue(value, key) {
      if (typeof value === 'string') return translateText(value)
      if (key === 'options' && Array.isArray(value)) {
        return value.map((option) => {
          if (Array.isArray(option)) return option.map((entry, index) => index === 1 ? translateText(entry) : entry)
          if (option && typeof option === 'object') return { ...option, label: translateText(option.label) }
          return option
        })
      }
      return value
    }

    function translateProps(props) {
      if (!props || typeof props !== 'object') return props
      const next = { ...props }
      for (const key of ['placeholder', 'title', 'aria-label', 'alt', 'label', 'hint', 'description']) {
        if (key in next) next[key] = translatePropValue(next[key], key)
      }
      if (Array.isArray(next.options)) next.options = translatePropValue(next.options, 'options')
      return next
    }

    function confirmAction(message) {
      return window.confirm(translateText(message))
    }

    const CSS = String.raw`
      /* Theme and sizing stay within the host panel, including when its sidebar resizes. */
      .scl-root {
        --ink: var(--dsw-alias-label-primary, #202134);
        --paper: var(--dsw-alias-bg-layer-1, #fff);
        --canvas: color-mix(in srgb, var(--dsw-alias-bg-base, white) 96%, #6255de);
        --quiet: color-mix(in srgb, var(--ink) 66%, var(--paper));
        --muted: color-mix(in srgb, var(--ink) 56%, var(--paper));
        --line: color-mix(in srgb, var(--ink) 12%, var(--paper));
        --soft: color-mix(in srgb, var(--ink) 5%, var(--paper));
        --accent: color-mix(in srgb, #695bfa 73%, var(--ink));
        --tint: color-mix(in srgb, #796bf2 10%, var(--paper));
        --edge: color-mix(in srgb, #796bf2 48%, var(--paper));
        --danger: var(--dsw-alias-state-error-primary, #d14353);
        --shadow: 0 2px 4px #22204d06, 0 6px 20px #22204d03;
        container: studio / inline-size;
        height: 100%;
        min-height: 100%;
        min-width: 0;
        width: 100%;
        overflow: auto;
        background: var(--canvas);
        color: var(--ink);
        font: 13px/1.55 -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
        -webkit-font-smoothing: antialiased;
        overflow-wrap: anywhere;
      }
      .scl-root *, .scl-root *::before, .scl-root *::after { box-sizing: border-box; }
      .scl-root :is(button,input,textarea) { font: inherit; color: inherit; }
      .scl-root button {
        padding: 0;
        border: 0;
        background: transparent;
        cursor: pointer;
        transition: background-color .16s, color .16s, box-shadow .16s, border-color .16s, transform .16s;
      }
      .scl-root button:disabled { cursor: not-allowed; opacity: .5; }
      .scl-root button:focus-visible, .scl-root input[type=checkbox]:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
      }
      .scl-root img { display: block; }
      .scl-root svg { flex: none; display: block; }
      .scl-root :is(h1,h2,p) { margin: 0; }
      .scl-root h2 { font-size: 16px; line-height: 1.5; font-weight: 650; }
      .scl-shell { max-width: 1440px; margin: auto; padding: 0 clamp(16px, 4cqw, 60px) 48px; }
      .scl-topbar, .scl-editor-head {
        display: grid;
        grid-template-columns: minmax(0,1fr) auto minmax(0,1fr);
        align-items: center;
        gap: 16px;
      }
      .scl-topbar {
        position: relative;
        height: 72px;
        background: var(--paper);
        margin-inline: calc(50% - 50cqw);
        padding-inline: calc(50cqw - 50%);
      }
      .scl-topbar::after {
        content: "";
        position: absolute;
        bottom: 0;
        inset-inline: 0;
        height: 1px;
        background: var(--line);
      }
      .scl-brand, .scl-tabs, .scl-state, .scl-save, .scl-actions, .scl-steps,
      .scl-editor-title, .scl-view-switch, .scl-chip-row, .scl-selection {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .scl-brand { gap: 10px; line-height: 1.2; }
      .scl-brand strong { display: block; font-size: 18px; font-weight: 750; letter-spacing: -.045em; }
      .scl-brand small { font-size: 10px; font-weight: 500; letter-spacing: .055em; color: var(--quiet); }
      .scl-state { justify-self: end; color: var(--quiet); font-size: 12px; gap: 16px; }
      .scl-version { color: var(--muted); font-size: 11px; padding-right: 16px; border-right: 1px solid var(--line); }
      .scl-save::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #2ab58b; }
      .scl-save.assets::before { background: var(--accent); }
      .scl-save.saving::before { background: #dea03f; }
      .scl-save.error::before { background: var(--danger); }
      .scl-save.error { color: var(--danger); }
      .scl-tabs { align-self: stretch; gap: clamp(12px, 2.5cqw, 40px); }
      .scl-root .scl-tab, .scl-root .scl-step {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
        padding: 0 6px;
        gap: 8px;
        color: var(--quiet);
        font-size: 14px;
        font-weight: 550;
        white-space: nowrap;
      }
      .scl-tab:is([aria-current],:hover), .scl-step:is([aria-current],:enabled:hover) { color: var(--accent); }
      .scl-tab[aria-current]::after {
        content: "";
        position: absolute;
        z-index: 1;
        inset: auto 0 0;
        height: 3px;
        background: currentColor;
        border-radius: 4px 4px 0 0;
      }
      .scl-root .scl-tab:focus-visible { outline-offset: -4px; }
      .scl-page-head:not(.scl-editor-head), .scl-list-toolbar, .scl-panel-head,
      .scl-ref-bar, .scl-source-current, .scl-asset-pick-head, .scl-history-head,
      .scl-analyze-head, .scl-asset-title, .scl-detail-head, .scl-assets-error {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .scl-page-head { padding: 30px 0 22px; }
      .scl-page-head h1 { font-size: 26px; font-weight: 700; letter-spacing: -.025em; line-height: 1.4; }
      .scl-count, .scl-badge, .scl-tag, .scl-char-format {
        display: inline-block;
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 500;
        background: var(--soft);
        color: var(--quiet);
        white-space: nowrap;
      }
      .scl-count { font-size: 14px; color: var(--accent); background: var(--tint); margin-left: 10px; vertical-align: middle; }
      .scl-actions, .scl-selection, .scl-chip-row { flex-wrap: wrap; }
      .scl-root :is(.scl-btn,.scl-icon-btn,.scl-generate,.scl-mode-tab,.scl-chip) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        gap: 6px;
        height: 34px;
        padding: 0 13px;
        border: 1px solid var(--line);
        border-radius: 9px;
        background: var(--paper);
        color: var(--ink);
        font-weight: 500;
        white-space: nowrap;
      }
      .scl-root .scl-icon-btn { width: 34px; padding: 0; color: var(--quiet); }
      .scl-root :is(.scl-icon-btn,.scl-btn):enabled:hover { color: var(--accent); background: var(--tint); border-color: var(--edge); }
      .scl-root .scl-icon-btn.danger:enabled:hover, .scl-root .scl-render-delete:hover { color: var(--danger); background: var(--soft); border-color: var(--danger); }
      .scl-root :is(.scl-primary,.scl-generate) {
        height: 40px;
        padding: 0 18px;
        border: none;
        border-radius: 10px;
        background: #6153da;
        color: #fff;
        box-shadow: inset 0 1px 0 #ffffff30, 0 3px 7px #5143ce24;
        font-size: 14px;
        font-weight: 600;
      }
      .scl-root .scl-generate { width: 100%; margin-top: 14px; }
      .scl-root .scl-generate-inline { width: auto; margin: 0; height: 36px; padding: 0 14px; font-size: 13px; }
      .scl-root :is(.scl-primary,.scl-generate):enabled:hover { background: #5142c8; color: white; box-shadow: 0 4px 12px #5143ce38; }
      .scl-root :is(.scl-btn,.scl-generate,.scl-icon-btn):enabled:active { transform: scale(.97); }
      .scl-root .scl-text-btn { color: var(--accent); font-size: 12px; }
      .scl-root .scl-text-btn:hover { text-decoration: underline; }
      .scl-mode-tabs, .scl-view-switch {
        display: flex;
        align-items: center;
        background: var(--soft);
        border-radius: 10px;
        padding: 3px;
        gap: 3px;
      }
      .scl-mode-tabs { margin-bottom: 14px; }
      .scl-page-head .scl-mode-tabs { background: var(--line); margin: 0; }
      .scl-root .scl-mode-tab, .scl-view-switch .scl-icon-btn {
        flex: 1;
        height: 32px;
        border: none;
        padding: 0 8px;
        background: transparent;
        color: var(--quiet);
        border-radius: 7px;
        font-size: 12px;
      }
      .scl-page-head .scl-mode-tab { padding: 0 16px; font-size: 13px; }
      .scl-root .scl-mode-tab:hover { color: var(--accent); }
      .scl-root :is(.scl-mode-tab,.scl-icon-btn)[aria-pressed=true] {
        color: var(--accent);
        background: var(--paper);
        box-shadow: 0 1px 4px #1615321c;
        font-weight: 600;
      }
      /* Galleries */
      .scl-list-toolbar { margin-bottom: 18px; }
      .scl-root .scl-chip { background: none; border-color: transparent; padding: 0 12px; color: var(--quiet); gap: 8px; }
      .scl-chip span { font-size: 12px; font-variant-numeric: tabular-nums; opacity: .85; }
      .scl-root .scl-chip:hover { color: var(--accent); }
      .scl-root .scl-chip[aria-pressed=true] { background: var(--ink); color: var(--paper); }
      .scl-chip-row { gap: 3px; }
      .scl-search {
        display: flex;
        align-items: center;
        gap: 8px;
        background: var(--paper);
        border: 1px solid var(--line);
        height: 38px;
        border-radius: 10px;
        color: var(--muted);
        padding: 0 8px 0 12px;
        width: clamp(240px, 24cqw, 320px);
        max-width: 100%;
      }
      .scl-search input { flex: 1; min-width: 0; padding: 0; color: var(--ink); border: none; background: none; outline: none; }
      .scl-search .scl-icon-btn { border: none; width: 24px; height: 24px; }
      .scl-char-grid, .scl-asset-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px),1fr));
        gap: clamp(14px, 1.6cqw, 22px);
      }
      .scl-char-card, .scl-root .scl-asset-card, .scl-panel, .scl-history {
        min-width: 0;
        position: relative;
        background: var(--paper);
        border-radius: 16px;
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        transition: border-color .2s, box-shadow .2s, transform .2s;
      }
      .scl-char-card, .scl-asset-card { overflow: hidden; }
      .scl-char-card:is(:hover,:focus-within), .scl-root .scl-asset-card:hover {
        border-color: var(--edge);
        box-shadow: 0 7px 20px #22204d12;
        transform: translateY(-2px);
      }
      .scl-root .scl-char-main {
        display: grid;
        grid-template-columns: minmax(0,1fr) auto;
        align-items: center;
        text-align: left;
        width: 100%;
        padding: 10px 10px 0;
      }
      .scl-char-cover {
        display: grid;
        place-items: center;
        grid-column: 1 / -1;
        width: 100%;
        grid-template: minmax(0,1fr) / minmax(0,1fr);
        aspect-ratio: 1.45;
        overflow: hidden;
        border-radius: 10px;
        color: var(--edge);
        background: var(--soft);
      }
      .scl-char-cover img { width: 100%; height: 100%; min-height: 0; min-width: 0; object-fit: contain; }
      .scl-char-body { padding: 14px 6px 16px; min-width: 0; }
      .scl-char-body strong, .scl-char-body span, .scl-asset-title strong,
      .scl-pick-item span, .scl-source-char span, .scl-editor-title h1,
      .scl-asset-pick-head strong, .scl-selection span, .scl-image-dialog-bar span {
        display: block;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .scl-char-body strong { font-size: 16px; font-weight: 650; }
      .scl-char-body span { margin-top: 3px; font-size: 12px; color: var(--quiet); }
      .scl-char-format { margin-inline: 6px; }
      .scl-char-format.draft, .scl-badge.required { background: var(--tint); color: var(--accent); }
      .scl-quick { display: flex; position: absolute; top: 18px; right: 18px; gap: 6px; }
      .scl-quick .scl-icon-btn, .scl-root .scl-render-delete {
        width: 30px;
        height: 30px;
        background: var(--paper);
        box-shadow: 0 2px 8px #1615321c;
      }
      .scl-char-grid.compact { grid-template-columns: minmax(0,1fr); gap: 8px; }
      .compact .scl-char-card { display: flex; align-items: center; padding-right: 14px; border-radius: 12px; }
      .compact .scl-char-main { grid-template-columns: 92px minmax(0,1fr) auto; gap: 10px; padding: 8px; min-width: 0; }
      .compact .scl-char-cover { grid-column: auto; }
      .compact .scl-char-body { padding-block: 0; }
      .compact .scl-quick { position: static; }
      .scl-asset-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%,186px),1fr)); gap: 16px; }
      .scl-root .scl-asset-card { display: flex; flex-direction: column; text-align: left; }
      .scl-asset-cover { width: 100%; aspect-ratio: 3 / 4; background: var(--soft); overflow: hidden; }
      .scl-asset-cover img { width: 100%; height: 100%; object-fit: contain; }
      .scl-asset-body { width: 100%; padding: 12px; }
      .scl-asset-title { flex-wrap: nowrap; gap: 6px; }
      .scl-tag { font-size: 11px; padding: 2px 6px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
      .scl-asset-title .scl-tag { flex: none; color: var(--accent); background: var(--tint); }
      .scl-asset-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
      .scl-asset-body .scl-asset-tags:empty { display: none; }
      /* Editors */
      .scl-editor-head > .scl-icon-btn { justify-self: end; }
      .scl-editor-title h1 { font-size: 22px; }
      .scl-steps { gap: 10px; }
      .scl-root .scl-step { font-size: 13px; padding: 4px 0; }
      .scl-step span {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: var(--paper);
        border: 1px solid var(--line);
        font-size: 12px;
      }
      .scl-step[aria-current] span { background: var(--accent); color: var(--paper); border: none; }
      .scl-step-line { width: 40px; height: 1px; background: var(--line); }
      .scl-workbench {
        display: grid;
        grid-template-columns: clamp(340px, 35%, 440px) minmax(0, 1fr);
        gap: 20px;
        align-items: start;
      }
      .scl-col { display: grid; grid-template-columns: minmax(0,1fr); gap: 16px; }
      .scl-panel, .scl-history { padding: clamp(16px, 1.6cqw, 22px); }
      .scl-panel-head, .scl-history-head, .scl-analyze-head { margin-bottom: 14px; }
      .scl-panel-head > div:first-child { flex: 1 1 90px; }
      .scl-panel-head .scl-actions { justify-content: flex-end; }
      .scl-panel-head p, .scl-root .scl-hint, .scl-empty p, .scl-preview-empty p,
      .scl-history-head span, .scl-analyze-result-info p, .scl-detail-en, .scl-error {
        margin-top: 6px;
        font-size: 12px;
        line-height: 1.65;
        color: var(--quiet);
      }
      .scl-root .scl-hint { margin-top: 10px; }
      .scl-page-head .scl-hint, .scl-history-head span { margin: 0; }
      .scl-root .scl-error { color: var(--danger); }
      .scl-fields, .scl-analyze-fields, .scl-check-list, .scl-analyze-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0,1fr));
        gap: 12px;
      }
      .scl-field { display: grid; gap: 5px; min-width: 0; align-content: start; }
      .scl-field > span { font-size: 12px; font-weight: 500; color: var(--quiet); }
      .scl-field-wide { grid-column: 1 / -1; }
      .scl-root :is(.scl-field input,textarea,.scl-url-input) {
        width: 100%;
        min-width: 0;
        padding: 8px 10px;
        background: var(--paper);
        border: 1px solid var(--line);
        border-radius: 8px;
        outline: none;
        transition: border-color .16s, box-shadow .16s;
      }
      .scl-field input, .scl-url-input { height: 36px; }
      .scl-root textarea { resize: vertical; display: block; min-height: 80px; line-height: 1.65; }
      .scl-root :is(input,textarea)::placeholder { color: var(--muted); }
      .scl-root :is(.scl-field input,textarea,.scl-url-input):focus, .scl-search:focus-within {
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--tint);
      }
      .scl-url-row { display: flex; gap: 8px; margin-top: 10px; align-items: center; }
      .scl-root .scl-drop {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        width: 100%;
        padding: 20px 12px;
        min-height: 172px;
        border: 1px dashed var(--edge);
        border-radius: 12px;
        background: var(--canvas);
        color: var(--quiet);
        font-size: 12px;
      }
      .scl-drop > * { pointer-events: none; }
      .scl-drop svg { color: var(--accent); margin-bottom: 6px; }
      .scl-drop strong { font-size: 14px; font-weight: 600; color: var(--ink); }
      .scl-drop .scl-drop-meta { font-size: 11px; }
      .scl-root .scl-drop:is(:enabled:hover,.dragging) { background: var(--tint); border-color: var(--accent); }
      .scl-ref-bar, .scl-source-current { margin-top: 10px; color: var(--quiet); font-size: 12px; }
      .scl-ref-bar { margin-bottom: 10px; }
      .scl-ref-bar:last-child { margin-bottom: 0; }
      .scl-ref-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(130px,100%),1fr)); gap: 8px; width: 100%; }
      .scl-ref-tile { overflow: hidden; position: relative; border-radius: 10px; background: var(--soft); }
      .scl-root .scl-image-trigger { display: flex; align-items: center; justify-content: center; min-width: 0; width: 100%; height: 100%; cursor: zoom-in; }
      .scl-image-trigger img { max-width: 100%; max-height: 100%; object-fit: contain; }
      .scl-ref-tile img { width: 100%; height: 174px; }
      .scl-root :is(.scl-ref-primary,.scl-ref-remove) {
        position: absolute;
        top: 6px;
        padding: 4px 6px;
        border-radius: 6px;
        font-size: 11px;
        box-shadow: 0 1px 5px #19153314;
      }
      .scl-root .scl-ref-primary { left: 6px; background: var(--paper); color: var(--accent); }
      .scl-root .scl-ref-remove { right: 6px; color: white; background: #19162ccc; }
      .scl-root .scl-ref-remove:hover { background: var(--danger); }
      .scl-ref-mini, .scl-ref-mini-grid { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 12px; }
      .scl-ref-mini-grid { gap: 6px; }
      .scl-ref-mini-grid img { width: 56px; height: 72px; object-fit: cover; object-position: top; }
      .scl-ref-mini span { display: block; color: var(--quiet); }
      .scl-ref-placeholder { padding: 18px; border: 1px dashed var(--line); border-radius: 9px; }
      .scl-ref-stage, .scl-preview, .scl-render-preview, .scl-panel > .scl-preview-empty, .scl-empty {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: clamp(320px, 50dvh, 570px);
        border: 1px solid var(--line);
        border-radius: 12px;
        overflow: hidden;
        background: radial-gradient(circle, var(--line) .8px, transparent 1px) 0 0 / 16px 16px, var(--canvas);
      }
      .scl-preview img { width: 100%; max-height: 63dvh; }
      .scl-ref-stage { padding: 14px; }
      .scl-ref-stage .scl-ref-grid { grid-template-columns: repeat(auto-fit,minmax(min(100%,180px),1fr)); }
      .scl-ref-stage img { height: auto; max-height: 54dvh; }
      .scl-preview-empty, .scl-empty {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-direction: column;
        text-align: center;
        padding: 30px 18px;
      }
      .scl-preview-empty b { font-size: 15px; font-weight: 600; }
      .scl-empty { background-color: var(--paper); min-height: clamp(340px, 58dvh, 630px); }
      .scl-empty h2 { font-size: 20px; }
      .scl-empty p { font-size: 13px; }
      .scl-empty :is(.scl-actions,.scl-btn) { margin-top: 18px; }
      .scl-art {
        position: relative;
        width: 116px;
        height: 94px;
        color: var(--accent);
        margin-bottom: 18px;
      }
      .scl-art::before, .scl-art::after, .scl-art div {
        content: "";
        position: absolute;
        inset: 7px 26px;
        border-radius: 12px;
        border: 1px solid var(--edge);
        background: var(--tint);
        transform: rotate(-18deg) translate(-12px,1px);
      }
      .scl-art::after { transform: rotate(18deg) translate(12px,1px); }
      .scl-art div {
        display: grid;
        place-items: center;
        transform: translateY(-4px);
        background: var(--paper);
        box-shadow: 0 8px 16px #32207e14;
        z-index: 1;
      }
      .scl-art > svg { position: absolute; right: -4px; top: -7px; z-index: 2; }
      .scl-loader { width: 32px; height: 32px; border: 3px solid var(--edge); border-top-color: var(--accent); border-radius: 50%; animation: scl-spin .85s linear infinite; margin-bottom: 12px; }
      @keyframes scl-spin { to { transform: rotate(360deg); } }
      .scl-card-templates-wrap { position: relative; margin-bottom: 16px; }
      .scl-card-templates { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 10px; }
      .scl-root .scl-card-template {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 4px 8px;
        padding: 9px;
        font-size: 12px;
        border-radius: 10px;
        border: 1px solid var(--line);
      }
      .scl-card-template-visual { width: 100%; }
      .scl-card-template-visual svg { width: 100%; height: 58px; }
      .scl-card-template-hint { color: var(--quiet); font-size: 11px; }
      .scl-template-popover {
        position: absolute;
        z-index: 5;
        top: calc(100% + 8px);
        inset-inline: 0;
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 16px;
        background: var(--paper);
        border: 1px solid var(--line);
        border-radius: 12px;
        pointer-events: none;
        box-shadow: 0 8px 25px #1c174620;
      }
      .scl-template-popover svg { width: min(52%,270px); }
      .scl-template-popover span { display: block; font-size: 12px; color: var(--quiet); }
      .scl-check-list { gap: 8px; }
      .scl-check { display: flex; align-items: flex-start; padding: 10px; gap: 7px; border-radius: 10px; cursor: pointer; border: 1px solid var(--line); }
      .scl-check input { margin: 3px 0 0; accent-color: var(--accent); }
      .scl-check small { display: block; margin-top: 3px; color: var(--quiet); font-size: 11px; }
      .scl-check.active { border-color: var(--edge); background: var(--tint); }
      .scl-analyze-grid { grid-template-columns: repeat(auto-fit,minmax(min(100%,300px),1fr)); }
      .scl-analyze-card { padding: 14px; border: 1px solid var(--line); min-width: 0; border-radius: 12px; }
      .scl-analyze-result img { width: 100%; border-radius: 8px; margin-bottom: 12px; }
      /* Render selections and history */
      .scl-source-chars, .scl-asset-strip {
        display: grid;
        grid-template-columns: repeat(auto-fill,minmax(92px,1fr));
        gap: 8px;
        max-height: 222px;
        padding: 3px;
        overflow: auto;
        scrollbar-width: thin;
      }
      .scl-asset-strip { grid-template-columns: repeat(auto-fill,minmax(68px,1fr)); }
      .scl-root :is(.scl-source-char,.scl-pick-item), .scl-render-item {
        position: relative;
        min-width: 0;
        border: 1px solid var(--line);
        border-radius: 8px;
        overflow: hidden;
        text-align: left;
      }
      .scl-source-char img, .scl-pick-item img { width: 100%; height: 76px; object-fit: contain; background: var(--soft); }
      .scl-source-char span, .scl-pick-item span { font-size: 11px; padding: 4px 6px; }
      .scl-root :is(.scl-source-char,.scl-pick-item,.scl-card-template):hover { border-color: var(--edge); }
      .scl-root :is(.scl-source-char,.scl-pick-item,.scl-card-template,.scl-render-item).active {
        border-color: var(--accent);
        box-shadow: 0 0 0 1px var(--accent);
        background: var(--tint);
        color: var(--accent);
      }
      .scl-root :is(.scl-source-char,.scl-pick-item,.scl-card-template).active::after {
        content: "✓";
        position: absolute;
        top: 4px;
        right: 4px;
        width: 17px;
        line-height: 17px;
        font-size: 12px;
        border-radius: 50%;
        font-weight: bold;
        text-align: center;
        color: var(--paper);
        background: var(--accent);
      }
      .scl-asset-pick-head { margin-bottom: 6px; flex-wrap: nowrap; }
      .scl-asset-pick-head button { flex: none; }
      .scl-render-upload img { max-height: 250px; border-radius: 10px; }
      .scl-render-upload .scl-actions { margin-top: 10px; justify-content: center; }
      .scl-render-preview { height: clamp(330px,52dvh,750px); }
      .scl-render-preview img { height: 100%; }
      .scl-selection { margin-top: 12px; gap: 6px; }
      .scl-root .scl-selection button {
        max-width: 100%;
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 12px;
        color: var(--accent);
        background: var(--tint);
        padding: 4px 8px;
        border-radius: 7px;
      }
      .scl-selection span { max-width: 14em; }
      .scl-render-grid { display: flex; gap: 10px; overflow: auto; scrollbar-width: thin; padding: 3px; }
      .scl-render-item { flex: none; width: 74px; }
      .scl-render-thumb, .scl-render-thumb img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
      .scl-root .scl-render-delete { position: absolute; top: 4px; right: 4px; display: grid; place-items: center; border-radius: 8px; width: 25px; height: 25px; }
      .scl-root :is(.scl-image-trigger,.scl-render-thumb,.scl-char-main):focus-visible { outline-offset: -3px; }
      /* Media viewer and asset details */
      .scl-image-dialog, .scl-asset-dialog {
        margin: auto;
        padding: 0;
        max-width: 96vw;
        max-height: 94dvh;
        background: var(--paper);
        color: var(--ink);
        border: none;
        border-radius: 16px;
        box-shadow: 0 12px 75px #11112640;
        overflow: hidden;
      }
      .scl-root dialog::backdrop { background: #111321b8; backdrop-filter: blur(5px); }
      .scl-image-dialog-bar { display: flex; align-items: center; gap: 8px; padding: 12px 14px; }
      .scl-image-dialog-bar span { flex: 1; font-weight: 600; }
      .scl-zoom-area { max-height: calc(94dvh - 58px); overflow: auto; }
      .scl-root .scl-zoom { display: block; width: max-content; margin: auto; cursor: zoom-in; }
      .scl-zoom img { max-width: 96vw; max-height: calc(94dvh - 58px); object-fit: contain; }
      .scl-root .scl-zoom[aria-pressed=true] { cursor: zoom-out; }
      .scl-zoom[aria-pressed=true] img { max-width: none; max-height: none; }
      .scl-asset-dialog { width: min(1000px,94vw); }
      .scl-detail { display: grid; grid-template-columns: minmax(0,.9fr) minmax(0,1.1fr); }
      .scl-detail-media { display: grid; place-items: center; background: var(--soft); }
      .scl-detail-media img { max-width: 100%; max-height: 94dvh; object-fit: contain; }
      .scl-detail-info { max-height: 94dvh; padding: 24px; overflow: auto; }
      .scl-detail-head h2 { margin-top: 4px; font-size: 22px; }
      .scl-kicker, .scl-detail-label { color: var(--accent); font-size: 12px; font-weight: 600; }
      .scl-root .scl-detail-desc { margin-top: 16px; white-space: pre-wrap; line-height: 1.75; }
      .scl-detail-fields { margin-top: 14px; }
      .scl-detail-row { display: grid; grid-template-columns: 74px 1fr; gap: 8px; border-top: 1px solid var(--line); padding: 8px 0; font-size: 12px; }
      .scl-detail-row span { color: var(--quiet); }
      .scl-detail-row strong { font-weight: 500; }
      .scl-detail-prompt { margin-top: 14px; padding: 14px; border-radius: 10px; background: var(--soft); }
      .scl-detail-prompt pre { margin: 6px 0 0; font: 12px/1.7 ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
      .scl-toast {
        position: fixed;
        z-index: 80;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        width: max-content;
        max-width: min(520px,95cqw);
        border-radius: 10px;
        padding: 11px 16px;
        color: var(--paper);
        background: var(--ink);
        box-shadow: 0 6px 26px #16153222;
        pointer-events: none;
      }
      @media (hover: hover) and (pointer: fine) {
        .scl-char-grid:not(.compact) .scl-quick, .scl-root .scl-render-delete { opacity: 0; transition: opacity .16s; pointer-events: none; }
        .scl-char-grid:not(.compact) .scl-char-card:is(:hover,:focus-within) .scl-quick,
        .scl-render-item:is(:hover,:focus-within) .scl-render-delete { opacity: 1; pointer-events: auto; }
      }
      @media (prefers-reduced-motion: reduce) {
        .scl-root *, .scl-root button { transition: none; animation: none; }
        .scl-root .scl-char-card:hover, .scl-root .scl-asset-card:hover { transform: none; }
      }
      @media (max-width: 740px) {
        .scl-detail { grid-template-columns: 1fr; max-height: 94dvh; overflow: auto; }
        .scl-detail-media img { max-height: 38dvh; }
        .scl-detail-info { max-height: none; overflow: visible; padding: 16px; }
      }
      @container studio (min-width: 841px) {
        .scl-workbench > .scl-col.scl-sticky {
          position: sticky;
          top: 16px;
        }
        .scl-render-page .scl-col:first-child .scl-generate { display: none; }
      }
      @container studio (max-width: 1000px) {
        .scl-version { display: none; }
        .scl-shell { padding-inline: 22px; }
        .scl-workbench { gap: 14px; }
        .scl-steps { gap: 6px; }
        .scl-step-line { width: 20px; }
      }
      @container studio (max-width: 840px) {
        .scl-workbench { grid-template-columns: minmax(0,1fr); }
        .scl-page-head { padding: 22px 0 16px; }
        .scl-editor-head { grid-template-columns: minmax(0,1fr) auto; }
        .scl-steps { grid-area: 2 / 1 / 3 / -1; justify-content: center; }
        .scl-step-line { width: 50px; }
        .scl-list-toolbar .scl-actions { width: 100%; }
        .scl-search { width: auto; flex: 1; min-width: 0; }
        .scl-char-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
        .scl-asset-grid { grid-template-columns: repeat(auto-fill, minmax(150px,1fr)); }
        .scl-ref-stage, .scl-preview, .scl-render-preview, .scl-panel > .scl-preview-empty { min-height: 280px; }
      }
      @container studio (max-width: 660px) {
        .scl-topbar { grid-template-columns: 1fr auto; height: auto; gap: 6px; padding-top: 12px; }
        .scl-tabs { grid-area: 2 / 1 / 3 / -1; justify-content: space-between; height: 46px; gap: 0; }
        .scl-root .scl-tab { flex: 1; font-size: 13px; gap: 5px; }
        .scl-shell { padding-inline: 14px; }
        .scl-page-head h1 { font-size: 21px; }
        .scl-page-head .scl-mode-tab { padding: 0 9px; }
        .scl-root .scl-chip { padding: 0 8px; gap: 5px; font-size: 12px; }
        .scl-char-format { font-size: 10px; }
        .compact .scl-char-main { grid-template-columns: 66px minmax(0,1fr); }
        .compact .scl-char-format { display: none; }
        .scl-char-grid:not(.compact) { grid-template-columns: minmax(0,1fr); }
        .scl-asset-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; }
        .scl-card-templates { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 5px; }
        .scl-root .scl-card-template { padding: 6px 2px; flex-direction: column; }
        .scl-card-template-visual svg { height: 40px; }
        .scl-root .scl-mode-tab { padding-inline: 5px; gap: 2px; }
        .scl-editor-title { gap: 6px; }
        .scl-panel-head > div:first-child { flex-basis: 120px; }
        .scl-panel-head .scl-actions { justify-content: flex-start; }
      }
      @container studio (max-width: 360px) {
        .scl-panel { padding: 12px; }
        .scl-fields, .scl-analyze-fields, .scl-check-list { grid-template-columns: minmax(0,1fr); }
        .scl-step-line { width: 14px; }
        .scl-root .scl-mode-tab { padding: 0 3px; font-size: 11px; }
        .scl-root .scl-tab { font-size: 12px; }
        .scl-panel-head .scl-actions { gap: 5px; }
        .scl-root .scl-generate-inline { padding-inline: 9px; }

      }

      .scl-pose-db-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(180px,1fr)); gap: 8px; margin-top: 12px; max-height: 320px; overflow: auto; }
      .scl-root .scl-pose-db-card { display: grid; gap: 3px; text-align: left; padding: 9px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); color: var(--ink); cursor: pointer; }
      .scl-root .scl-pose-db-card:hover { border-color: var(--edge); }
      .scl-pose-db-card small { color: var(--quiet); overflow-wrap: anywhere; }
      .scl-pose-db-preview { display: grid; grid-template-columns: minmax(180px, 260px) minmax(0,1fr); gap: 16px; align-items: start; margin-top: 12px; }
      .scl-pose-db-preview img { width: 100%; max-height: 380px; object-fit: contain; background: var(--soft); border-radius: 10px; }
      .scl-pose-db-meta { display: grid; gap: 10px; min-width: 0; }
      @container studio (max-width: 660px) {
        .scl-pose-db-preview { grid-template-columns: 1fr; }
      }
    `

    function now() {
      return new Date().toISOString()
    }

    function uid(prefix) {
      return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9)
    }

    function formatTime(value) {
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return new Intl.DateTimeFormat(isEnglishUI() ? 'en-US' : 'zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date)
    }

    function imageUrl(imageId) {
      return API + '/image/' + encodeURIComponent(imageId)
    }

    async function fetchLibrary() {
      const response = await fetch(API + '/library', {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      if (!response.ok) throw new Error('无法读取本地库（HTTP ' + response.status + '）')
      return response.json()
    }

    async function putLibrary(value) {
      const response = await fetch(API + '/library', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(value),
      })
      if (!response.ok) throw new Error('本地库保存失败（HTTP ' + response.status + '）')
      return response.json()
    }

    async function putLibraryImage(id, blob) {
      const response = await fetch(imageUrl(id), {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': blob.type || 'image/png' },
        body: blob,
      })
      if (!response.ok) throw new Error('图片保存失败（HTTP ' + response.status + '）')
      return response.json()
    }

    async function deleteLibraryImage(id) {
      const response = await fetch(imageUrl(id), { method: 'DELETE', credentials: 'same-origin' })
      if (!response.ok && response.status !== 404) throw new Error('图片删除失败（HTTP ' + response.status + '）')
    }


    // -----------------------------------------------------------------------
    // Studio UI state that survives the main-panel unmount.
    // The DSH main slot unmounts Character Studio when another sidebar tab or
    // session is selected.  React state in the component is therefore too
    // short-lived: keep the workspace state in this module-scoped store and
    // subscribe to it.  Setters and async operation callbacks keep working
    // after unmount, and a remount sees the latest state and operation result.
    // -----------------------------------------------------------------------
    const STUDIO_STATE = { lab: {}, assets: {}, render: {} }
    const STUDIO_STATE_LISTENERS = new Map()
    const STUDIO_SCROLL_POSITIONS = new Map()
    let studioLibrarySaveTimer = null
    let studioLibrarySaveLatest = null
    let studioLibrarySaveChain = Promise.resolve()
    let studioLibrarySaveError = null

    function studioScope(scope) {
      return STUDIO_STATE[scope] || (STUDIO_STATE[scope] = {})
    }

    function studioStateKey(scope, key) {
      return scope + ':' + key
    }

    function readStudioState(scope, key) {
      return studioScope(scope)[key]
    }

    function notifyStudioState(scope, key) {
      const listeners = STUDIO_STATE_LISTENERS.get(studioStateKey(scope, key))
      if (!listeners) return
      for (const listener of [...listeners]) listener()
    }

    function writeStudioState(scope, key, value) {
      const cache = studioScope(scope)
      if (Object.is(cache[key], value)) return
      cache[key] = value
      notifyStudioState(scope, key)
    }

    function useStudioState(scope, key, initial) {
      const cache = studioScope(scope)
      if (!(key in cache)) cache[key] = typeof initial === 'function' ? initial() : initial
      const [, bump] = useState(0)
      useEffect(() => {
        const stateKey = studioStateKey(scope, key)
        let listeners = STUDIO_STATE_LISTENERS.get(stateKey)
        if (!listeners) {
          listeners = new Set()
          STUDIO_STATE_LISTENERS.set(stateKey, listeners)
        }
        const listener = () => bump((value) => value + 1)
        listeners.add(listener)
        // Catch an async result that landed between render and subscription.
        listener()
        return () => {
          listeners.delete(listener)
          if (!listeners.size) STUDIO_STATE_LISTENERS.delete(stateKey)
        }
      }, [scope, key])
      const setter = useCallback((next) => {
        const current = studioScope(scope)[key]
        const value = typeof next === 'function' ? next(current) : next
        if (Object.is(value, current)) return
        studioScope(scope)[key] = value
        if (scope === 'lab' && key === 'store' && value) scheduleLibrarySave(value)
        notifyStudioState(scope, key)
      }, [scope, key])
      return [cache[key], setter]
    }

    function scheduleLibrarySave(value) {
      studioLibrarySaveLatest = value
      if (studioLibrarySaveTimer) clearTimeout(studioLibrarySaveTimer)
      studioLibrarySaveTimer = setTimeout(() => {
        studioLibrarySaveTimer = null
        flushLibrarySave().catch(() => {})
      }, 500)
    }

    async function flushLibrarySave() {
      if (studioLibrarySaveTimer) {
        clearTimeout(studioLibrarySaveTimer)
        studioLibrarySaveTimer = null
      }
      const value = studioLibrarySaveLatest
      if (!value) {
        await studioLibrarySaveChain
        return
      }
      studioLibrarySaveLatest = null
      writeStudioState('lab', 'saveState', 'saving')
      const run = studioLibrarySaveChain.then(() => putLibrary(value))
      studioLibrarySaveChain = run.catch(() => {})
      try {
        await run
        studioLibrarySaveError = null
        if (!studioLibrarySaveLatest) writeStudioState('lab', 'saveState', 'saved')
      } catch (error) {
        studioLibrarySaveError = error
        writeStudioState('lab', 'saveState', 'error')
        if (!studioLibrarySaveLatest) scheduleLibrarySave(value)
        throw error
      }
    }

    async function waitForPendingLibrarySave() {
      if (studioLibrarySaveTimer) {
        clearTimeout(studioLibrarySaveTimer)
        studioLibrarySaveTimer = null
        await flushLibrarySave().catch(() => {})
      } else {
        await studioLibrarySaveChain
      }
      if (studioLibrarySaveError) throw studioLibrarySaveError
      await studioLibrarySaveChain
    }

    function studioIsBusy() {
      const lab = studioScope('lab')
      const assets = studioScope('assets')
      const render = studioScope('render')
      return Boolean(
        lab.uploading || lab.generating || lab.generatingReference || lab.completing || lab.importing
        || assets.fetching || assets.uploading || assets.analyzing || assets.generatingAll
        || Object.values(assets.status || {}).includes('generating')
        || render.generating || render.uploading
        || assets.poseDb?.importing
      )
    }

    async function fetchStudioAssetIndexes() {
      const response = await fetch(API + '/assets', {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      if (!response.ok) throw new Error('无法读取素材库（HTTP ' + response.status + '）')
      return response.json()
    }

    async function refreshStudioFromDisk() {
      if (studioIsBusy()) throw new Error('有任务进行中，完成后再刷新')
      await waitForPendingLibrarySave()
      const beforeStore = readStudioState('lab', 'store')
      const beforeAssets = readStudioState('assets', 'data')
      const beforeRenderAssets = readStudioState('render', 'assetData')
      const [libraryPayload, assetPayload] = await Promise.all([fetchLibrary(), fetchStudioAssetIndexes()])
      const assetsApplied = readStudioState('assets', 'data') === beforeAssets
      if (readStudioState('lab', 'store') === beforeStore) {
        const next = normalizeStore(libraryPayload)
        writeStudioState('lab', 'store', next)
        writeStudioState('lab', 'loadError', '')
        const selectedId = readStudioState('lab', 'selectedId')
        if (selectedId && !next.characters.some((character) => character.id === selectedId)) {
          writeStudioState('lab', 'selectedId', null)
          if (readStudioState('lab', 'view') === 'editor') writeStudioState('lab', 'view', 'list')
          writeStudioState('lab', 'step', 1)
          writeStudioState('lab', 'previewImage', null)
        }
      }
      if (assetsApplied) {
        writeStudioState('assets', 'data', assetPayload.types || {})
        writeStudioState('assets', 'libraryDir', assetPayload.libraryDir || '')
        writeStudioState('assets', 'loadError', '')
        writeStudioState('assets', 'loaded', true)
      }
      if (readStudioState('render', 'assetData') === beforeRenderAssets) {
        writeStudioState('render', 'assetData', assetPayload.types || {})
        writeStudioState('render', 'assetsError', '')
      }
      if (assetsApplied) {
        const selectedAssets = readStudioState('render', 'selected')
        if (selectedAssets && typeof selectedAssets === 'object') {
          const nextSelected = { ...selectedAssets }
          let changed = false
          for (const type of ['hair', 'outfit', 'shoe', 'pose']) {
            const id = nextSelected[type]
            if (!id) continue
            if (!(assetPayload.types?.[type]?.items || []).some((item) => item.id === id)) {
              nextSelected[type] = null
              changed = true
            }
          }
          if (changed) writeStudioState('render', 'selected', nextSelected)
        }
        const detail = readStudioState('assets', 'detail')
        if (detail && !(assetPayload.types?.[detail.type]?.items || []).some((item) => item.id === detail.id)) {
          writeStudioState('assets', 'detail', null)
        }
      }
      return {
        characters: libraryPayload?.characters?.length || 0,
        renders: libraryPayload?.renders?.length || 0,
      }
    }

    function readReferenceIds(raw) {
      const ids = []
      const push = (id) => {
        if (typeof id !== 'string' || !id || ids.includes(id) || ids.length >= MAX_REFERENCE_IMAGES) return
        ids.push(id)
      }
      if (Array.isArray(raw?.referenceImageIds)) {
        for (const id of raw.referenceImageIds) push(id)
      }
      push(raw?.referenceImageId)
      return ids
    }

    function blankCharacter() {
      return {
        schemaVersion: 3,
        id: uid('char'),
        profile: prompts.blankProfile(),
        notes: '',
        referenceImageId: null,
        referenceImageIds: [],
        referenceSource: null,
        referencePrompt: '',
        card: null,
        createdAt: now(),
        updatedAt: now(),
      }
    }

    function normalizeCard(raw) {
      if (!raw || typeof raw !== 'object' || typeof raw.imageId !== 'string') return null
      return {
        imageId: raw.imageId,
        prompt: typeof raw.prompt === 'string' ? raw.prompt : '',
        template: (prompts?.CARD_TEMPLATES || []).some((item) => item.key === raw.template) ? raw.template : 'classic',
        width: Number.isFinite(raw.width) ? raw.width : 0,
        height: Number.isFinite(raw.height) ? raw.height : 0,
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now(),
      }
    }

    function normalizeRender(raw) {
      if (!raw || typeof raw !== 'object' || typeof raw.imageId !== 'string') return null
      return {
        id: typeof raw.id === 'string' ? raw.id : uid('render'),
        imageId: raw.imageId,
        prompt: typeof raw.prompt === 'string' ? raw.prompt : '',
        characterId: typeof raw.characterId === 'string' ? raw.characterId : null,
        characterName: typeof raw.characterName === 'string' ? raw.characterName : '',
        sourceType: ['character', 'upload', 'none'].includes(raw.sourceType) ? raw.sourceType : 'none',
        referenceImageId: typeof raw.referenceImageId === 'string' ? raw.referenceImageId : null,
        assetIds: Array.isArray(raw.assetIds) ? raw.assetIds.filter((id) => typeof id === 'string') : [],
        assetLabels: Array.isArray(raw.assetLabels) ? raw.assetLabels.filter((label) => typeof label === 'string') : [],
        notes: typeof raw.notes === 'string' ? raw.notes : '',
        width: Number.isFinite(raw.width) ? raw.width : 0,
        height: Number.isFinite(raw.height) ? raw.height : 0,
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now(),
      }
    }

    function normalizeStore(value) {
      const characters = Array.isArray(value?.characters)
        ? value.characters.map((raw) => {
            const profile = { ...prompts.blankProfile() }
            if (raw?.profile && typeof raw.profile === 'object') {
              for (const key of Object.keys(profile)) {
                if (typeof raw.profile[key] === 'string') profile[key] = raw.profile[key]
              }
            }
            const referenceImageIds = readReferenceIds(raw)
            const referenceImageId = referenceImageIds[0] || null
            return {
              schemaVersion: 3,
              id: typeof raw?.id === 'string' ? raw.id : uid('char'),
              profile,
              notes: typeof raw?.notes === 'string' ? raw.notes : '',
              referenceImageId,
              referenceImageIds,
              referenceSource: ['upload', 'generated', 'path'].includes(raw?.referenceSource)
                ? raw.referenceSource
                : (referenceImageId ? 'upload' : null),
              referencePrompt: typeof raw?.referencePrompt === 'string' ? raw.referencePrompt : '',
              card: normalizeCard(raw?.card),
              createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : now(),
              updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : now(),
            }
          }).filter(Boolean)
        : []
      const renders = Array.isArray(value?.renders)
        ? value.renders.map(normalizeRender).filter(Boolean)
        : []
      return { schemaVersion: 3, characters, renders }
    }

    async function fetchClipboardPng(src) {
      const response = await fetch(src, { credentials: 'same-origin' })
      if (!response.ok) throw new Error('无法读取图片')
      const blob = await response.blob()
      if (blob.type === 'image/png') return blob

      const bitmap = await createImageBitmap(blob)
      const canvas = document.createElement('canvas')
      try {
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        canvas.getContext('2d').drawImage(bitmap, 0, 0)
      } finally {
        bitmap.close()
      }
      return new Promise((resolve, reject) => {
        canvas.toBlob((png) => png ? resolve(png) : reject(new Error('无法转换为 PNG')), 'image/png')
      })
    }

    function blobToDataUrl(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(reader.error || new Error('读取图片失败'))
        reader.readAsDataURL(blob)
      })
    }

    async function copyImageFallback(src) {
      const png = await fetchClipboardPng(src)
      const dataUrl = await blobToDataUrl(png)
      const holder = document.createElement('div')
      holder.contentEditable = 'true'
      holder.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;'
      const image = document.createElement('img')
      image.src = dataUrl
      holder.appendChild(image)
      document.body.appendChild(holder)
      const range = document.createRange()
      range.selectNodeContents(holder)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      let copied = false
      try {
        copied = document.execCommand('copy')
      } finally {
        selection.removeAllRanges()
        holder.remove()
      }
      if (!copied) throw new Error('复制失败')
    }

    async function copyImage(src, notify) {
      if (navigator.clipboard?.write && typeof ClipboardItem === 'function') {
        try {
          // Hand off the fetch promise while the click still grants clipboard access.
          const png = fetchClipboardPng(src)
          await Promise.all([
            png,
            Promise.resolve().then(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])),
          ])
          notify('已复制图片')
          return
        } catch (error) {
          // Fall through to the richer clipboard fallback.
        }
      }
      try {
        await copyImageFallback(src)
        notify('已复制图片')
      } catch (error) {
        notify('复制图片失败，请改用下载')
      }
    }

    async function downloadImage(src, filename) {
      try {
        const response = await fetch(src, { credentials: 'same-origin' })
        if (!response.ok) throw new Error('图片读取失败')
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = filename
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        setTimeout(() => URL.revokeObjectURL(url), 5000)
      } catch (error) {
        const anchor = document.createElement('a')
        anchor.href = src
        anchor.download = filename
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
      }
    }

    async function makeThumbnail(src, maxSide = 460) {
      const response = await fetch(src, { credentials: 'same-origin' })
      if (!response.ok) throw new Error('无法读取图片')
      const blob = await response.blob()
      const bitmap = await createImageBitmap(blob)
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      try {
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      } finally {
        bitmap.close()
      }
      return new Promise((resolve, reject) => {
        canvas.toBlob((thumb) => thumb ? resolve(thumb) : reject(new Error('缩略图生成失败')), 'image/webp', 0.86)
      })
    }

    function ImageTrigger({ src, alt, onPreview }) {
      return h('button', {
        type: 'button',
        className: 'scl-image-trigger',
        title: '查看大图',
        'aria-label': '查看大图：' + alt,
        onClick: () => onPreview({ src, alt }),
      }, h('img', { src, alt }))
    }

    function ImageDialog({ image, onClose }) {
      const dialog = useRef(null)
      const [status, setStatus] = useState('')
      const [zoomed, setZoomed] = useState(false)
      useEffect(() => {
        if (!dialog.current.open) dialog.current.showModal()
      }, [])
      return h('dialog', {
        className: 'scl-image-dialog',
        ref: dialog,
        'aria-label': image.alt + '大图',
        onClose,
        onClick: (e) => { if (e.target === e.currentTarget) e.currentTarget.close() },
      },
        h('div', { className: 'scl-image-dialog-bar' },
          h('span', { role: 'status' }, status || image.alt),
          h(Btn, { icon: 'copy', onClick: () => copyImage(image.src, setStatus) }, '复制图片'),
          h(IconBtn, { icon: 'close', label: '关闭', onClick: () => dialog.current.close() }),
        ),
        h('div', { className: 'scl-zoom-area' },
          h('button', {
            type: 'button', className: 'scl-zoom', 'aria-pressed': zoomed,
            title: zoomed ? '适应窗口' : '查看原图', onClick: () => setZoomed(!zoomed),
          }, h('img', { src: image.src, alt: image.alt })),
        ),
      )
    }

    const paths = {
      card: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM6.5 18c1.5-4.3 9.5-4.3 11 0',
      assets: 'm12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
      render: 'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M3 17l5-5 5 5 3-3 4 4M19 2c.4 2.5 1.5 3.6 4 4-2.5.4-3.6 1.5-4 4-.4-2.5-1.5-3.6-4-4 2.5-.4 3.6-1.5 4-4Z',
      plus: 'M5 12h14M12 5v14',
      search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
      close: 'M6 6l12 12M18 6 6 18',
      trash: 'M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7',
      expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
      check: 'm5 12 4.5 4.5L19 7',
      grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
      list: 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
      back: 'M20 12H4m7-7-7 7 7 7',
      next: 'M4 12h16m-7-7 7 7-7 7',
      upload: 'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
      spark: 'M10 4c1 6 2.5 7.5 8 9-5.5 1.5-7 3-8 9-1-6-2.5-7.5-8-9 5.5-1.5 7-3 8-9ZM19 2v6m-3-3h6',
      copy: 'M10 9h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM4 15a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1',
      download: 'M12 3v13m-5-5 5 5 5-5M4 20h16',
      refresh: 'M20 11a8 8 0 0 0-14.6-4M4 4v4h4M4 13a8 8 0 0 0 14.6 4M20 20v-4h-4',
    }

    function Icon({ name, size = 16 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: paths[name] }))
    }

    function StudioHeader({ tab, onChange, version, saveState, assetCount, onRefresh = () => {}, refreshing = false }) {
      const saved = saveState === 'error' ? '保存失败' : saveState === 'saving' ? '保存中…' : '已保存'
      return h('header', { className: 'scl-topbar' },
        h('div', { className: 'scl-brand', title: 'SleepyZone Character Studio v' + version },
          h('svg', { width: 36, height: 36, viewBox: '0 0 36 36', 'aria-hidden': true },
            h('rect', { width: 36, height: 36, rx: 11, fill: '#6255de' }),
            h('path', { fill: 'white', d: 'M17 6a12 12 0 1 0 13 15A10 10 0 0 1 17 6Z' }),
            h('path', { fill: 'white', d: 'M24 6Q24.6 11.4 30 12Q24.6 12.6 24 18Q23.4 12.6 18 12Q23.4 11.4 24 6' }),
          ),
          h('div', null, h('strong', null, 'SleepyZone'), h('small', null, 'Character Studio')),
        ),
        h('nav', { className: 'scl-tabs', 'aria-label': '角色工坊' },
          ...[['card', '角色卡'], ['assets', '素材库'], ['render', '角色图']].map(([key, label]) =>
            h('button', {
              key, type: 'button', className: 'scl-tab',
              'aria-current': tab === key ? 'page' : undefined,
              onClick: () => onChange(key),
            }, h(Icon, { name: key, size: 18 }), label),
          ),
        ),
        h('div', { className: 'scl-state' },
          h(IconBtn, {
            label: refreshing ? '正在刷新…' : '刷新本地库',
            icon: 'refresh',
            onClick: onRefresh,
            disabled: refreshing,
          }),
          h('span', { className: 'scl-version' }, 'v' + version),
          h('span', { role: 'status', className: 'scl-save ' + (tab === 'assets' ? 'assets' : saveState) },
            tab === 'assets' ? assetCount + ' 项素材' : saved,
          ),
        ),
      )
    }

    function SearchBox({ value, onChange, placeholder, onEnter }) {
      const input = useRef(null)
      const clear = () => {
        onChange('')
        input.current?.focus()
      }
      return h('div', { className: 'scl-search', role: 'search' },
        h(Icon, { name: 'search' }),
        h('input', {
          ref: input, value, placeholder, 'aria-label': placeholder, spellCheck: false,
          onChange: (e) => onChange(e.target.value),
          onKeyDown: (e) => {
            if (e.key === 'Escape' && value && !e.nativeEvent.isComposing) {
              e.stopPropagation()
              clear()
            }
            if (e.key === 'Enter' && onEnter && !e.nativeEvent.isComposing) {
              e.preventDefault()
              onEnter()
            }
          },
        }),
        value && h(IconBtn, { label: '清除搜索', icon: 'close', onClick: clear }),
      )
    }

    function FilterBar({ options, value, onChange, label }) {
      return h('div', { className: 'scl-chip-row', role: 'group', 'aria-label': label },
        ...options.map(([key, text, count]) => h('button', {
          key, type: 'button', className: 'scl-chip', 'aria-pressed': value === key,
          onClick: () => onChange(key),
        }, text, h('span', null, count))),
      )
    }

    function EmptyArt({ icon = 'card' }) {
      return h('div', { className: 'scl-art', 'aria-hidden': true },
        h('div', null, h(Icon, { name: icon, size: 36 })),
        h(Icon, { name: 'spark', size: 23 }),
      )
    }

    function IconBtn({ label, onClick, icon, disabled, pressed }) {
      return h('button', {
        type: 'button', className: 'scl-icon-btn' + (icon === 'trash' ? ' danger' : ''), onClick, disabled,
        title: label, 'aria-label': label, 'aria-pressed': pressed,
      }, h(Icon, { name: icon }))
    }

    function Btn({ children, onClick, disabled, primary, icon }) {
      return h('button', {
        type: 'button', className: primary ? 'scl-btn scl-primary' : 'scl-btn',
        onClick, disabled,
      }, icon && h(Icon, { name: icon }), children)
    }

    function Field({ field, value, onChange, disabled }) {
      return h('label', { className: 'scl-field' },
        h('span', null, field.label),
        h('input', {
          type: 'text',
          value,
          placeholder: field.placeholder,
          spellCheck: false,
          disabled,
          onChange: (e) => onChange(e.target.value),
        }),
      )
    }

    async function readApiError(response, fallback) {
      let message = fallback || ('请求失败（HTTP ' + response.status + '）')
      try {
        const data = await response.json()
        if (data?.error?.message) message = data.error.message
        if (data?.error?.detail) message += '：' + String(data.error.detail).slice(-400)
      } catch (e) {}
      return message
    }

    async function copyText(value, notify, message = '已复制') {
      if (!value) return
      try {
        await navigator.clipboard.writeText(value)
        notify(message)
      } catch (e) {
        notify('复制失败，请手动选择')
      }
    }

    function parseList(value) {
      return String(value || '').split(/[,，、\n]/).map((item) => item.trim()).filter(Boolean)
    }

    function useImagePaste(enabled, onImage) {
      useEffect(() => {
        if (!enabled) return
        const handler = (event) => {
          if (event.defaultPrevented) return
          const target = event.target
          if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]')) {
            return
          }
          const items = event.clipboardData?.items
          if (!items) return
          for (const item of items) {
            if (item.kind !== 'file' || !item.type.startsWith('image/')) continue
            const file = item.getAsFile()
            if (!file) continue
            event.preventDefault()
            onImage(file)
            return
          }
        }
        window.addEventListener('paste', handler)
        return () => window.removeEventListener('paste', handler)
      }, [enabled, onImage])
    }

    function assetTypeLabel(type) {
      const item = prompts.ASSET_TYPES.find((entry) => entry.key === type)
      return item ? translateText(item.label) : type
    }

    function AssetDialog({ item, onClose, onDelete }) {
      const [feedback, setFeedback] = useState('')
      const dialog = useRef(null)
      useEffect(() => {
        if (!dialog.current.open) dialog.current.showModal()
      }, [])
      const src = API + '/assets/' + item.type + '/image/' + item.id
      const fields = prompts.ASSET_FIELD_DEFS[item.type] || []
      return h('dialog', {
        className: 'scl-asset-dialog',
        ref: dialog,
        'aria-label': (item.name || '素材') + '详情',
        onClose,
        onClick: (e) => { if (e.target === e.currentTarget) e.currentTarget.close() },
      },
        h('div', { className: 'scl-detail' },
          h('div', { className: 'scl-detail-media' },
            h('img', { src, alt: item.name || '素材' }),
          ),
          h('div', { className: 'scl-detail-info' },
            h('div', { className: 'scl-detail-head' },
              h('div', null,
                h('div', { className: 'scl-kicker' }, assetTypeLabel(item.type)),
                h('h2', null, item.name || '未命名'),
                item.nameEn ? h('p', { className: 'scl-detail-en' }, item.nameEn) : null,
              ),
              h('div', { className: 'scl-actions' },
                h(Btn, { icon: 'copy', onClick: () => copyImage(src, setFeedback) }, '复制图片'),
                h(Btn, { onClick: () => copyText(item.prompt || '', setFeedback, '已复制 prompt') }, '复制 prompt'),
                h(IconBtn, { icon: 'trash', label: '删除素材', onClick: () => onDelete(item) }),
                h(IconBtn, { icon: 'close', label: '关闭', onClick: () => dialog.current.close() }),
              ),
            ),
            feedback && h('p', { className: 'scl-hint', role: 'status' }, feedback),
            item.desc ? h('p', { className: 'scl-detail-desc' }, item.desc) : null,
            item.tags && item.tags.length
              ? h('div', { className: 'scl-asset-tags' }, ...item.tags.map((tag) => h('span', { key: tag, className: 'scl-tag' }, tag)))
              : null,
            h('div', { className: 'scl-detail-fields' },
              ...fields.map((def) => {
                const value = item.fields?.[def.key]
                const display = Array.isArray(value) ? value.filter(Boolean).join('、') : (value || '')
                if (!display) return null
                return h('div', { className: 'scl-detail-row', key: def.key },
                  h('span', null, def.label),
                  h('strong', null, display),
                )
              }),
            ),
            item.prompt
              ? h('div', { className: 'scl-detail-prompt' },
                  h('div', { className: 'scl-detail-label' }, 'PROMPT'),
                  h('pre', null, item.prompt),
                )
              : null,
            item.source?.url ? h('p', { className: 'scl-hint' }, '来源：' + item.source.url) : null,
            h('p', { className: 'scl-hint' }, '创建于 ' + formatTime(item.createdAt)),
          ),
        ),
      )
    }


    const POSE_DB_CATEGORY_LABELS = {
      standing: '站姿', sitting: '坐姿', upper_body: '上半身', couple: '双人',
      action: '动作', walk_turn: '行走 / 回眸', hands_props: '手部 / 道具',
      ad_video: '广告 / 视频', gravure: '写真',
    }
    const POSE_DB_ANGLE_LABELS = { front: '正面', diag: '斜侧', side: '侧面', high: '俯视', low: '仰视' }
    const POSE_DB_MAP_LABELS = { mannequin: '人台线稿', depth: '深度图', openpose: 'OpenPose', canny: 'Canny 线稿' }

    function normalizePoseDbToken(value) {
      let text = String(value || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim()
      const bearer = /Bearer\s+([A-Za-z0-9._~-]+)/i.exec(text)
      if (bearer) {
        text = bearer[1]
      } else {
        text = text.replace(/^Authorization\s*:\s*/i, '').trim()
        text = text.replace(/^["'“”‘’]|["'“”‘’]$/g, '')
        const candidates = text.match(/[A-Za-z0-9._~-]{20,}/g)
        if (candidates?.length) text = candidates.sort((a, b) => b.length - a.length)[0]
      }
      return text.replace(/\s+/g, '').slice(0, 1000)
    }

    function readPoseDbToken() {
      try { return window.localStorage.getItem(POSE_DB_TOKEN_KEY) || '' } catch { return '' }
    }

    function storePoseDbToken(value) {
      try {
        if (value) window.localStorage.setItem(POSE_DB_TOKEN_KEY, value)
        else window.localStorage.removeItem(POSE_DB_TOKEN_KEY)
      } catch {}
    }

    function defaultPoseDbState() {
      return {
        token: readPoseDbToken(), tokenDraft: '', query: '', category: '', categories: [], categoriesLoaded: false,
        loadingCategories: false, results: null, total: 0, searching: false,
        selected: null, detailLoading: false, angle: 'front', map: 'mannequin',
        importing: false, error: '', shareInput: '',
      }
    }

    function poseDbShareCode(pose) {
      return 'ai-pose-database:' + encodeURIComponent(pose.id) +
        '?angle=' + encodeURIComponent(pose.angle || 'front') +
        '&map=' + encodeURIComponent(pose.map || 'mannequin')
    }

    function parsePoseDbShareCode(value) {
      const raw = String(value || '').trim()
      const match = /^(?:ai-pose-database:)?([A-Za-z0-9_-]{1,120})(?:\?(.*))?$/.exec(raw)
      if (!match) return null
      const params = new URLSearchParams(match[2] || '')
      const angle = params.get('angle') || 'front'
      const map = params.get('map') || 'mannequin'
      if (!POSE_DB_ANGLE_LABELS[angle] || !POSE_DB_MAP_LABELS[map]) return null
      return { id: match[1], angle, map }
    }

    async function poseDbApi(path, body) {
      const response = await fetch(API + '/assets/pose-db/' + path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) {
        const error = new Error(await readApiError(response, '姿势库请求失败'))
        error.status = response.status
        throw error
      }
      return response.json()
    }

    function PoseDbPanel({ notify, onImport, settings }) {
      const [poseDb, setPoseDb] = useStudioState('assets', 'poseDb', defaultPoseDbState)
      const update = (patch) => setPoseDb((prev) => ({ ...prev, ...patch }))

      const loadCategories = async (tokenValue) => {
        update({ loadingCategories: true, error: '' })
        try {
          const data = await poseDbApi('categories', { token: tokenValue })
          update({
            loadingCategories: false,
            categoriesLoaded: true,
            categories: Array.isArray(data.categories) ? data.categories : [],
          })
        } catch (error) {
          if (error?.status === 401) {
            storePoseDbToken('')
            update({ loadingCategories: false, token: '', tokenDraft: '', categoriesLoaded: false, error: '' })
            return
          }
          update({ loadingCategories: false, error: '连接姿势库失败：' + (error.message || '未知错误') })
        }
      }

      useEffect(() => {
        if (poseDb.token && !poseDb.categoriesLoaded && !poseDb.loadingCategories) loadCategories(poseDb.token)
      }, [poseDb.token])

      const connect = async () => {
        const raw = (poseDb.tokenDraft || '').trim() ? poseDb.tokenDraft : poseDb.token
        const token = normalizePoseDbToken(raw)
        if (!token) {
          update({ error: '请先粘贴姿势库 MCP token' })
          return
        }
        update({ loadingCategories: true, error: '' })
        try {
          const data = await poseDbApi('categories', { token })
          storePoseDbToken(token)
          update({
            token, tokenDraft: '', loadingCategories: false, categoriesLoaded: true,
            categories: Array.isArray(data.categories) ? data.categories : [],
            results: null, selected: null, error: '',
          })
        } catch (error) {
          update({ loadingCategories: false, error: '连接姿势库失败：' + (error.message || '未知错误') })
        }
      }

      const search = async () => {
        if (poseDb.searching) return
        if (!poseDb.token.trim()) {
          update({ error: '请先粘贴姿势库 MCP token' })
          return
        }
        update({ searching: true, error: '', selected: null, results: null })
        try {
          const data = await poseDbApi('search', {
            token: poseDb.token,
            query: poseDb.query.trim(),
            category: poseDb.category || undefined,
            limit: 20,
          })
          update({ searching: false, results: data.poses || [], total: data.total || 0 })
        } catch (error) {
          update({ searching: false, error: '搜索失败：' + (error.message || '未知错误') })
        }
      }

      const openPose = async (id, angle, map) => {
        const token = normalizePoseDbToken(poseDb.token)
        if (!token) {
          update({ error: '请先粘贴姿势库 MCP token' })
          return
        }
        update({ token, detailLoading: true, selected: null, angle, map, error: '' })
        try {
          const data = await poseDbApi('get', { token, id, angle, map })
          update({ detailLoading: false, selected: data, angle: data.angle || angle, map: data.map || map })
        } catch (error) {
          update({ detailLoading: false, error: '读取姿势失败：' + (error.message || '未知错误') })
        }
      }

      const openResult = (pose) => {
        const angle = Array.isArray(pose.angles) && pose.angles.includes('front') ? 'front' : (pose.angles?.[0] || 'front')
        const map = Array.isArray(pose.maps) && pose.maps.includes('mannequin') ? 'mannequin' : (pose.maps?.[0] || 'mannequin')
        openPose(pose.id, angle, map)
      }

      const openShare = () => {
        const parsed = parsePoseDbShareCode(poseDb.shareInput)
        if (!parsed) {
          update({ error: '分享码格式不正确' })
          return
        }
        openPose(parsed.id, parsed.angle, parsed.map)
      }

      const changeAngle = (value) => {
        if (!poseDb.selected) return
        const id = poseDb.selected.id
        update({ angle: value })
        openPose(id, value, poseDb.map)
      }

      const changeMap = (value) => {
        if (!poseDb.selected) return
        const id = poseDb.selected.id
        update({ map: value })
        openPose(id, poseDb.angle, value)
      }

      const importSelected = async () => {
        if (!poseDb.selected || poseDb.importing) return
        update({ importing: true, error: '' })
        try {
          const result = await poseDbApi('import', {
            token: normalizePoseDbToken(poseDb.token),
            id: poseDb.selected.id,
            angle: poseDb.angle,
            map: poseDb.map,
          })
          update({ importing: false, selected: null })
          onImport(result)
        } catch (error) {
          update({ importing: false, error: '导入失败：' + (error.message || '未知错误') })
        }
      }

      const copyShare = () => {
        if (!poseDb.selected) return
        copyText(poseDbShareCode(poseDb.selected), notify, '已复制姿势分享码')
      }

      const categoryLabel = (category) => POSE_DB_CATEGORY_LABELS[category.id] || category.label || category.id
      const angleOptions = poseDb.selected?.angles?.length ? poseDb.selected.angles : [poseDb.angle]
      const mapOptions = poseDb.selected?.maps?.length ? poseDb.selected.maps : [poseDb.map]

      const categoryOptions = [
        ['', '全部分类', (poseDb.categories || []).reduce((sum, category) => sum + (Number(category.poses) || 0), 0)],
        ...(poseDb.categories || []).map((category) => [category.id, categoryLabel(category), Number(category.poses) || 0]),
      ]

      return h('div', { className: 'scl-col' },
        h('section', { className: 'scl-panel' },
          h('div', { className: 'scl-panel-head' },
            h('div', null,
              h('h2', null, '外部姿势库'),
              h('p', null, '从 AI Pose Database 搜索并导入姿势参考。不需要填写 poseId、angle 或 map。'),
            ),
            h(Btn, {
              onClick: () => window.open(POSE_DB_MCP_PAGE, '_blank', 'noopener,noreferrer'),
            }, '打开姿势库 MCP 页面'),
          ),
          h('div', { className: 'scl-field' },
            h('span', null, 'MCP token'),
            h('div', { className: 'scl-url-row', style: { marginTop: 0 } },
              h('input', {
                className: 'scl-url-input', 'aria-label': 'MCP token',
                type: 'password', value: poseDb.tokenDraft || '',
                placeholder: poseDb.categoriesLoaded && !poseDb.tokenDraft ? '已保存 token；粘贴新 token 可替换' : '粘贴 MCP token 的值（不要带 Bearer）',
                autoComplete: 'off', spellCheck: false,
                onFocus: (e) => e.currentTarget.select(),
                onChange: (e) => update({ tokenDraft: e.target.value }),
                onKeyDown: (e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) connect() },
              }),
              h(Btn, { onClick: connect, disabled: poseDb.loadingCategories }, poseDb.loadingCategories ? '连接中…' : '连接'),
            ),
          ),
          h('p', { className: 'scl-hint' }, poseDb.categoriesLoaded
            ? '已连接姿势库。搜索姿势，点一个结果查看预览，再导入为姿势参考。'
            : '在 AI Pose Database 登录后，从 MCP 页面复制 token 的值（不要带 Bearer 前缀，也不是登录密码），粘贴到这里；只需要连接一次。'),
        ),
        poseDb.error ? h('p', { className: 'scl-error' }, poseDb.error) : null,
        h('section', { className: 'scl-panel' },
          h('div', { className: 'scl-list-toolbar' },
            h(FilterBar, {
              label: '姿势分类', value: poseDb.category,
              onChange: (category) => update({ category }),
              options: categoryOptions,
            }),
            h('div', { className: 'scl-actions' },
              h(SearchBox, {
                value: poseDb.query, onChange: (query) => update({ query }),
                placeholder: '姿势名称、标签或 prompt', onEnter: search,
              }),
              h(Btn, { icon: 'search', onClick: search, disabled: poseDb.searching }, poseDb.searching ? '搜索中…' : '搜索姿势'),
            ),
          ),
          h('div', { className: 'scl-field' },
            h('span', null, '分享码（可选）'),
            h('div', { className: 'scl-url-row', style: { marginTop: 0 } },
              h('input', {
                className: 'scl-url-input', 'aria-label': '姿势分享码',
                value: poseDb.shareInput, placeholder: 'ai-pose-database:full_single_P015?angle=front&map=mannequin', spellCheck: false,
                onChange: (e) => update({ shareInput: e.target.value }),
                onKeyDown: (e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) openShare() },
              }),
              h(Btn, { onClick: openShare, disabled: !poseDb.shareInput.trim() }, '打开分享码'),
            ),
          ),
          poseDb.results === null && !poseDb.detailLoading
            ? h('p', { className: 'scl-hint' }, '输入关键词搜索，或粘贴别人分享的姿势分享码。')
            : null,
          poseDb.results !== null
            ? h('div', null,
                h('p', { className: 'scl-hint' }, '找到 ' + poseDb.total + ' 个姿势，显示 ' + poseDb.results.length + ' 个。'),
                poseDb.results.length
                  ? h('div', { className: 'scl-pose-db-grid' },
                      ...poseDb.results.map((pose) => h('button', {
                        key: pose.id, type: 'button', className: 'scl-pose-db-card', onClick: () => openResult(pose),
                      },
                        h('strong', null, pose.name || pose.id),
                        h('small', null, pose.id),
                        h('span', { className: 'scl-tag' }, POSE_DB_CATEGORY_LABELS[pose.category] || pose.category),
                      )),
                    )
                  : h('p', { className: 'scl-hint' }, '没有找到匹配的姿势。'),
              )
            : null,
          poseDb.detailLoading
            ? h('div', { className: 'scl-preview-empty' }, h('span', { className: 'scl-loader' }), h('b', null, '正在读取姿势…'))
            : poseDb.selected
              ? h('div', { className: 'scl-pose-db-preview' },
                  h('img', { src: poseDb.selected.image_url, alt: poseDb.selected.name || '姿势预览' }),
                  h('div', { className: 'scl-pose-db-meta' },
                    h('div', null,
                      h('strong', null, poseDb.selected.name || '姿势'),
                      h('p', { className: 'scl-hint' }, poseDb.selected.id + ' · ' + (POSE_DB_CATEGORY_LABELS[poseDb.selected.category] || poseDb.selected.category || '')),
                    ),
                    h('div', { className: 'scl-fields' },
                      h('div', { className: 'scl-field' },
                        h('span', null, '角度'),
                        h('div', { className: 'scl-chip-row', role: 'group', 'aria-label': '角度' },
                          ...angleOptions.map((angle) => h('button', {
                            key: angle, type: 'button', className: 'scl-chip',
                            'aria-pressed': poseDb.angle === angle,
                            onClick: () => changeAngle(angle),
                          }, POSE_DB_ANGLE_LABELS[angle] || angle)),
                        ),
                      ),
                      h('div', { className: 'scl-field' },
                        h('span', null, '图片类型'),
                        h('div', { className: 'scl-chip-row', role: 'group', 'aria-label': '图片类型' },
                          ...mapOptions.map((map) => h('button', {
                            key: map, type: 'button', className: 'scl-chip',
                            'aria-pressed': poseDb.map === map,
                            onClick: () => changeMap(map),
                          }, POSE_DB_MAP_LABELS[map] || map)),
                        ),
                      ),
                    ),
                    poseDb.selected.prompt_en ? h('p', { className: 'scl-hint' }, poseDb.selected.prompt_en) : null,
                    h('div', { className: 'scl-actions' },
                      h(Btn, { primary: true, icon: 'download', onClick: importSelected, disabled: poseDb.importing }, poseDb.importing ? '导入中…' : '导入为姿势参考'),
                      h(Btn, { icon: 'copy', onClick: copyShare }, '复制分享码'),
                    ),
                    h('p', { className: 'scl-hint' }, '导入后会回到素材入库，点击「解析参考图」继续。'),
                  ),
                )
              : null,
        ),
      )
    }


    function AssetsPage({ notify, onCount, active, settings = DEFAULT_SETTINGS }) {
      const [data, setData] = useStudioState('assets', 'data', null)
      const [loaded, setLoaded] = useStudioState('assets', 'loaded', false)
      const [loadError, setLoadError] = useStudioState('assets', 'loadError', '')
      const [subTab, setSubTab] = useStudioState('assets', 'subTab', 'ingest')
      const [refIds, setRefIds] = useStudioState('assets', 'refIds', [])
      const [refUrl, setRefUrl] = useStudioState('assets', 'refUrl', '')
      const [urlInput, setUrlInput] = useStudioState('assets', 'urlInput', '')
      const [fetching, setFetching] = useStudioState('assets', 'fetching', false)
      const [uploading, setUploading] = useStudioState('assets', 'uploading', false)
      const [analyzing, setAnalyzing] = useStudioState('assets', 'analyzing', false)
      const [analysis, setAnalysis] = useStudioState('assets', 'analysis', null)
      const [drafts, setDrafts] = useStudioState('assets', 'drafts', null)
      const [selected, setSelected] = useStudioState('assets', 'selected', { hair: true, outfit: true, shoe: true, pose: true })
      const [status, setStatus] = useStudioState('assets', 'status', {})
      const [errors, setErrors] = useStudioState('assets', 'errors', {})
      const [generatingAll, setGeneratingAll] = useStudioState('assets', 'generatingAll', false)
      const [filter, setFilter] = useStudioState('assets', 'filter', 'all')
      const [query, setQuery] = useStudioState('assets', 'query', '')
      const [detail, setDetail] = useStudioState('assets', 'detail', null)
      const [previewImage, setPreviewImage] = useStudioState('assets', 'previewImage', null)
      const [libraryDir, setLibraryDir] = useStudioState('assets', 'libraryDir', '')
      const [dragging, setDragging] = useStudioState('assets', 'dragging', false)
      const fileInput = useRef(null)

      const loadData = async () => {
        const before = readStudioState('assets', 'data')
        const response = await fetch(API + '/assets', {
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
        })
        if (!response.ok) throw new Error('无法读取素材库（HTTP ' + response.status + '）')
        const payload = await response.json()
        const after = readStudioState('assets', 'data')
        if (before === after) {
          setData(payload.types || {})
          setLibraryDir(payload.libraryDir || '')
        }
        setLoadError('')
        setLoaded(true)
      }

      useEffect(() => {
        let alive = true
        loadData().catch((error) => {
          if (!alive) return
          setLoadError(error.message || '无法读取素材库')
          setLoaded(true)
        })
        return () => { alive = false }
      }, [])

      useEffect(() => {
        if (active === false) {
          setDetail(null)
          setPreviewImage(null)
        }
      }, [active])

      const total = data
        ? prompts.ASSET_TYPES.reduce((sum, type) => sum + ((data[type.key]?.items || []).length), 0)
        : 0

      useEffect(() => {
        if (onCount) onCount(total)
      }, [total])

      const anyGenerating = prompts.ASSET_TYPES.some((type) => status[type.key] === 'generating')
      const busy = analyzing || generatingAll || fetching || uploading || anyGenerating
      const pendingCount = prompts.ASSET_TYPES.filter((type) => selected[type.key] && drafts?.[type.key] && status[type.key] !== 'saved').length
      const selectedTypes = prompts.ASSET_TYPES.filter((type) => selected[type.key])

      const resetAnalysis = () => {
        setAnalysis(null)
        setDrafts(null)
        setStatus({})
        setErrors({})
        setSelected({ hair: true, outfit: true, shoe: true, pose: true })
      }

      const addReferences = (ids, url) => {
        const current = refIds
        const next = [...current]
        for (const id of ids) {
          if (!id || next.includes(id)) continue
          if (next.length >= MAX_REFERENCE_IMAGES) {
            notify('最多 ' + MAX_REFERENCE_IMAGES + ' 张参考图')
            break
          }
          next.push(id)
        }
        if (next.length === current.length) return false
        setRefIds(next)
        if (url) setRefUrl(url)
        resetAnalysis()
        return true
      }

      const importExternalPose = (pose) => {
        if (!pose || !pose.id) return
        if (refIds.length >= MAX_REFERENCE_IMAGES) {
          notify('最多 ' + MAX_REFERENCE_IMAGES + ' 张参考图')
          return
        }
        if (addReferences([pose.id], pose.sourceUrl || 'https://ai-pose-database.pages.dev/')) {
          setSubTab('ingest')
          notify('已导入姿势参考，点击「解析参考图」继续')
        }
      }

      const removeReferenceAt = (id) => {
        if (busy) return
        const next = refIds.filter((item) => item !== id)
        setRefIds(next)
        if (!next.length) setRefUrl('')
        resetAnalysis()
        notify('已移除参考图')
      }

      const setPrimaryReference = (id) => {
        if (busy || refIds[0] === id) return
        setRefIds([id, ...refIds.filter((item) => item !== id)])
        resetAnalysis()
        notify('已设为姿势主参考')
      }

      const acceptFile = async (input) => {
        if (!input || busy) return
        const files = fileArray(input)
        if (!files.length) return
        const remaining = MAX_REFERENCE_IMAGES - refIds.length
        if (remaining <= 0) {
          notify('最多 ' + MAX_REFERENCE_IMAGES + ' 张参考图')
          return
        }
        const accepted = []
        for (const file of files.slice(0, remaining)) {
          const looksLikeImage = /^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name || '')
          if (!looksLikeImage) {
            notify('请选择 PNG、JPG 或 WebP 图片')
            continue
          }
          if (file.size > settings.maxUploadBytes) {
            notify('参考图不能超过 ' + formatBytes(settings.maxUploadBytes))
            continue
          }
          accepted.push(file)
        }
        if (!accepted.length) return
        setUploading(true)
        try {
          const ids = []
          for (const file of accepted) {
            const id = 'ref_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
            const response = await fetch(API + '/assets/reference/' + id, {
              method: 'PUT',
              credentials: 'same-origin',
              headers: { 'content-type': file.type || 'image/png' },
              body: file,
            })
            if (!response.ok) throw new Error(await readApiError(response, '参考图上传失败'))
            ids.push(id)
          }
          if (addReferences(ids, '')) {
            notify(ids.length > 1 ? '已添加 ' + ids.length + ' 张参考图' : '参考图已上传')
          }
        } catch (error) {
          notify('参考图上传失败：' + (error.message || '未知错误'), 5000)
        } finally {
          setUploading(false)
        }
      }

      useImagePaste(active === true && subTab === 'ingest' && !busy, acceptFile)

      const fetchUrl = async () => {
        const url = urlInput.trim()
        if (!url) {
          notify('先粘贴图片链接')
          return
        }
        if (!settings.allowRemoteImageFetch) {
          notify('当前配置禁用了网络图片抓取')
          return
        }
        if (busy) return
        setFetching(true)
        try {
          const response = await fetch(API + '/assets/fetch', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ url }),
          })
          if (!response.ok) throw new Error(await readApiError(response, '抓取参考图失败'))
          const payload = await response.json()
          if (addReferences([payload.id], payload.url || url)) notify('参考图已抓取，可以继续添加')
        } catch (error) {
          notify('抓取参考图失败：' + (error.message || '未知错误'), 5000)
        } finally {
          setFetching(false)
        }
      }

      const removeReference = () => {
        if (busy) return
        setRefIds([])
        setRefUrl('')
        resetAnalysis()
        notify('参考图已移除')
      }

      const analyze = async () => {
        if (!refIds.length) {
          notify('请先上传或抓取参考图')
          return
        }
        if (busy) return
        setAnalyzing(true)
        notify('Codex 正在解析参考图…', 9000)
        try {
          const response = await fetch(API + '/assets/analyze', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ referenceImageIds: refIds, lang: promptLanguage() }),
          })
          if (!response.ok) throw new Error(await readApiError(response, '解析失败'))
          const payload = await response.json()
          const nextDrafts = {}
          for (const type of prompts.ASSET_TYPES) {
            nextDrafts[type.key] = JSON.parse(JSON.stringify(payload.analysis[type.key]))
          }
          setAnalysis(payload.analysis)
          setDrafts(nextDrafts)
          // Keep the user's ingest-type selection; only the checked types show and generate.
          setStatus({})
          setErrors({})
          notify('解析完成，校对资料后生成素材图', 4200)
        } catch (error) {
          notify('解析失败：' + (error.message || '未知错误'), 6000)
        } finally {
          setAnalyzing(false)
        }
      }

      const setDraft = (type, patch) => {
        setDrafts((prev) => ({ ...prev, [type]: { ...prev[type], ...patch } }))
      }

      const setDraftField = (type, key, value, multi) => {
        setDrafts((prev) => ({
          ...prev,
          [type]: {
            ...prev[type],
            fields: { ...prev[type].fields, [key]: multi ? parseList(value) : value },
          },
        }))
      }

      const generateType = async (type) => {
        const draft = drafts?.[type]
        if (!draft || !refIds.length) return null
        setStatus((prev) => ({ ...prev, [type]: 'generating' }))
        setErrors((prev) => ({ ...prev, [type]: '' }))
        try {
          const response = await fetch(API + '/assets/generate', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              type,
              referenceImageIds: refIds,
              asset: draft,
              sourceUrl: refUrl,
              lang: promptLanguage(),
            }),
          })
          if (!response.ok) throw new Error(await readApiError(response, '素材生成失败'))
          const payload = await response.json()
          let entry = payload.entry
          try {
            const thumb = await makeThumbnail(API + '/assets/' + type + '/image/' + entry.id, settings.thumbnailMaxSide)
            const thumbResponse = await fetch(API + '/assets/' + type + '/thumb/' + entry.id, {
              method: 'PUT',
              credentials: 'same-origin',
              headers: { 'content-type': 'image/webp' },
              body: thumb,
            })
            if (thumbResponse.ok) {
              const thumbPayload = await thumbResponse.json()
              if (thumbPayload?.entry) entry = thumbPayload.entry
            }
          } catch (error) {
            // A missing thumbnail only affects the grid; keep the full image.
          }
          setData((prev) => {
            const current = prev?.[type] || { schemaVersion: 1, type, items: [] }
            return {
              ...(prev || {}),
              [type]: { ...current, items: [entry, ...(current.items || [])] },
            }
          })
          setStatus((prev) => ({ ...prev, [type]: 'saved' }))
          notify(assetTypeLabel(type) + '素材已入库', 3600)
          return entry
        } catch (error) {
          setStatus((prev) => ({ ...prev, [type]: 'error' }))
          setErrors((prev) => ({ ...prev, [type]: error.message || '生成失败' }))
          notify(assetTypeLabel(type) + '生成失败：' + (error.message || '未知错误'), 6000)
          return null
        }
      }

      const generateSelected = async () => {
        if (generatingAll) return
        const types = prompts.ASSET_TYPES.filter((type) => selected[type.key] && drafts?.[type.key] && status[type.key] !== 'saved')
        if (!types.length) {
          notify('没有待生成的素材')
          return
        }
        setGeneratingAll(true)
        for (const type of types) {
          await generateType(type.key)
        }
        setGeneratingAll(false)
      }

      const deleteItem = async (item) => {
        if (!confirmAction('删除「' + (item.name || '未命名') + '」？')) return
        try {
          const response = await fetch(API + '/assets/' + item.type + '/' + item.id, {
            method: 'DELETE',
            credentials: 'same-origin',
          })
          if (!response.ok) throw new Error(await readApiError(response, '删除失败'))
          setData((prev) => ({
            ...(prev || {}),
            [item.type]: {
              ...(prev?.[item.type] || { schemaVersion: 1, type: item.type, items: [] }),
              items: (prev?.[item.type]?.items || []).filter((entry) => entry.id !== item.id),
            },
          }))
          setStatus((prev) => prev[item.type] === 'saved' ? { ...prev, [item.type]: 'idle' } : prev)
          setDetail(null)
          notify('素材已删除')
        } catch (error) {
          notify('删除失败：' + (error.message || '未知错误'), 5000)
        }
      }

      const dropZone = h('button', {
        type: 'button',
        className: 'scl-drop' + (dragging ? ' dragging' : ''),
        disabled: busy,
        onClick: () => fileInput.current?.click(),
        onDragOver: (e) => { e.preventDefault(); if (!busy) setDragging(true) },
        onDragLeave: () => setDragging(false),
        onDrop: (e) => {
          e.preventDefault()
          setDragging(false)
          acceptFile(e.dataTransfer?.files)
        },
      },
        h(Icon, { name: 'upload', size: 26 }),
        h('strong', null, uploading ? '参考图上传中…' : refIds.length ? '添加参考图' : '上传参考图'),
        h('span', null, '拖入、粘贴图片，或点击选择（可多选）'),
        h('span', { className: 'scl-drop-meta' }, 'PNG / JPG / WebP · 每张 ' + formatBytes(settings.maxUploadBytes) + ' 内 · 最多 ' + MAX_REFERENCE_IMAGES + ' 张'),
      )

      const renderReferencePanel = () => h('section', { className: 'scl-panel' },
        h('div', { className: 'scl-panel-head' },
          h('div', null,
            h('h2', null, '参考图'),
            h('p', null, '主参考决定姿势，其他图片用于补充细节。'),
          ),
          h('span', { className: 'scl-badge required' }, '必填'),
        ),
        refIds.length
          ? h('div', { className: 'scl-ref-grid' },
              ...refIds.map((id, index) => h('div', { key: id, className: 'scl-ref-tile' },
                h(ImageTrigger, {
                  src: API + '/assets/reference/' + id,
                  alt: '素材参考图 ' + (index + 1),
                  onPreview: setPreviewImage,
                }),
                index === 0
                  ? h('span', { className: 'scl-ref-primary' }, '主参考')
                  : h('button', {
                      type: 'button',
                      className: 'scl-ref-primary',
                      disabled: busy,
                      onClick: () => setPrimaryReference(id),
                    }, '设为主参考'),
                h('button', {
                  type: 'button',
                  className: 'scl-ref-remove',
                  disabled: busy,
                  onClick: () => removeReferenceAt(id),
                }, '移除'),
              )),
            )
          : null,
        refIds.length
          ? h('div', { className: 'scl-ref-bar' },
              h('span', { className: 'scl-hint', style: { margin: 0 } }, refIds.length + ' 张参考图'),
              h(Btn, { onClick: removeReference, disabled: busy }, '移除全部'),
            )
          : null,
        dropZone,
        h('input', {
          ref: fileInput,
          type: 'file',
          className: 'scl-asset-file',
          accept: 'image/png,image/jpeg,image/webp',
          multiple: true,
          style: { display: 'none' },
          onChange: (e) => {
            acceptFile(e.target.files)
            e.target.value = ''
          },
        }),
        settings.allowRemoteImageFetch
          ? h('div', { className: 'scl-url-row' },
              h('input', {
                className: 'scl-url-input', 'aria-label': '参考图网址',
                value: urlInput,
                placeholder: '或粘贴图片 URL',
                spellCheck: false,
                disabled: busy,
                onChange: (e) => setUrlInput(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') fetchUrl() },
              }),
              h(Btn, { onClick: fetchUrl, disabled: busy || !urlInput.trim() }, fetching ? '抓取中…' : '抓取'),
            )
          : null,
        h('p', { className: 'scl-hint' }, '请使用你有权使用的参考图。'),
      )

      const renderTypesPanel = () => h('section', { className: 'scl-panel' },
        h('div', { className: 'scl-panel-head' },
          h('div', null,
            h('h2', null, '入库类型'),
            h('p', null, '勾选需要入库的素材。服装含鞋履，也可单独保存鞋履。'),
          ),
        ),
        h('div', { className: 'scl-check-list' },
          ...prompts.ASSET_TYPES.map((type) => h('label', {
            key: type.key,
            className: 'scl-check' + (selected[type.key] ? ' active' : ''),
          },
            h('input', {
              type: 'checkbox',
              checked: Boolean(selected[type.key]),
              disabled: busy,
              onChange: (e) => setSelected((prev) => ({ ...prev, [type.key]: e.target.checked })),
            }),
            h('div', null,
              h('strong', null, type.label),
              h('small', null, type.hint),
            ),
          )),
        ),
        h('button', {
          type: 'button',
          className: 'scl-generate',
          disabled: !refIds.length || busy,
          onClick: analyze,
        }, h(Icon, { name: 'spark' }), analyzing ? '解析中…' : '解析参考图'),
        h('p', { className: 'scl-hint' },
          !refIds.length ? '先上传或抓取一张参考图；可以一次放多张。' : analyzing ? 'Codex 正在解析，通常 20–40 秒。' : '解析约 20–40 秒；同一角色的多张图会一起解析。',
        ),
      )

      const renderAnalysisCard = (type) => {
        const draft = drafts?.[type]
        if (!draft) return null
        const state = status[type] || 'idle'
        const entry = state === 'saved' ? (data?.[type]?.items || [])[0] : null
        const defs = prompts.ASSET_FIELD_DEFS[type] || []
        return h('article', { className: 'scl-analyze-card', key: type },
          h('div', { className: 'scl-analyze-head' },
            h('div', null,
              h('strong', null, assetTypeLabel(type)),
            ),
            entry ? h(Btn, { onClick: () => setDetail({ ...entry, type }) }, '查看') : null,
          ),
          entry
            ? h('div', { className: 'scl-analyze-result' },
                h('img', { src: API + '/assets/' + type + '/image/' + entry.id, alt: entry.name || '素材' }),
                h('div', { className: 'scl-analyze-result-info' },
                  h('strong', null, entry.name || '未命名'),
                  h('p', null, entry.desc || ''),
                  h('div', { className: 'scl-asset-tags' },
                    ...(entry.tags || []).map((tag) => h('span', { key: tag, className: 'scl-tag' }, tag)),
                  ),
                ),
              )
            : h('div', { className: 'scl-analyze-form' },
                h('div', { className: 'scl-analyze-fields' },
                  h('label', { className: 'scl-field' },
                    h('span', null, '中文名'),
                    h('input', {
                      value: draft.name || '',
                      disabled: busy,
                      onChange: (e) => setDraft(type, { name: e.target.value }),
                    }),
                  ),
                  h('label', { className: 'scl-field' },
                    h('span', null, '英文名'),
                    h('input', {
                      value: draft.nameEn || '',
                      disabled: busy,
                      onChange: (e) => setDraft(type, { nameEn: e.target.value }),
                    }),
                  ),
                  h('label', { className: 'scl-field scl-field-wide' },
                    h('span', null, '描述'),
                    h('textarea', {
                      value: draft.desc || '',
                      spellCheck: false,
                      disabled: busy,
                      onChange: (e) => setDraft(type, { desc: e.target.value }),
                    }),
                  ),
                  h('label', { className: 'scl-field scl-field-wide' },
                    h('span', null, 'Prompt'),
                    h('textarea', {
                      value: draft.prompt || '',
                      spellCheck: false,
                      disabled: busy,
                      onChange: (e) => setDraft(type, { prompt: e.target.value }),
                    }),
                  ),
                  h('label', { className: 'scl-field scl-field-wide' },
                    h('span', null, '标签（逗号分隔）'),
                    h('input', {
                      value: (draft.tags || []).join('、'),
                      disabled: busy,
                      onChange: (e) => setDraft(type, { tags: parseList(e.target.value) }),
                    }),
                  ),
                  ...defs.map((def) => {
                    const value = draft.fields?.[def.key]
                    const display = def.multi
                      ? (Array.isArray(value) ? value.join('、') : '')
                      : (value || '')
                    return h('label', { key: def.key, className: 'scl-field' + (def.multi ? ' scl-field-wide' : '') },
                      h('span', null, def.label),
                      h('input', {
                        value: display,
                        disabled: busy,
                        onChange: (e) => setDraftField(type, def.key, e.target.value, Boolean(def.multi)),
                      }),
                    )
                  }),
                ),
                h('button', {
                  type: 'button',
                  className: 'scl-generate',
                  disabled: busy || !refIds.length || state === 'generating',
                  onClick: () => generateType(type),
                }, state === 'generating' ? '生成中…' : state === 'error' ? '重试' : '生成素材图'),
                errors[type] ? h('p', { className: 'scl-error' }, errors[type]) : null,
              ),
        )
      }

      const filteredItems = (() => {
        const items = []
        for (const type of prompts.ASSET_TYPES) {
          for (const item of data?.[type.key]?.items || []) items.push({ ...item, type: type.key })
        }
        items.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
        const queryText = query.trim().toLowerCase()
        return items.filter((item) => {
          if (filter !== 'all' && item.type !== filter) return false
          if (!queryText) return true
          const haystack = [item.name, item.nameEn, item.desc, item.prompt, (item.tags || []).join(' ')].join(' ').toLowerCase()
          return haystack.includes(queryText)
        })
      })()

      const renderLibrary = () => h('div', null,
        h('div', { className: 'scl-list-toolbar' },
          h(FilterBar, {
            label: '素材类型', value: filter, onChange: setFilter,
            options: [['all', '全部', total], ...prompts.ASSET_TYPES.map(({ key, label }) =>
              [key, label, data?.[key]?.items?.length || 0])],
          }),
          h('div', { className: 'scl-actions' },
            h(SearchBox, { value: query, onChange: setQuery, placeholder: '搜索名称、描述、标签或 prompt' }),
            h(IconBtn, { label: '复制路径 ' + libraryDir, icon: 'copy', onClick: () => copyText(libraryDir, notify, '已复制库路径') }),
          ),
        ),
        filteredItems.length
          ? h('div', { className: 'scl-asset-grid' },
              ...filteredItems.map((item) => h('button', {
                key: item.type + ':' + item.id,
                type: 'button',
                className: 'scl-asset-card',
                onClick: () => setDetail(item),
              },
                h('div', { className: 'scl-asset-cover' },
                  h('img', {
                    src: item.thumb
                      ? API + '/assets/' + item.type + '/thumb/' + item.id
                      : API + '/assets/' + item.type + '/image/' + item.id,
                    alt: item.name || '素材',
                    loading: 'lazy',
                  }),
                ),
                h('div', { className: 'scl-asset-body' },
                  h('div', { className: 'scl-asset-title' },
                    h('strong', null, item.name || '未命名'),
                    h('span', { className: 'scl-tag' }, assetTypeLabel(item.type)),
                  ),
                  h('div', { className: 'scl-asset-tags' },
                    ...(item.tags || []).slice(0, 4).map((tag) => h('span', { key: tag, className: 'scl-tag' }, tag)),
                  ),
                ),
              )),
            )
          : h('div', { className: 'scl-empty' },
              h('div', null,
                h('h2', null, total ? '没有匹配的素材' : '素材库还是空的'),
                h('p', null, total ? '换个关键词或类型试试。' : '在「素材入库」添加参考图，解析后生成第一张素材。'),
              ),
              total
                ? h(Btn, { onClick: () => { setQuery(''); setFilter('all') } }, '清除筛选')
                : h(Btn, { primary: true, icon: 'plus', onClick: () => setSubTab('ingest') }, '去入库'),
            ),
        libraryDir && h('p', { className: 'scl-hint' }, '库目录：' + libraryDir),
      )

      return h('div', { className: 'scl-assets' },
        h('div', { className: 'scl-page-head' },
          h('h1', null, '素材库'),
          h('div', { className: 'scl-mode-tabs' },
            ...[['ingest', '素材入库', 'plus'], ['library', '浏览素材', 'grid'], ['pose-db', '外部姿势库', 'spark']].map(([key, label, icon]) =>
              h('button', {
                key, type: 'button', className: 'scl-mode-tab', 'aria-pressed': subTab === key,
                onClick: () => setSubTab(key),
              }, h(Icon, { name: icon }), label),
            ),
          ),
        ),
        !loaded
          ? h('div', { className: 'scl-panel' }, h('p', { className: 'scl-hint' }, '正在读取素材库…'))
          : loadError
            ? h('div', { className: 'scl-empty' },
                h('div', null, h('h2', null, '素材库读取失败'), h('p', null, loadError)),
                h('div', { className: 'scl-actions' }, h(Btn, { onClick: () => { setLoadError(''); setLoaded(false); loadData().catch((error) => { setLoadError(error.message || '无法读取素材库'); setLoaded(true) }) } }, '重试')),
              )
            : subTab === 'ingest'
              ? h('div', { className: 'scl-workbench' },
                  h('div', { className: 'scl-col' },
                    renderReferencePanel(),
                    renderTypesPanel(),
                  ),
                  h('div', { className: 'scl-col' },
                    h('section', { className: 'scl-panel' },
                      h('div', { className: 'scl-panel-head' },
                        h('div', null,
                          h('h2', null, '解析结果'),
                          h('p', null, analysis?.summary || '解析后在这里校对描述和 prompt，再生成白底素材图。'),
                        ),
                        analysis && pendingCount > 0
                          ? h('button', {
                              type: 'button',
                              className: 'scl-generate scl-generate-inline',
                              disabled: busy,
                              onClick: generateSelected,
                            }, generatingAll ? '生成中…' : '生成选中 ' + pendingCount + ' 项')
                          : null,
                      ),
                      !analysis
                        ? h('div', { className: 'scl-preview-empty' },
                            analyzing ? h('span', { className: 'scl-loader' }) : h(EmptyArt, { icon: 'assets' }),
                            h('b', null, analyzing ? '正在解析参考图' : '等待解析'),
                            h('p', null, analyzing ? '通常需要 20–40 秒。' : refIds.length ? '点击「解析参考图」开始。' : '添加参考图后，选择需要的素材类型。'),
                          )
                        : selectedTypes.length
                          ? h('div', { className: 'scl-analyze-grid' },
                              ...selectedTypes.map((type) => renderAnalysisCard(type.key)),
                            )
                          : h('p', { className: 'scl-hint' }, '至少勾选一类素材。'),
                    ),
                  ),
                )
              : subTab === 'pose-db'
                ? h(PoseDbPanel, { notify, onImport: importExternalPose, settings })
                : renderLibrary(),
        previewImage && h(ImageDialog, { image: previewImage, onClose: () => setPreviewImage(null) }),
        detail && h(AssetDialog, {
          key: detail.type + ':' + detail.id,
          item: detail,
          onClose: () => setDetail(null),
          onDelete: deleteItem,
        }),
      )
    }

    class PanelBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error, info) {
        console.error('Character Studio panel error:', error, info)
      }
      render() {
        if (!this.state.error) return this.props.children
        return h('div', { className: 'scl-root' },
          h('style', null, CSS),
          h('div', { className: 'scl-shell' },
            h('div', { className: 'scl-empty' },
              h('div', null,
                h('h2', null, '角色工坊加载失败'),
                h('p', null, String(this.state.error?.message || this.state.error || '未知错误')),
              ),
              h('div', { className: 'scl-actions' },
                h('button', {
                  type: 'button',
                  className: 'scl-btn',
                  onClick: () => window.location.reload(),
                }, '刷新页面'),
              ),
            ),
          ),
        )
      }
    }

    class AssetBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error, info) {
        console.error('Character Studio asset page error:', error, info)
      }
      render() {
        if (!this.state.error) return this.props.children
        return h('div', { className: 'scl-empty' },
          h('div', null,
            h('h2', null, '素材库加载失败'),
            h('p', null, String(this.state.error?.message || this.state.error || '未知错误')),
          ),
          h('div', { className: 'scl-actions' },
            h('button', {
              type: 'button',
              className: 'scl-btn',
              onClick: () => window.location.reload(),
            }, '刷新页面'),
          ),
        )
      }
    }

    class RenderBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error, info) {
        console.error('Character Studio render page error:', error, info)
      }
      render() {
        if (!this.state.error) return this.props.children
        return h('div', { className: 'scl-empty' },
          h('div', null,
            h('h2', null, '角色图加载失败'),
            h('p', null, String(this.state.error?.message || this.state.error || '未知错误')),
          ),
          h('div', { className: 'scl-actions' },
            h('button', {
              type: 'button',
              className: 'scl-btn',
              onClick: () => window.location.reload(),
            }, '刷新页面'),
          ),
        )
      }
    }

    function LabRoot() {
      return h(PanelBoundary, null, h(LabPage))
    }

    function RenderPage({ characters, renders, onAddRender, onDeleteRender, notify, active, settings = DEFAULT_SETTINGS }) {
      const [assetData, setAssetData] = useStudioState('render', 'assetData', null)
      const [assetsLoading, setAssetsLoading] = useStudioState('render', 'assetsLoading', false)
      const [assetsError, setAssetsError] = useStudioState('render', 'assetsError', '')
      const [characterId, setCharacterId] = useStudioState('render', 'characterId', null)
      const [uploadId, setUploadId] = useStudioState('render', 'uploadId', null)
      const [sourceMode, setSourceMode] = useStudioState('render', 'sourceMode', 'character')
      const [selected, setSelected] = useStudioState('render', 'selected', { hair: null, outfit: null, shoe: null, pose: null })
      const [notes, setNotes] = useStudioState('render', 'notes', '')
      const [generating, setGenerating] = useStudioState('render', 'generating', false)
      const [uploading, setUploading] = useStudioState('render', 'uploading', false)
      const [dragging, setDragging] = useStudioState('render', 'dragging', false)
      const [assetTab, setAssetTab] = useStudioState('render', 'assetTab', 'hair')
      const [activeRenderId, setActiveRenderId] = useStudioState('render', 'activeRenderId', null)
      const [previewImage, setPreviewImage] = useStudioState('render', 'previewImage', null)
      const fileInput = useRef(null)

      const loadAssets = async () => {
        const before = readStudioState('render', 'assetData')
        setAssetsLoading(true)
        setAssetsError('')
        try {
          const response = await fetch(API + '/assets', {
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error('无法读取素材库（HTTP ' + response.status + '）')
          const payload = await response.json()
          if (before === readStudioState('render', 'assetData')) setAssetData(payload.types || {})
        } catch (error) {
          setAssetsError(error.message || '无法读取素材库')
        } finally {
          setAssetsLoading(false)
        }
      }

      useEffect(() => {
        if (active) loadAssets()
      }, [active])

      const characterOptions = characters.filter((character) => character.card?.imageId || character.referenceImageId)
      const selectedCharacter = characterOptions.find((character) => character.id === characterId) || null
      const referenceId = selectedCharacter
        ? (selectedCharacter.card?.imageId || selectedCharacter.referenceImageId || null)
        : uploadId
      const referenceLabel = selectedCharacter
        ? '角色卡 · ' + (selectedCharacter.profile?.name || '未命名')
        : uploadId
          ? '上传图片'
          : '未选择'
      const assetItems = (type) => assetData?.[type]?.items || []
      const selectedEntry = (type) => assetItems(type).find((item) => item.id === selected[type]) || null
      const selectedCount = ['hair', 'outfit', 'shoe', 'pose'].filter((type) => selectedEntry(type)).length
      const activeRender = (renders || []).find((render) => render.id === activeRenderId) || (renders || [])[0] || null
      const activeUrl = activeRender ? imageUrl(activeRender.imageId) : ''

      const chooseCharacter = (character) => {
        if (characterId === character.id) {
          setCharacterId(null)
          return
        }
        if (uploadId) {
          deleteLibraryImage(uploadId).catch(() => {})
          setUploadId(null)
        }
        setCharacterId(character.id)
        setSourceMode('character')
      }

      const acceptFile = async (file) => {
        if (!file || generating || uploading) return
        const looksLikeImage = /^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name || '')
        if (!looksLikeImage) {
          notify('请选择 PNG、JPG 或 WebP 图片')
          return
        }
        if (file.size > settings.maxUploadBytes) {
          notify('图片不能超过 ' + formatBytes(settings.maxUploadBytes))
          return
        }
        setUploading(true)
        try {
          const imageId = uid('img')
          await putLibraryImage(imageId, file)
          if (uploadId) deleteLibraryImage(uploadId).catch(() => {})
          setUploadId(imageId)
          setCharacterId(null)
          setSourceMode('upload')
          notify('图片已上传')
        } catch (error) {
          notify('图片上传失败：' + (error.message || '未知错误'), 5000)
        } finally {
          setUploading(false)
        }
      }

      useImagePaste(active === true && sourceMode === 'upload' && !uploading && !generating, acceptFile)

      const clearReference = () => {
        if (uploadId) deleteLibraryImage(uploadId).catch(() => {})
        setUploadId(null)
        setCharacterId(null)
        notify('已清除参考')
      }

      const pickAsset = (type, id) => {
        setSelected((prev) => ({ ...prev, [type]: prev[type] === id ? null : id }))
      }

      const generate = async () => {
        if (generating) {
          notify('正在生成，请等当前任务完成')
          return
        }
        if (uploading) {
          notify('图片上传中，请稍候')
          return
        }
        if (typeof prompts.buildRenderPrompt !== 'function') {
          try {
            prompts = await import(API + '/prompts.js?v=' + Date.now())
          } catch (error) {}
        }
        if (typeof prompts.buildRenderPrompt !== 'function') {
          notify('提示词模块未更新，请完全退出 DSH 后重开')
          return
        }
        const assets = {
          hair: selectedEntry('hair'),
          outfit: selectedEntry('outfit'),
          shoe: selectedEntry('shoe'),
          pose: selectedEntry('pose'),
        }
        const assetRefs = ['hair', 'outfit', 'shoe', 'pose']
          .filter((type) => selected[type])
          .map((type) => ({ type, id: selected[type] }))
        const prompt = prompts.buildRenderPrompt({
          hasReference: Boolean(referenceId),
          hasAssetReferences: assetRefs.length > 0,
          character: selectedCharacter?.profile || null,
          assets,
          notes: notes.trim(),
          lang: promptLanguage(),
        })
        setGenerating(true)
        notify('Codex 正在生成角色图…', 8000)
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), Math.max(30_000, settings.imageTimeoutMs + 60_000))
        try {
          const response = await fetch(API + '/render', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'image/png, image/jpeg, image/webp, application/json' },
            body: JSON.stringify({ prompt, referenceImageId: referenceId || '', assetRefs, lang: promptLanguage() }),
            signal: controller.signal,
          })
          if (!response.ok) throw new Error(await readApiError(response, '角色图生成失败'))
          const blob = await response.blob()
          let width = 0
          let height = 0
          try {
            const bitmap = await createImageBitmap(blob)
            width = bitmap.width
            height = bitmap.height
            bitmap.close()
          } catch (error) {}
          const imageId = uid('img')
          await putLibraryImage(imageId, blob)
          const assetIds = []
          const assetLabels = []
          for (const type of ['hair', 'outfit', 'shoe', 'pose']) {
            if (assets[type]) {
              assetIds.push(assets[type].id)
              assetLabels.push(assets[type].name || type)
            }
          }
          const render = {
            id: uid('render'),
            imageId,
            prompt,
            characterId: selectedCharacter?.id || null,
            characterName: selectedCharacter?.profile?.name || '',
            sourceType: selectedCharacter ? 'character' : uploadId ? 'upload' : 'none',
            referenceImageId: referenceId || null,
            assetIds,
            assetLabels,
            notes: notes.trim(),
            width,
            height,
            createdAt: now(),
          }
          onAddRender(render)
          setActiveRenderId(render.id)
          notify('角色图已生成', 4200)
        } catch (error) {
          if (error?.name === 'AbortError') notify('生成超时，请重试', 6000)
          else notify('生成失败：' + (error.message || '未知错误'), 6000)
        } finally {
          clearTimeout(timeout)
          setGenerating(false)
        }
      }

      const removeRender = (render) => {
        if (!confirmAction('删除这张角色图？')) return
        onDeleteRender(render)
      }

      const copyActive = () => {
        if (!activeUrl) {
          notify(generating ? '正在生成，完成后可以复制' : '还没有生成角色图')
          return
        }
        copyImage(activeUrl, notify)
      }

      const downloadActive = () => {
        if (!activeRender) {
          notify(generating ? '正在生成，完成后可以下载' : '还没有生成角色图')
          return
        }
        const safeName = (activeRender.characterName || 'character-image').replace(/[\\/:*?"<>|\s]+/g, '-')
        downloadImage(activeUrl, safeName + '-render.png')
        notify('已开始下载')
      }

      const dropZone = h('button', {
        type: 'button',
        className: 'scl-drop' + (dragging ? ' dragging' : ''),
        disabled: uploading || generating,
        onClick: () => fileInput.current?.click(),
        onDragOver: (e) => { e.preventDefault(); setDragging(true) },
        onDragLeave: () => setDragging(false),
        onDrop: (e) => {
          e.preventDefault()
          setDragging(false)
          acceptFile(e.dataTransfer?.files?.[0])
        },
      },
        h(Icon, { name: 'upload', size: 26 }),
        h('strong', null, uploading ? '图片上传中…' : '上传图片'),
        h('span', null, '拖入、粘贴图片，或点击选择'),
        h('span', { className: 'scl-drop-meta' }, 'PNG / JPG / WebP · ' + formatBytes(settings.maxUploadBytes) + ' 内'),
      )

      const renderAssetStrip = (type) => {
        const items = assetItems(type)
        const chosen = selectedEntry(type)
        return h('div', { className: 'scl-asset-pick', key: type },
          h('div', { className: 'scl-asset-pick-head' },
            h('strong', null, chosen?.name || '选择' + assetTypeLabel(type)),
            chosen
              ? h('button', {
                  type: 'button',
                  className: 'scl-text-btn',
                  disabled: generating,
                  onClick: () => pickAsset(type, chosen.id),
                }, '清除')
              : null,
          ),
          assetsLoading
            ? h('p', { className: 'scl-hint' }, '读取中…')
            : items.length
              ? h('div', { className: 'scl-asset-strip' },
                  ...items.map((item) => {
                    const src = item.thumb
                      ? API + '/assets/' + type + '/thumb/' + item.id
                      : API + '/assets/' + type + '/image/' + item.id
                    return h('button', {
                      key: item.id,
                      type: 'button',
                      className: 'scl-pick-item' + (selected[type] === item.id ? ' active' : ''),
                      title: item.name || '素材',
                      'aria-pressed': selected[type] === item.id,
                      disabled: generating,
                      onClick: () => pickAsset(type, item.id),
                    },
                      h('img', { src, alt: item.name || '素材', loading: 'lazy' }),
                      h('span', null, item.name || '未命名'),
                    )
                  }),
                )
              : h('p', { className: 'scl-hint' }, '素材库暂无' + assetTypeLabel(type) + '。'),
        )
      }

      return h('div', { className: 'scl-render-page' },
        h('div', { className: 'scl-page-head' },
          h('h1', null, '角色图'),
          h('span', { className: 'scl-hint' }, '3:4 · 单人角色图'),
        ),
        h('div', { className: 'scl-workbench' },
          h('div', { className: 'scl-col' },
            h('section', { className: 'scl-panel' },
              h('div', { className: 'scl-panel-head' },
                h('div', null,
                  h('h2', null, '角色参考'),
                ),
                h('span', { className: 'scl-badge' }, '可选'),
              ),
              h('div', { className: 'scl-mode-tabs' },
                h('button', {
                  type: 'button',
                  className: 'scl-mode-tab', 'aria-pressed': sourceMode === 'character',
                  disabled: generating,
                  onClick: () => setSourceMode('character'),
                }, '选择角色卡'),
                h('button', {
                  type: 'button',
                  className: 'scl-mode-tab', 'aria-pressed': sourceMode === 'upload',
                  disabled: generating,
                  onClick: () => setSourceMode('upload'),
                }, '上传图片'),
              ),
              sourceMode === 'character'
                ? (characterOptions.length
                    ? h('div', { className: 'scl-source-chars' },
                        ...characterOptions.map((character) => {
                          const src = imageUrl(character.card?.imageId || character.referenceImageId)
                          return h('button', {
                            key: character.id,
                            type: 'button',
                            className: 'scl-source-char' + (characterId === character.id ? ' active' : ''),
                            disabled: generating,
                            'aria-pressed': characterId === character.id,
                            onClick: () => chooseCharacter(character),
                          },
                            h('img', { src, alt: character.profile?.name || '角色卡', loading: 'lazy' }),
                            h('span', null, character.profile?.name || '未命名'),
                          )
                        }),
                      )
                    : h('p', { className: 'scl-hint' }, '角色库里还没有可用的卡；也可以直接上传一张图片。'))
                : (uploadId
                    ? h('div', { className: 'scl-render-upload' },
                        h(ImageTrigger, {
                          src: imageUrl(uploadId),
                          alt: '上传图片',
                          onPreview: setPreviewImage,
                        }),
                        h('div', { className: 'scl-actions' },
                          h(Btn, { onClick: () => fileInput.current?.click(), disabled: uploading || generating }, '更换'),
                          h(Btn, { onClick: clearReference, disabled: uploading || generating }, '移除'),
                        ),
                      )
                    : dropZone),
              h('input', {
                ref: fileInput,
                type: 'file',
                className: 'scl-render-file',
                accept: 'image/png,image/jpeg,image/webp',
                style: { display: 'none' },
                onChange: (e) => {
                  acceptFile(e.target.files?.[0])
                  e.target.value = ''
                },
              }),
              h('div', { className: 'scl-source-current' },
                h('span', null, '当前参考：' + referenceLabel),
                referenceId || uploadId
                  ? h('button', { type: 'button', className: 'scl-text-btn', disabled: generating, onClick: clearReference }, '清除参考')
                  : null,
              ),
              referenceId
                ? h('p', { className: 'scl-hint' }, '生成时保持同一张脸、肤色、身高和体型；不复制参考图的排版和服装。')
                : h('p', { className: 'scl-hint' }, '不选角色卡也可以生成；会按素材和文字生成一位原创成年角色。'),
            ),
            h('section', { className: 'scl-panel' },
              h('div', { className: 'scl-panel-head' },
                h('div', null,
                  h('h2', null, '素材'),
                ),
                h('span', { className: 'scl-badge' }, selectedCount ? '已选 ' + selectedCount : '可选'),
              ),
              assetsError
                ? h('div', { className: 'scl-assets-error' },
                    h('p', { className: 'scl-hint' }, assetsError),
                    h(Btn, { onClick: loadAssets }, '重试'),
                  )
                : h('div', null,
                    h('div', { className: 'scl-mode-tabs', role: 'group', 'aria-label': '选择素材类型' },
                      ...prompts.ASSET_TYPES.map(({ key, label }) => h('button', {
                        key, type: 'button', className: 'scl-mode-tab',
                        'aria-pressed': assetTab === key, onClick: () => setAssetTab(key),
                      }, label, selectedEntry(key) && h(Icon, { name: 'check', size: 14 }))),
                    ),
                    renderAssetStrip(assetTab),
                    h('p', { className: 'scl-hint' }, '每类可选一项；选中的素材图会和角色卡一起作为参考图发送。服装自带鞋履，另选鞋履可替换套装鞋。'),
                  ),
            ),
            h('section', { className: 'scl-panel' },
              h('div', { className: 'scl-panel-head' },
                h('div', null,
                  h('h2', null, '其他信息'),
                  h('p', null, '选填场景、光线、表情和风格。'),
                ),
              ),
              h('textarea', {
                className: 'scl-render-notes', 'aria-label': '其他信息',
                value: notes,
                placeholder: '例如：傍晚的河堤，穿深色外套，表情放松，电影感。',
                spellCheck: false,
                disabled: generating,
                onChange: (e) => setNotes(e.target.value),
              }),
              h('button', {
                type: 'button',
                className: 'scl-generate',
                disabled: generating || uploading, onClick: generate,
              }, h(Icon, { name: 'spark' }), generating ? '生成中…' : uploading ? '上传中…' : '生成角色图'),
            ),
          ),
          h('div', { className: 'scl-col scl-sticky' },
            h('section', { className: 'scl-panel' },
              h('div', { className: 'scl-panel-head' },
                h('div', null,
                  h('h2', null, '生成预览'),
                  h('p', null, activeRender
                    ? (activeRender.characterName || '未命名') + ' · ' + formatTime(activeRender.createdAt)
                    : '生成后可复制或下载。'),
                ),
                h('div', { className: 'scl-actions' },
                  h('button', {
                    type: 'button',
                    className: 'scl-generate scl-generate-inline',
                    disabled: generating || uploading, onClick: generate,
                  }, h(Icon, { name: 'spark' }), generating ? '生成中…' : uploading ? '上传中…' : '生成角色图'),
                  h(IconBtn, {
                    label: '复制图片',
                    icon: 'copy',
                    disabled: !activeUrl || generating, onClick: copyActive,
                  }),
                  h(IconBtn, {
                    label: '下载图片',
                    icon: 'download',
                    disabled: !activeUrl || generating, onClick: downloadActive,
                  }),
                ),
              ),
              h('div', { className: 'scl-render-preview' },
                generating
                  ? h('div', { className: 'scl-preview-empty' },
                      h('span', { className: 'scl-loader' }),
                      h('p', null, 'Codex 正在生成角色图…'),
                      h('p', null, '通常需要 30–90 秒，请不要关闭页面。'),
                    )
                  : activeRender
                    ? h(ImageTrigger, {
                        src: activeUrl,
                        alt: (activeRender.characterName || '') + '角色图',
                        onPreview: setPreviewImage,
                      })
                    : h('div', { className: 'scl-preview-empty' },
                        h(EmptyArt, { icon: 'render' }),
                        h('b', null, '角色图预览'),
                        h('p', null, '选择角色与素材，或只填写场景描述即可生成。'),
                      ),
              ),
              selectedCount > 0 && h('div', { className: 'scl-selection' },
                ...prompts.ASSET_TYPES.map(({ key, label }) => {
                  const entry = selectedEntry(key)
                  return entry && h('button', {
                    type: 'button', key, disabled: generating,
                    'aria-label': '移除' + label + ' · ' + (entry.name || '未命名'),
                    title: '移除' + label + ' · ' + (entry.name || '未命名'),
                    onClick: () => pickAsset(key, entry.id),
                  }, h('span', null, entry.name || label), h(Icon, { name: 'close', size: 13 }))
                }),
              ),
            ),
            renders && renders.length
              ? h('section', { className: 'scl-history' },
                  h('div', { className: 'scl-history-head' },
                    h('h2', null, '最近生成'),
                    h('span', null, renders.length + ' 张'),
                  ),
                  h('div', { className: 'scl-render-grid' },
                    ...renders.slice(0, settings.maxRecentRenders).map((render) => h('div', {
                      key: render.id,
                      className: 'scl-render-item' + (activeRender?.id === render.id ? ' active' : ''),
                    },
                      h('button', {
                        type: 'button',
                        className: 'scl-render-thumb',
                        'aria-pressed': activeRender?.id === render.id,
                        'aria-label': '查看' + (render.characterName || '角色图') + ' ' + formatTime(render.createdAt),
                        onClick: () => setActiveRenderId(render.id),
                      }, h('img', {
                        src: imageUrl(render.imageId),
                        alt: (render.characterName || '') + '角色图',
                        loading: 'lazy',
                      })),
                      h('button', {
                        type: 'button',
                        className: 'scl-render-delete', title: '删除角色图', 'aria-label': '删除角色图',
                        onClick: () => removeRender(render),
                      }, h(Icon, { name: 'trash', size: 14 })),
                    )),
                  ),
                )
              : null,
          ),
        ),
        previewImage && h(ImageDialog, { image: previewImage, onClose: () => setPreviewImage(null) }),
      )
    }

    function CharacterListItem({ character, onOpen, onPreview, onDelete }) {
      const name = character.profile?.name || '未命名角色'
      const imageId = character.card?.imageId || character.referenceImageId
      const alt = name + (character.card ? '角色卡' : '参考图')
      const { age, region, occupation } = character.profile
      const meta = [/^\d+$/.test(age) ? age + ' 岁' : age, region, occupation].filter(Boolean).join(' · ')
      const template = prompts.CARD_TEMPLATES.find((item) => item.key === character.card?.template)
      return h('article', { className: 'scl-char-card' },
        h('button', { type: 'button', className: 'scl-char-main', onClick: onOpen, title: '打开 ' + name },
          h('span', { className: 'scl-char-cover' },
            imageId
              ? h('img', { src: imageUrl(imageId), alt, loading: 'lazy' })
              : h(Icon, { name: 'card', size: 44 }),
          ),
          h('span', { className: 'scl-char-body' },
            h('strong', null, name),
            h('span', null, meta || (character.card ? '已生成角色卡' : '待完善资料')),
          ),
          h('span', { className: 'scl-char-format' + (template ? '' : ' draft') }, template?.label || '草稿'),
        ),
        h('div', { className: 'scl-quick' },
          imageId && h(IconBtn, {
            label: '预览' + alt, icon: 'expand',
            onClick: () => onPreview({ src: imageUrl(imageId), alt }),
          }),
          h(IconBtn, { label: '删除角色 ' + name, icon: 'trash', onClick: onDelete }),
        ),
      )
    }

    function TemplateDiagram({ template }) {
      const common = {
        className: 'scl-template-art',
        viewBox: '0 0 180 120',
        preserveAspectRatio: 'xMidYMid meet',
        'aria-hidden': 'true',
      }
      if (template === 'outfit') {
        return h('svg', { ...common, viewBox: '0 0 180 120' },
          h('rect', { x: 0, y: 0, width: 180, height: 120, fill: '#e8e7e4' }),
          h('rect', { x: 0, y: 0, width: 86, height: 120, fill: '#f2f1ee' }),
          // Three full-body character views on the left.
          h('circle', { cx: 15, cy: 28, r: 4, fill: '#aaa69d' }),
          h('rect', { x: 9, y: 34, width: 12, height: 38, rx: 5, fill: '#bdb8ad' }),
          h('rect', { x: 11, y: 73, width: 3, height: 31, fill: '#a7a398' }),
          h('rect', { x: 16, y: 73, width: 3, height: 31, fill: '#a7a398' }),
          h('circle', { cx: 43, cy: 28, r: 4, fill: '#aaa69d' }),
          h('rect', { x: 39, y: 34, width: 8, height: 38, rx: 4, fill: '#bdb8ad' }),
          h('rect', { x: 39, y: 73, width: 3, height: 31, fill: '#a7a398' }),
          h('rect', { x: 44, y: 73, width: 3, height: 31, fill: '#a7a398' }),
          h('circle', { cx: 71, cy: 28, r: 4, fill: '#aaa69d' }),
          h('rect', { x: 65, y: 34, width: 12, height: 32, rx: 4, fill: '#bdb8ad' }),
          h('rect', { x: 67, y: 67, width: 8, height: 10, fill: '#d4d0c6' }),
          h('rect', { x: 67, y: 80, width: 3, height: 24, fill: '#a7a398' }),
          h('rect', { x: 72, y: 80, width: 3, height: 24, fill: '#a7a398' }),
          // Right: outfit breakdown modules.
          h('rect', { x: 86, y: 0, width: 1, height: 120, fill: '#d8d5cd' }),
          h('rect', { x: 90, y: 6, width: 27, height: 31, fill: '#d8d3c8' }),
          h('rect', { x: 120, y: 6, width: 27, height: 31, fill: '#d8d3c8' }),
          h('rect', { x: 151, y: 6, width: 25, height: 13, fill: '#d0cbc0' }),
          h('rect', { x: 151, y: 23, width: 25, height: 14, fill: '#d0cbc0' }),
          h('rect', { x: 90, y: 42, width: 24, height: 28, fill: '#cec9bd' }),
          h('rect', { x: 117, y: 42, width: 24, height: 28, fill: '#cec9bd' }),
          h('rect', { x: 145, y: 42, width: 11, height: 21, fill: '#c8c3b7' }),
          h('rect', { x: 159, y: 42, width: 17, height: 12, fill: '#c8c3b7' }),
          h('rect', { x: 159, y: 57, width: 17, height: 13, fill: '#c8c3b7' }),
          h('rect', { x: 90, y: 74, width: 37, height: 22, fill: '#d8d3c8' }),
          h('rect', { x: 130, y: 74, width: 17, height: 22, fill: '#c7c2b6' }),
          h('rect', { x: 151, y: 74, width: 10, height: 10, fill: '#55514a' }),
          h('rect', { x: 163, y: 74, width: 10, height: 10, fill: '#85827a' }),
          h('rect', { x: 151, y: 86, width: 10, height: 10, fill: '#d9d1bd' }),
          h('rect', { x: 163, y: 86, width: 10, height: 10, fill: '#c8c6c0' }),
        )
      }
      if (template === 'studio') {
        return h('svg', common,
          h('rect', { x: 0, y: 0, width: 180, height: 120, fill: '#e4e4e4' }),
          h('rect', { x: 2, y: 0, width: 42, height: 120, fill: '#f7f7f7' }),
          h('rect', { x: 47, y: 0, width: 42, height: 120, fill: '#f2f2f2' }),
          h('rect', { x: 92, y: 0, width: 42, height: 120, fill: '#f2f2f2' }),
          h('rect', { x: 137, y: 0, width: 43, height: 120, fill: '#f2f2f2' }),
          h('circle', { cx: 23, cy: 46, r: 17, fill: '#b8b4ab' }),
          h('path', { d: 'M2 120c2-30 9-44 21-44s19 14 21 44Z', fill: '#c8c4bb' }),
          h('circle', { cx: 68, cy: 28, r: 6, fill: '#aaa69d' }),
          h('rect', { x: 60, y: 35, width: 16, height: 39, rx: 6, fill: '#c0bdb5' }),
          h('rect', { x: 63, y: 74, width: 4, height: 28, fill: '#aaa69d' }),
          h('rect', { x: 69, y: 74, width: 4, height: 28, fill: '#aaa69d' }),
          h('circle', { cx: 113, cy: 28, r: 6, fill: '#aaa69d' }),
          h('rect', { x: 108, y: 35, width: 11, height: 39, rx: 5, fill: '#c0bdb5' }),
          h('rect', { x: 109, y: 74, width: 4, height: 28, fill: '#aaa69d' }),
          h('rect', { x: 115, y: 74, width: 4, height: 28, fill: '#aaa69d' }),
          h('circle', { cx: 158, cy: 28, r: 6, fill: '#aaa69d' }),
          h('rect', { x: 150, y: 35, width: 16, height: 39, rx: 6, fill: '#c0bdb5' }),
          h('rect', { x: 153, y: 74, width: 4, height: 28, fill: '#aaa69d' }),
          h('rect', { x: 159, y: 74, width: 4, height: 28, fill: '#aaa69d' }),
          h('rect', { x: 44, y: 0, width: 1, height: 120, fill: '#d4d4d4' }),
          h('rect', { x: 89, y: 0, width: 1, height: 120, fill: '#d4d4d4' }),
          h('rect', { x: 134, y: 0, width: 1, height: 120, fill: '#d4d4d4' }),
        )
      }
      if (template === 'lineup') {
        return h('svg', { ...common, viewBox: '0 0 210 120' },
          h('rect', { x: 0, y: 0, width: 210, height: 120, fill: '#ffffff' }),
          h('rect', { x: 1, y: 0, width: 31, height: 120, fill: '#fbfbfb' }),
          h('rect', { x: 36, y: 0, width: 31, height: 120, fill: '#fbfbfb' }),
          h('rect', { x: 71, y: 0, width: 31, height: 120, fill: '#fbfbfb' }),
          h('rect', { x: 106, y: 0, width: 31, height: 120, fill: '#fdfdfd' }),
          h('rect', { x: 141, y: 0, width: 31, height: 120, fill: '#fdfdfd' }),
          h('rect', { x: 176, y: 0, width: 33, height: 120, fill: '#fdfdfd' }),
          h('circle', { cx: 16, cy: 28, r: 5, fill: '#b7b3aa' }),
          h('rect', { x: 10, y: 34, width: 12, height: 40, rx: 5, fill: '#cfcbc2' }),
          h('rect', { x: 12, y: 74, width: 3, height: 28, fill: '#b7b3aa' }),
          h('rect', { x: 17, y: 74, width: 3, height: 28, fill: '#b7b3aa' }),
          h('circle', { cx: 51, cy: 28, r: 5, fill: '#b7b3aa' }),
          h('rect', { x: 47, y: 34, width: 8, height: 40, rx: 4, fill: '#cfcbc2' }),
          h('rect', { x: 47, y: 74, width: 3, height: 28, fill: '#b7b3aa' }),
          h('rect', { x: 52, y: 74, width: 3, height: 28, fill: '#b7b3aa' }),
          h('circle', { cx: 86, cy: 28, r: 5, fill: '#b7b3aa' }),
          h('rect', { x: 80, y: 34, width: 12, height: 40, rx: 5, fill: '#cfcbc2' }),
          h('rect', { x: 82, y: 74, width: 3, height: 28, fill: '#b7b3aa' }),
          h('rect', { x: 87, y: 74, width: 3, height: 28, fill: '#b7b3aa' }),
          h('circle', { cx: 121, cy: 43, r: 10, fill: '#c3bfb6' }),
          h('path', { d: 'M107 120c1-23 6-34 14-34s13 11 14 34Z', fill: '#d8d4cb' }),
          h('path', { d: 'M120 34c-8 4-10 14-7 23l7-5 7 5c3-9 1-19-7-23Z', fill: '#a9a59d' }),
          h('circle', { cx: 156, cy: 43, r: 10, fill: '#c3bfb6' }),
          h('path', { d: 'M142 120c1-23 6-34 14-34s13 11 14 34Z', fill: '#d8d4cb' }),
          h('path', { d: 'M155 34c-7 4-9 14-6 23l7-5 7 5c3-9 1-19-8-23Z', fill: '#a9a59d' }),
          h('circle', { cx: 191, cy: 43, r: 10, fill: '#c3bfb6' }),
          h('path', { d: 'M177 120c1-23 6-34 14-34s13 11 14 34Z', fill: '#d8d4cb' }),
          h('path', { d: 'M190 34c-7 4-9 14-6 23l7-5 7 5c3-9 1-19-8-23Z', fill: '#a9a59d' }),
          h('rect', { x: 34, y: 0, width: 1, height: 120, fill: '#ececec' }),
          h('rect', { x: 69, y: 0, width: 1, height: 120, fill: '#ececec' }),
          h('rect', { x: 104, y: 0, width: 1, height: 120, fill: '#ececec' }),
          h('rect', { x: 139, y: 0, width: 1, height: 120, fill: '#ececec' }),
          h('rect', { x: 174, y: 0, width: 1, height: 120, fill: '#ececec' }),
        )
      }
      return h('svg', { ...common, viewBox: '0 0 160 120' },
        h('rect', { x: 0, y: 0, width: 160, height: 120, rx: 4, fill: '#fbfaf5', stroke: '#dcd8cd' }),
        h('rect', { x: 7, y: 7, width: 146, height: 15, fill: '#efede4' }),
        h('rect', { x: 9, y: 10, width: 25, height: 4, fill: '#c8c2b3' }),
        h('rect', { x: 38, y: 10, width: 54, height: 4, fill: '#c8c2b3' }),
        h('rect', { x: 134, y: 10, width: 16, height: 4, fill: '#c8c2b3' }),
        h('rect', { x: 7, y: 27, width: 34, height: 76, fill: '#f6f4ea' }),
        h('rect', { x: 45, y: 27, width: 58, height: 76, fill: '#f1efe5' }),
        h('rect', { x: 107, y: 27, width: 46, height: 20, fill: '#f6f4ea' }),
        h('rect', { x: 107, y: 51, width: 46, height: 20, fill: '#f6f4ea' }),
        h('rect', { x: 107, y: 75, width: 46, height: 28, fill: '#f6f4ea' }),
        h('circle', { cx: 74, cy: 42, r: 6, fill: '#c7a58c' }),
        h('rect', { x: 67, y: 49, width: 14, height: 26, rx: 5, fill: '#e7d7c8' }),
        h('rect', { x: 69, y: 75, width: 4, height: 19, fill: '#c7a58c' }),
        h('rect', { x: 75, y: 75, width: 4, height: 19, fill: '#c7a58c' }),
        h('rect', { x: 57, y: 43, width: 7, height: 18, rx: 3, fill: '#e7d7c8' }),
        h('rect', { x: 84, y: 43, width: 7, height: 18, rx: 3, fill: '#e7d7c8' }),
        h('rect', { x: 11, y: 33, width: 22, height: 3, fill: '#d3cec1' }),
        h('rect', { x: 11, y: 40, width: 16, height: 3, fill: '#d3cec1' }),
        h('rect', { x: 11, y: 53, width: 24, height: 3, fill: '#d3cec1' }),
        h('rect', { x: 11, y: 60, width: 19, height: 3, fill: '#d3cec1' }),
        h('rect', { x: 110, y: 33, width: 30, height: 3, fill: '#d3cec1' }),
        h('rect', { x: 110, y: 57, width: 24, height: 3, fill: '#d3cec1' }),
        h('rect', { x: 110, y: 81, width: 32, height: 3, fill: '#d3cec1' }),
        h('rect', { x: 7, y: 108, width: 146, height: 3, fill: '#d3cec1' }),
      )
    }

    function LabPage() {
      const [store, setStore] = useStudioState('lab', 'store', null)
      const [settings, setSettings] = useStudioState('lab', 'settings', DEFAULT_SETTINGS)
      const [loaded, setLoaded] = useStudioState('lab', 'loaded', false)
      const [loadError, setLoadError] = useStudioState('lab', 'loadError', '')
      const [view, setView] = useStudioState('lab', 'view', 'list')
      const [selectedId, setSelectedId] = useStudioState('lab', 'selectedId', null)
      const [step, setStep] = useStudioState('lab', 'step', 1)
      const [cardTemplate, setCardTemplate] = useStudioState('lab', 'cardTemplate', 'classic')
      const [cardTemplateHover, setCardTemplateHover] = useStudioState('lab', 'cardTemplateHover', null)
      const [charFilter, setCharFilter] = useStudioState('lab', 'charFilter', 'all')
      const [compact, setCompact] = useStudioState('lab', 'compact', false)
      const [charQuery, setCharQuery] = useStudioState('lab', 'charQuery', '')
      const [tab, setTab] = useStudioState('lab', 'tab', 'card')
      const [assetCount, setAssetCount] = useStudioState('lab', 'assetCount', 0)
      const [previewImage, setPreviewImage] = useStudioState('lab', 'previewImage', null)
      const [toast, setToast] = useStudioState('lab', 'toast', '')
      const [saveState, setSaveState] = useStudioState('lab', 'saveState', 'saved')
      const [uploading, setUploading] = useStudioState('lab', 'uploading', false)
      const [generating, setGenerating] = useStudioState('lab', 'generating', false)
      const [generatingReference, setGeneratingReference] = useStudioState('lab', 'generatingReference', false)
      const [completing, setCompleting] = useStudioState('lab', 'completing', false)
      const [importing, setImporting] = useStudioState('lab', 'importing', false)
      const [dragging, setDragging] = useStudioState('lab', 'dragging', false)
      const [refMode, setRefMode] = useStudioState('lab', 'refMode', 'upload')
      const [refPrompt, setRefPrompt] = useStudioState('lab', 'refPrompt', '')
      const [pathInput, setPathInput] = useStudioState('lab', 'pathInput', '')
      const [refreshing, setRefreshing] = useStudioState('lab', 'refreshing', false)
      const root = useRef(null)
      const scrollPositions = useRef(STUDIO_SCROLL_POSITIONS)
      const toastTimer = useRef(null)
      const fileInput = useRef(null)
      const pasteHandler = useRef(null)

      // Restore each workspace independently, including the list after editing a card.
      const screen = tab === 'card' ? (view === 'editor' ? selectedId + ':' + step : 'list') : tab
      React.useLayoutEffect(() => {
        const panel = root.current
        if (!panel) return
        panel.scrollTop = scrollPositions.current.get(screen) || 0
        return () => { scrollPositions.current.set(screen, panel.scrollTop) }
      }, [screen, loaded])

      useEffect(() => () => clearTimeout(toastTimer.current), [])

      const notify = (text, duration = 3200) => {
        setToast(text)
        clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(() => setToast(''), duration)
      }

      const refreshFromDisk = async () => {
        if (refreshing) return
        if (studioIsBusy()) {
          notify('有任务进行中，完成后再刷新', 5000)
          return
        }
        setRefreshing(true)
        try {
          await refreshStudioFromDisk()
          notify('已刷新本地库', 3200)
        } catch (error) {
          notify('刷新失败：' + (error.message || '未知错误'), 6000)
        } finally {
          setRefreshing(false)
        }
      }

      useEffect(() => {
        let alive = true
        ;(async () => {
          try {
            const config = await fetchConfig()
            const promptModule = await import(API + '/prompts.js?v=' + (config.version || CLIENT_VERSION))
            if (!alive) return
            setSettings(config)
            prompts = promptModule
            await waitForPendingLibrarySave()
            const before = readStudioState('lab', 'store')
            const data = await fetchLibrary()
            const after = readStudioState('lab', 'store')
            if (!alive) return
            // Do not overwrite a card/reference/render change that completed
            // while this refresh was in flight.  Otherwise pick up the latest
            // host library (including changes made outside this panel).
            if (before === after) setStore(normalizeStore(data))
            setLoadError('')
            setLoaded(true)
          } catch (e) {
            if (alive) {
              if (readStudioState('lab', 'store')) {
                notify('本地库刷新失败：' + (e.message || '未知错误'), 5000)
              } else {
                setLoadError(e.message || '无法读取本地库')
              }
              setLoaded(true)
            }
          }
        })()
        return () => { alive = false }
      }, [])

      useEffect(() => {
        if (tab !== 'card') setPreviewImage(null)
      }, [tab])

      useEffect(() => {
        if (!settings.allowLocalImagePaths && refMode === 'path') setRefMode('upload')
      }, [settings.allowLocalImagePaths, refMode])

      useImagePaste(
        loaded && !loadError
          && tab === 'card' && view === 'editor' && step === 1 && refMode === 'upload'
          && !uploading && !generating && !generatingReference && !completing && !importing,
        (file) => pasteHandler.current?.(file),
      )

      if (!loaded) {
        return h('div', { className: 'scl-root' }, h('style', null, CSS), h('div', { className: 'scl-shell' },
          h('div', { className: 'scl-empty' }, h('div', null, h('h2', null, '正在读取本地库'), h('p', null, settings.libraryDir))),
        ))
      }
      if (loadError) {
        return h('div', { className: 'scl-root' }, h('style', null, CSS), h('div', { className: 'scl-shell' },
          h('div', { className: 'scl-empty' }, h('div', null, h('h2', null, '本地库读取失败'), h('p', null, loadError)),
            h('div', { className: 'scl-actions' }, h(Btn, { onClick: () => window.location.reload() }, '重试'))),
        ))
      }

      const characters = store
        ? [...store.characters].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
        : []
      const renders = store?.renders || []
      const charQueryText = charQuery.trim().toLowerCase()
      const matching = charQueryText
        ? characters.filter((character) => [
            character.profile?.name,
            character.profile?.region,
            character.profile?.occupation,
            character.profile?.hobbies,
            character.profile?.personality,
          ].join(' ').toLowerCase().includes(charQueryText))
        : characters
      const readyCount = matching.filter((item) => item.card).length
      const filteredCharacters = charFilter === 'all' ? matching
        : matching.filter((item) => Boolean(item.card) === (charFilter === 'ready'))
      const selected = characters.find((character) => character.id === selectedId) || null
      const referenceIds = selected?.referenceImageIds?.length
        ? selected.referenceImageIds
        : selected?.referenceImageId ? [selected.referenceImageId] : []
      const hasReferences = referenceIds.length > 0
      const card = selected?.card || null
      const cardUrl = card ? imageUrl(card.imageId) : ''
      const characterName = selected?.profile?.name || '未命名角色'
      const busy = generating || uploading || generatingReference || completing || importing
      const isEditor = tab === 'card' && view === 'editor' && Boolean(selected)
      const referenceSourceLabel = selected?.referenceSource === 'generated'
        ? 'Codex 生成'
        : selected?.referenceSource === 'path'
          ? '本地路径'
          : selected?.referenceSource === 'upload'
            ? '本地上传'
            : '未设置'
      const referenceCountLabel = referenceIds.length > 1 ? referenceIds.length + ' 张参考图' : referenceSourceLabel
      const hoveredTemplate = (prompts?.CARD_TEMPLATES || []).find((item) => item.key === cardTemplateHover) || null

      const updateCharacter = (id, patch) => {
        setStore((prev) => ({
          ...prev,
          characters: prev.characters.map((character) => (
            character.id === id ? { ...character, ...patch, updatedAt: now() } : character
          )),
        }))
      }

      const updateSelected = (patch) => {
        if (selected) updateCharacter(selected.id, patch)
      }

      const setProfile = (key, value) => {
        if (!selected) return
        updateSelected({ profile: { ...selected.profile, [key]: value } })
      }

      const setNotes = (notes) => {
        updateSelected({ notes })
      }

      const createCharacter = () => {
        const character = blankCharacter()
        setStore((prev) => ({ ...prev, characters: [character, ...prev.characters] }))
        setSelectedId(character.id)
        setView('editor')
        setCharFilter('all')
        setCharQuery('')
        setStep(1)
        setCardTemplate('classic')
        setRefMode('upload')
        setRefPrompt('')
        setPathInput('')
        setPreviewImage(null)
      }

      const openCharacter = (character) => {
        setSelectedId(character.id)
        setView('editor')
        setStep(character.referenceImageIds?.length || character.referenceImageId || character.card ? 2 : 1)
        setCardTemplate(character.card?.template || 'classic')
        setRefMode(character.referenceSource === 'generated' ? 'generate' : character.referenceSource === 'path' ? 'path' : 'upload')
        setRefPrompt(character.referencePrompt || '')
        setPathInput('')
      }

      const backToList = () => {
        setView('list')
        setSelectedId(null)
        setPreviewImage(null)
      }

      const discardImage = async (imageId) => {
        if (!imageId) return
        try { await deleteLibraryImage(imageId) } catch (e) {}
      }

      const deleteCharacter = async (character) => {
        if (!character) return
        if (!confirmAction('删除「' + (character.profile?.name || '未命名角色') + '」？')) return
        const ids = new Set()
        for (const id of (character.referenceImageIds?.length ? character.referenceImageIds : [character.referenceImageId])) {
          if (id) ids.add(id)
        }
        if (character.card?.imageId) ids.add(character.card.imageId)
        const usedElsewhere = new Set()
        for (const other of store.characters) {
          if (other.id === character.id) continue
          for (const id of (other.referenceImageIds?.length ? other.referenceImageIds : [other.referenceImageId])) {
            if (id) usedElsewhere.add(id)
          }
          if (other.card?.imageId) usedElsewhere.add(other.card.imageId)
        }
        setStore((prev) => ({ ...prev, characters: prev.characters.filter((item) => item.id !== character.id) }))
        if (selectedId === character.id) {
          setSelectedId(null)
          setView('list')
          setStep(1)
        }
        for (const id of ids) {
          if (!usedElsewhere.has(id)) await discardImage(id)
        }
        notify('角色已删除')
      }

      const currentReferenceIds = (character) => (
        character?.referenceImageIds?.length ? character.referenceImageIds : character?.referenceImageId ? [character.referenceImageId] : []
      )

      const addReferences = (imageIds, source, prompt) => {
        if (!selected || !imageIds.length) return false
        const current = currentReferenceIds(selected)
        const next = [...current]
        for (const imageId of imageIds) {
          if (!imageId || next.includes(imageId)) continue
          if (next.length >= MAX_REFERENCE_IMAGES) {
            notify('最多 ' + MAX_REFERENCE_IMAGES + ' 张参考图')
            break
          }
          next.push(imageId)
        }
        if (next.length === current.length) return false
        updateSelected({
          referenceImageIds: next,
          referenceImageId: next[0],
          referenceSource: source,
          referencePrompt: prompt || selected.referencePrompt || '',
        })
        return true
      }

      const removeReferenceImage = (imageId) => {
        if (!selected || !imageId) return
        const current = currentReferenceIds(selected)
        const next = current.filter((id) => id !== imageId)
        updateSelected({
          referenceImageIds: next,
          referenceImageId: next[0] || null,
          referenceSource: next.length ? selected.referenceSource : null,
          referencePrompt: next.length ? selected.referencePrompt : '',
        })
        const usedElsewhere = store.characters.some((other) => (
          other.id !== selected.id
          && (currentReferenceIds(other).includes(imageId) || other.card?.imageId === imageId)
        )) || next.includes(imageId) || selected.card?.imageId === imageId
        if (!usedElsewhere) discardImage(imageId)
        notify('已移除参考图')
      }

      const removeAllReferences = () => {
        if (!selected) return
        const current = currentReferenceIds(selected)
        const next = []
        updateSelected({
          referenceImageIds: next,
          referenceImageId: null,
          referenceSource: null,
          referencePrompt: '',
        })
        const usedElsewhere = new Set()
        for (const other of store.characters) {
          if (other.id === selected.id) continue
          for (const id of currentReferenceIds(other)) usedElsewhere.add(id)
          if (other.card?.imageId) usedElsewhere.add(other.card.imageId)
        }
        if (selected.card?.imageId) usedElsewhere.add(selected.card.imageId)
        for (const id of current) {
          if (!usedElsewhere.has(id)) discardImage(id)
        }
        setStep(1)
        notify('参考图已移除')
      }

      const acceptFile = async (input) => {
        if (!input || !selected || busy) return
        const files = fileArray(input)
        if (!files.length) return
        const remaining = MAX_REFERENCE_IMAGES - currentReferenceIds(selected).length
        if (remaining <= 0) {
          notify('最多 ' + MAX_REFERENCE_IMAGES + ' 张参考图')
          return
        }
        const accepted = []
        for (const file of files.slice(0, remaining)) {
          const looksLikeImage = /^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name || '')
          if (!looksLikeImage) {
            notify('请选择 PNG、JPG 或 WebP 图片')
            continue
          }
          if (file.size > settings.maxUploadBytes) {
            notify('参考图不能超过 ' + formatBytes(settings.maxUploadBytes))
            continue
          }
          accepted.push(file)
        }
        if (!accepted.length) return
        setUploading(true)
        try {
          const imageIds = []
          for (const file of accepted) {
            const imageId = uid('img')
            await putLibraryImage(imageId, file)
            imageIds.push(imageId)
          }
          if (addReferences(imageIds, 'upload', '')) {
            notify(imageIds.length > 1 ? '已添加 ' + imageIds.length + ' 张参考图' : '参考图已上传')
          }
        } catch (error) {
          notify('参考图上传失败：' + (error.message || '未知错误'), 5000)
        } finally {
          setUploading(false)
        }
      }

      pasteHandler.current = acceptFile

      const generateReference = async () => {
        if (!selected || busy) return
        const prompt = refPrompt.trim()
        if (!prompt) {
          notify('先写一段角色提示词')
          return
        }
        setGeneratingReference(true)
        notify('Codex 正在生成参考图…', 9000)
        try {
          const response = await fetch(API + '/reference/generate', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ prompt, lang: promptLanguage() }),
          })
          if (!response.ok) throw new Error(await readApiError(response, '参考图生成失败'))
          const payload = await response.json()
          if (addReferences([payload.imageId], 'generated', prompt)) notify('参考图已生成，可以继续添加或下一步')
        } catch (error) {
          notify('参考图生成失败：' + (error.message || '未知错误'), 6000)
        } finally {
          setGeneratingReference(false)
        }
      }

      const importReference = async () => {
        if (!selected || busy) return
        const value = pathInput.trim()
        if (!value) {
          notify('先填写图片路径')
          return
        }
        setImporting(true)
        try {
          const response = await fetch(API + '/reference/import', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: value }),
          })
          if (!response.ok) throw new Error(await readApiError(response, '参考图导入失败'))
          const payload = await response.json()
          if (addReferences([payload.imageId], 'path', '')) notify('参考图已导入' + (payload.name ? '：' + payload.name : ''))
          setPathInput('')
        } catch (error) {
          notify('参考图导入失败：' + (error.message || '未知错误'), 6000)
        } finally {
          setImporting(false)
        }
      }


      const completeProfile = async () => {
        if (!selected || busy) return
        setCompleting(true)
        try {
          const response = await fetch(API + '/profile/complete', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              profile: selected.profile,
              referencePrompt: selected.referencePrompt || '',
              referenceImageIds: referenceIds,
              lang: promptLanguage(),
            }),
          })
          if (!response.ok) throw new Error(await readApiError(response, '基本信息补全失败'))
          const payload = await response.json()
          updateSelected({ profile: payload.profile })
          const labels = (payload.filled || [])
            .map((key) => prompts.PROFILE_FIELDS.find((field) => field.key === key)?.label || key)
          notify(labels.length ? '已补全：' + labels.join('、') : '没有需要补全的字段', 4200)
        } catch (error) {
          notify('补全失败：' + (error.message || '未知错误'), 6000)
        } finally {
          setCompleting(false)
        }
      }

      const generateCard = async () => {
        if (!selected || busy) return
        if (!referenceIds.length) {
          notify('先设置参考图')
          return
        }
        const ageMatch = /(\d+)/.exec(selected.profile.age || '')
        if (ageMatch && Number(ageMatch[1]) < 18) {
          notify('仅支持生成成年角色')
          return
        }
        const prompt = prompts.buildCardPrompt(selected.profile, selected.notes, cardTemplate, promptLanguage())
        setGenerating(true)
        notify('Codex 正在生成角色卡…', 8000)
        try {
          const response = await fetch(API + '/generate', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'image/png, image/jpeg, image/webp, application/json' },
            body: JSON.stringify({ prompt, referenceImageIds: referenceIds }),
          })
          if (!response.ok) {
            let message = '生成失败（HTTP ' + response.status + '）'
            try {
              const data = await response.json()
              if (data?.error?.message) message = data.error.message
              if (data?.error?.detail) {
                console.error('Codex generation detail:', data.error.detail)
                message += '：' + String(data.error.detail).slice(-400)
              }
            } catch (e) {}
            throw new Error(message)
          }
          const blob = await response.blob()
          let width = 0
          let height = 0
          try {
            const bitmap = await createImageBitmap(blob)
            width = bitmap.width
            height = bitmap.height
            bitmap.close()
          } catch (e) {}
          const imageId = uid('img')
          await putLibraryImage(imageId, blob)
          const oldCard = selected.card
          updateSelected({
            card: { imageId, prompt, template: cardTemplate, width, height, createdAt: now() },
          })
          if (oldCard && oldCard.imageId !== imageId) {
            const usedElsewhere = store.characters.some((other) => (
              other.id !== selected.id
              && ((other.referenceImageIds?.length ? other.referenceImageIds : [other.referenceImageId]).includes(oldCard.imageId)
                || other.card?.imageId === oldCard.imageId)
            ))
            if (!usedElsewhere && !referenceIds.includes(oldCard.imageId)) discardImage(oldCard.imageId)
          }
          notify('角色卡已生成', 4200)
        } catch (error) {
          notify('生成失败：' + (error.message || '未知错误'), 6000)
        } finally {
          setGenerating(false)
        }
      }

      const copyCard = () => {
        if (!cardUrl) {
          notify(generating ? '正在生成，完成后可以复制' : '还没有角色卡')
          return
        }
        copyImage(cardUrl, notify)
      }

      const downloadCard = () => {
        if (!card) {
          notify(generating ? '正在生成，完成后可以下载' : '还没有角色卡')
          return
        }
        const safeName = (selected?.profile?.name || 'character-card').replace(/[\\/:*?"<>|\s]+/g, '-')
        downloadImage(cardUrl, safeName + '-character-card.png')
        notify('已开始下载')
      }

      const dropZone = h('button', {
        type: 'button',
        className: 'scl-drop' + (dragging ? ' dragging' : ''),
        disabled: busy,
        onClick: () => fileInput.current?.click(),
        onDragOver: (e) => { e.preventDefault(); if (!busy) setDragging(true) },
        onDragLeave: () => setDragging(false),
        onDrop: (e) => {
          e.preventDefault()
          setDragging(false)
          acceptFile(e.dataTransfer?.files)
        },
      },
        h(Icon, { name: 'upload', size: 26 }),
        h('strong', null, uploading ? '参考图上传中…' : hasReferences ? '添加参考图' : '上传参考图'),
        h('span', null, '拖入、粘贴图片，或点击选择（可多选）'),
        h('span', { className: 'scl-drop-meta' }, 'PNG / JPG / WebP · 每张 ' + formatBytes(settings.maxUploadBytes) + ' 内 · 最多 ' + MAX_REFERENCE_IMAGES + ' 张'),
      )

      const addRender = (render) => {
        setStore((prev) => ({ ...prev, renders: [render, ...(prev.renders || [])] }))
      }

      const deleteRender = async (render) => {
        setStore((prev) => ({ ...prev, renders: (prev.renders || []).filter((item) => item.id !== render.id) }))
        const used = store.characters.some((character) => (
          (character.referenceImageIds?.length ? character.referenceImageIds : [character.referenceImageId]).includes(render.imageId)
          || character.card?.imageId === render.imageId
        )) || (store.renders || []).some((item) => item.id !== render.id && item.imageId === render.imageId)
        if (!used) await discardImage(render.imageId)
        notify('角色图已删除')
      }

      const renderList = () => h('div', null,
        h('div', { className: 'scl-page-head' },
          h('h1', null, '我的角色', h('span', { className: 'scl-count' }, characters.length)),
          characters.length > 0 && h(Btn, { primary: true, icon: 'plus', onClick: createCharacter }, '新建角色'),
        ),
        characters.length > 0 && h('div', { className: 'scl-list-toolbar' },
          h(FilterBar, {
            label: '角色状态', value: charFilter, onChange: setCharFilter,
            options: [['all', '全部', matching.length], ['ready', '已生成', readyCount], ['draft', '草稿', matching.length - readyCount]],
          }),
          h('div', { className: 'scl-actions' },
            h(SearchBox, { value: charQuery, onChange: setCharQuery, placeholder: '搜索姓名、地区、职业' }),
            h('div', { className: 'scl-view-switch', role: 'group', 'aria-label': '显示方式' },
              h(IconBtn, { label: '网格视图', icon: 'grid', pressed: !compact, onClick: () => setCompact(false) }),
              h(IconBtn, { label: '列表视图', icon: 'list', pressed: compact, onClick: () => setCompact(true) }),
            ),
          ),
        ),
        filteredCharacters.length
          ? h('div', { className: 'scl-char-grid' + (compact ? ' compact' : '') },
              ...filteredCharacters.map((character) => h(CharacterListItem, {
                key: character.id,
                character,
                onOpen: () => openCharacter(character),
                onPreview: setPreviewImage,
                onDelete: () => deleteCharacter(character),
              })),
            )
          : characters.length
            ? h('div', { className: 'scl-empty' },
                h(EmptyArt, { icon: 'search' }),
                h('h2', null, '没有匹配的角色'),
                h('p', null, '试试其他关键词，或切换角色状态。'),
                h(Btn, { onClick: () => { setCharQuery(''); setCharFilter('all') } }, '清除筛选'),
              )
            : h('div', { className: 'scl-empty' },
                h(EmptyArt),
                h('h2', null, '创建第一个角色'),
                h('p', null, '上传或生成参考图，补全角色资料，再选择喜欢的卡面版式。'),
                h(Btn, { primary: true, icon: 'plus', onClick: createCharacter }, '新建角色'),
              ),
      )

      const renderReferenceStep = () => h('div', { className: 'scl-workbench' },
        h('div', { className: 'scl-col' },
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('div', null,
                h('h2', null, '参考图来源'),
              ),
              h('span', { className: 'scl-badge required' }, '必填'),
            ),
            h('div', { className: 'scl-mode-tabs' },
              h('button', {
                type: 'button',
                className: 'scl-mode-tab', 'aria-pressed': refMode === 'upload',
                disabled: busy,
                onClick: () => setRefMode('upload'),
              }, '上传'),
              h('button', {
                type: 'button',
                className: 'scl-mode-tab', 'aria-pressed': refMode === 'generate',
                disabled: busy,
                onClick: () => setRefMode('generate'),
              }, 'Codex 生成'),
              settings.allowLocalImagePaths
                ? h('button', {
                    type: 'button',
                    className: 'scl-mode-tab', 'aria-pressed': refMode === 'path',
                    disabled: busy,
                    onClick: () => setRefMode('path'),
                  }, '本地路径')
                : null,
            ),
            refMode === 'upload'
              ? dropZone
              : refMode === 'generate'
                ? h('div', null,
                    h('label', { className: 'scl-field' },
                      h('span', null, '角色提示词'),
                      h('textarea', {
                        value: refPrompt,
                        placeholder: '例如：日本女性，27 岁，短发，摄影师，米色背景，全身正面参考图。',
                        spellCheck: false,
                        disabled: busy,
                        onChange: (e) => setRefPrompt(e.target.value),
                      }),
                    ),
                    h('button', {
                      type: 'button',
                      className: 'scl-generate',
                      disabled: busy || !refPrompt.trim(),
                      onClick: generateReference,
                    }, generatingReference ? '生成中…' : '生成参考图'),
                    h('p', { className: 'scl-hint' }, 'Codex 生成参考图通常需要 30–90 秒。'),
                  )
                : settings.allowLocalImagePaths
                  ? h('div', null,
                    h('div', { className: 'scl-url-row' },
                      h('input', {
                        className: 'scl-url-input', 'aria-label': '参考图本地路径',
                        value: pathInput,
                        placeholder: '/Users/you/Pictures/ref.png 或 ~/Pictures/ref.png',
                        spellCheck: false,
                        disabled: busy,
                        onChange: (e) => setPathInput(e.target.value),
                        onKeyDown: (e) => { if (e.key === 'Enter') importReference() },
                      }),
                      h(Btn, { onClick: importReference, disabled: busy || !pathInput.trim() }, importing ? '导入中…' : '导入'),
                    ),
                    h('p', { className: 'scl-hint' }, '路径由本机 Host 读取，图片会复制进本地库。'),
                  )
                  : dropZone,
            h('input', {
              ref: fileInput,
              type: 'file',
              className: 'scl-card-file',
              accept: 'image/png,image/jpeg,image/webp',
              multiple: true,
              style: { display: 'none' },
              onChange: (e) => {
                acceptFile(e.target.files)
                e.target.value = ''
              },
            }),
            h('p', { className: 'scl-hint' }, '仅支持成年角色，请使用你有权使用的参考图。'),
            h('button', {
              type: 'button', className: 'scl-generate', disabled: busy || !hasReferences,
              onClick: () => setStep(2),
            }, '下一步 · 基本信息', h(Icon, { name: 'next' })),
          ),
        ),
        h('div', { className: 'scl-col' },
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('div', null,
                h('h2', null, '参考图预览'),
              ),
              hasReferences ? h('span', { className: 'scl-badge' }, referenceIds.length + ' 张') : null,
            ),
            hasReferences
              ? h('div', { className: 'scl-ref-stage' },
                  h('div', { className: 'scl-ref-grid' },
                    ...referenceIds.map((id, index) => h('div', { key: id, className: 'scl-ref-tile' },
                      h(ImageTrigger, {
                        src: imageUrl(id),
                        alt: '角色参考图 ' + (index + 1),
                        onPreview: setPreviewImage,
                      }),
                      h('button', {
                        type: 'button',
                        className: 'scl-ref-remove',
                        disabled: busy,
                        onClick: () => removeReferenceImage(id),
                      }, '移除'),
                    )),
                  ),
                )
              : h('div', { className: 'scl-ref-stage scl-ref-stage-empty' },
                  h('div', { className: 'scl-preview-empty' },
                    h(EmptyArt, { icon: 'render' }),
                    h('b', null, '等待添加参考图'),
                    h('p', null, '添加同一角色的不同角度，有助于保持细节一致。'),
                  ),
                ),
            hasReferences
              ? h('div', { className: 'scl-ref-bar' },
                  h('span', { className: 'scl-hint', style: { margin: 0 } }, referenceCountLabel),
                  h(Btn, { onClick: removeAllReferences, disabled: busy }, '移除全部'),
                )
              : null,
          ),
        ),
      )

      const renderInfoStep = () => h('div', { className: 'scl-workbench' },
        h('div', { className: 'scl-col' },
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('div', null,
                h('h2', null, '参考图'),
              ),
              h('div', { className: 'scl-actions' },
                h(Btn, { onClick: () => setStep(1), disabled: busy }, hasReferences ? '更换' : '设置'),
              ),
            ),
            hasReferences
              ? h('div', { className: 'scl-ref-mini scl-ref-mini-multi' },
                  h('div', { className: 'scl-ref-mini-grid' },
                    ...referenceIds.map((id, index) => h('div', { key: id, className: 'scl-ref-tile' },
                      h(ImageTrigger, { src: imageUrl(id), alt: '角色参考图 ' + (index + 1), onPreview: setPreviewImage }),
                    )),
                  ),
                  h('div', null,
                    h('strong', null, referenceIds.length + ' 张 · ' + referenceSourceLabel),
                    h('span', null, '会一起用于下一次生成'),
                  ),
                )
              : h('div', { className: 'scl-ref-mini' },
                  h('div', { className: 'scl-ref-placeholder' }, '未设置参考图'),
                  h('div', null,
                    h('strong', null, '当前角色卡仍可查看'),
                    h('span', null, '设置参考图后才能重新生成'),
                  ),
                ),
            selected?.referencePrompt
              ? h('p', { className: 'scl-hint' }, '参考图提示词：' + selected.referencePrompt)
              : null,
          ),
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('div', null,
                h('h2', null, '基本信息'),
              ),
              h('div', { className: 'scl-actions' },
                h(Btn, {
                  icon: 'spark', onClick: completeProfile,
                  disabled: busy || !selected,
                }, completing ? '补全中…' : 'Codex 补全'),
              ),
            ),
            h('div', { className: 'scl-fields' },
              ...prompts.PROFILE_FIELDS.map((field) => h(Field, {
                key: field.key,
                field,
                value: selected?.profile?.[field.key] || '',
                disabled: generating || completing,
                onChange: (value) => setProfile(field.key, value),
              })),
              h('label', { className: 'scl-field scl-field-wide' },
                h('span', null, '补充要求'),
                h('textarea', {
                  value: selected?.notes || '',
                  placeholder: '例如：保留参考图的短发；职业感更强；不要戴饰品。',
                  spellCheck: false,
                  disabled: generating || completing,
                  onChange: (e) => setNotes(e.target.value),
                }),
              ),
            ),
            h('p', { className: 'scl-hint' }, 'Codex 参考图片和提示词，只补全空白项，按地区生成姓名。'),
          ),
        ),
        h('div', { className: 'scl-col scl-sticky' },
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('div', null,
                h('h2', null, '角色卡'),
                h('p', null, card ? characterName + ' · ' + formatTime(card.createdAt) : '生成后可复制或下载。'),
              ),
              h('div', { className: 'scl-actions' },
                h('button', {
                  type: 'button',
                  className: 'scl-generate scl-generate-inline',
                  disabled: busy || !hasReferences,
                  onClick: generateCard,
                }, h(Icon, { name: 'spark' }), generating ? '生成中…' : card ? '重新生成' : '生成角色卡'),
                h(IconBtn, {
                  label: '复制图片',
                  icon: 'copy',
                  disabled: !cardUrl || generating, onClick: copyCard,
                }),
                h(IconBtn, {
                  label: '下载图片',
                  icon: 'download',
                  disabled: !cardUrl || generating, onClick: downloadCard,
                }),
              ),
            ),
            h('div', { className: 'scl-card-templates-wrap', onMouseLeave: () => setCardTemplateHover(null) },
              h('div', { className: 'scl-card-templates' },
                ...prompts.CARD_TEMPLATES.map((item) => h('button', {
                  key: item.key,
                  type: 'button',
                  className: 'scl-card-template' + (cardTemplate === item.key ? ' active' : ''),
                  disabled: busy,
                  'aria-pressed': cardTemplate === item.key,
                  'aria-label': item.label + '，' + item.hint,
                  onMouseEnter: () => setCardTemplateHover(item.key),
                  onFocus: (e) => { if (e.target.matches(':focus-visible')) setCardTemplateHover(item.key) },
                  onBlur: () => setCardTemplateHover(null),
                  onKeyDown: (e) => { if (e.key === 'Escape') setCardTemplateHover(null) },
                  onClick: () => { setCardTemplate(item.key); setCardTemplateHover(null) },
                },
                  h('div', { className: 'scl-card-template-visual' }, h(TemplateDiagram, { template: item.key })),
                  h('strong', null, item.label),
                  h('span', { className: 'scl-card-template-hint' }, item.hint.split(' · ')[0]),
                )),
              ),
              hoveredTemplate
                ? h('div', { className: 'scl-template-popover' },
                    h(TemplateDiagram, { template: hoveredTemplate.key }),
                    h('div', { className: 'scl-template-popover-info' },
                      h('strong', null, hoveredTemplate.label),
                      h('span', null, hoveredTemplate.hint),
                    ),
                  )
                : null,
            ),
            h('div', { className: 'scl-preview' },
              generating
                ? h('div', { className: 'scl-preview-empty' },
                    h('span', { className: 'scl-loader' }),
                    h('p', null, 'Codex 正在生成角色卡…'),
                    h('p', null, '通常需要 30–90 秒，请不要关闭页面。'),
                  )
                : card
                  ? h(ImageTrigger, {
                      src: cardUrl,
                      alt: characterName + '角色卡',
                      onPreview: setPreviewImage,
                    })
                  : h('div', { className: 'scl-preview-empty' },
                      h(EmptyArt),
                      h('b', null, '角色卡预览'),
                      h('p', null, hasReferences ? '点「生成角色卡」开始。' : '先回第一步设置参考图。'),
                    ),
            ),
            h('p', { className: 'scl-hint' },
              !hasReferences
                ? '当前角色卡可以查看；设置参考图后才能重新生成。'
                : card ? '重新生成将替换当前角色卡。点击图片可查看大图。' : '经典设定表、灰棚四格、白底六格使用经典卡面服装；套装参考沿用参考图中的完整穿搭。悬停可查看版式示意。',
            ),
          ),
        ),
      )

      const renderEditor = () => h('div', null,
        h('div', { className: 'scl-page-head scl-editor-head' },
          h('div', { className: 'scl-editor-title' },
            h(IconBtn, { label: '返回角色列表', icon: 'back', onClick: backToList }),
            h('h1', { title: characterName }, characterName),
            !card && h('span', { className: 'scl-badge' }, '草稿'),
          ),
          h('div', { className: 'scl-steps', 'aria-label': '角色卡制作步骤' },
            h('button', {
              type: 'button', className: 'scl-step', 'aria-current': step === 1 ? 'step' : undefined,
              disabled: busy, onClick: () => setStep(1),
            }, h('span', null, step === 2 && hasReferences ? h(Icon, { name: 'check' }) : '1'), '参考图'),
            h('span', { className: 'scl-step-line' }),
            h('button', {
              type: 'button', className: 'scl-step', 'aria-current': step === 2 ? 'step' : undefined,
              disabled: busy || (!hasReferences && !card), onClick: () => setStep(2),
            }, h('span', null, '2'), '基本信息与生成'),
          ),
          h(IconBtn, { label: '删除角色', icon: 'trash', onClick: () => deleteCharacter(selected), disabled: busy }),
        ),
        step === 1 ? renderReferenceStep() : renderInfoStep(),
      )

      return h('div', { className: 'scl-root', ref: root },
        h('style', null, CSS),
        h('div', { className: 'scl-shell' },
          h(StudioHeader, { tab, onChange: setTab, version: settings.version, saveState, assetCount, onRefresh: refreshFromDisk, refreshing }),
          tab === 'card' && (isEditor ? renderEditor() : renderList()),
          h('div', { className: 'scl-assets-page', style: { display: tab === 'assets' ? 'block' : 'none' } },
            h(AssetBoundary, null, h(AssetsPage, { notify, onCount: setAssetCount, active: tab === 'assets', settings })),
          ),
          h('div', { className: 'scl-render-page-wrap', style: { display: tab === 'render' ? 'block' : 'none' } },
            h(RenderBoundary, null, h(RenderPage, {
              characters,
              renders,
              onAddRender: addRender,
              onDeleteRender: deleteRender,
              notify,
              active: tab === 'render',
              settings,
            })),
          ),
        ),
        previewImage && h(ImageDialog, { image: previewImage, onClose: () => setPreviewImage(null) }),
        toast ? h('div', { className: 'scl-toast', role: 'status' }, toast) : null,
      )
    }

    function LabIcon({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M9 4.5h6' }),
        h('path', { d: 'M7.5 19.5h9' }),
        h('path', { d: 'm8.5 19.5 2-8h3l2 8' }),
        h('path', { d: 'M12 2.8a2.6 2.6 0 0 1 2.6 2.6c0 1.5-1.2 2.3-2.2 3.1L12 9l-.4-.5c-1-.8-2.2-1.6-2.2-3.1A2.6 2.6 0 0 1 12 2.8Z' }),
        h('path', { d: 'M4.5 21h15' }),
      )
    }

    function LocalizedRoot(props) {
      const [, force] = useState(0)
      useEffect(() => {
        if (!localeRuntime) return undefined
        return localeRuntime.subscribe(() => force((value) => value + 1))
      }, [])
      return h(LabRoot, props)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'character-lab: locale')
        const t = ctx.locale.bind(NS)
        localeRuntime = ctx.locale
        translate = t
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label: () => t('panel'),
          locale: NS,
        }, LabIcon))
        ctx.slots.inject('main', function* () {
          yield ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
            locale: NS,
          }, LocalizedRoot)
        })
      },
    }
  },
})
