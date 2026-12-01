window.__ModuleLoader__.load({
  id: '@local/sleepy-character-lab',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const NS = 'characterLab'
    const PANEL_ID = 'character-lab'
    const STORE_KEY = 'sleepy-character-lab:v1'
    const DB_NAME = 'sleepy-character-lab'
    const DB_STORE = 'images'
    const API = '/plugin/sleepy-character-lab/api'

    const COPY = {
      zh: { panel: '角色实验室' },
      en: { panel: 'Character Lab' },
    }

    const CSS = String.raw`
      .scl-root {
        min-height: 100%;
        overflow: auto;
        background: var(--dsw-alias-bg-base, #f7f7f4);
        color: var(--dsw-alias-label-primary, #26251e);
      }
      .scl-shell {
        max-width: 1180px;
        margin: 0 auto;
        padding: 28px clamp(20px, 5vw, 64px) 64px;
      }
      .scl-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 16px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
      }
      .scl-brand {
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 10px;
        letter-spacing: .14em;
        text-transform: uppercase;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-brand b { color: var(--dsw-alias-label-primary, #26251e); }
      .scl-kicker {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 9px;
        letter-spacing: .14em;
        text-transform: uppercase;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-kicker::before {
        content: "";
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--dsw-alias-brand-primary, #f54e00);
      }
      .scl-page-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 18px;
        padding: 28px 0 20px;
        flex-wrap: wrap;
      }
      .scl-page-head h1 {
        margin: 8px 0 0;
        font-size: 34px;
        letter-spacing: -.04em;
        font-weight: 600;
      }
      .scl-page-head p {
        margin: 6px 0 0;
        font-size: 12.5px;
        line-height: 1.6;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-actions {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
      }
      .scl-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 30px;
        padding: 0 11px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-primary, #26251e);
        font: inherit;
        font-size: 11.5px;
        white-space: nowrap;
        cursor: pointer;
      }
      .scl-btn:hover { background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-btn.primary {
        border-color: var(--dsw-alias-button-primary-fill, #26251e);
        background: var(--dsw-alias-button-primary-fill, #26251e);
        color: var(--dsw-alias-label-on-color, #fff);
      }
      .scl-btn:disabled { opacity: .45; cursor: not-allowed; }
      .scl-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-secondary, #5a5852);
        cursor: pointer;
      }
      .scl-icon-btn:hover { background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-icon-btn.primary { color: var(--dsw-alias-brand-primary, #f54e00); border-color: var(--dsw-alias-brand-primary, #f54e00); }
      .scl-icon-btn:disabled { opacity: .45; cursor: not-allowed; }
      .scl-char-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
        gap: 12px;
      }
      .scl-char-card {
        overflow: hidden;
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-card-fill, #fff);
        color: inherit;
        text-align: left;
      }
      .scl-char-card:hover { border-color: var(--dsw-alias-border-l2, #d8d4c4); }
      .scl-char-cover {
        display: flex;
        align-items: center;
        justify-content: center;
        aspect-ratio: 4 / 3;
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        overflow: hidden;
      }
      .scl-char-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .scl-char-initial { font-size: 42px; color: var(--dsw-alias-label-tertiary, #807d72); opacity: .5; }
      .scl-char-body {
        display: block;
        width: 100%;
        padding: 12px 14px 14px;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .scl-char-body:hover { background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-char-body strong { display: block; font-size: 14.5px; font-weight: 600; }
      .scl-char-body span { display: block; margin-top: 5px; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-empty {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
        padding: 30px;
        border: 1px dashed var(--dsw-alias-border-l2, #d8d4c4);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-empty h2 { margin: 0; font-size: 18px; }
      .scl-empty p { margin: 6px 0 0; font-size: 12px; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-editor-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 18px;
        padding: 22px 0 14px;
        flex-wrap: wrap;
      }
      .scl-back {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--dsw-alias-label-tertiary, #807d72);
        font: inherit;
        font-size: 11px;
        cursor: pointer;
      }
      .scl-back:hover { color: var(--dsw-alias-label-primary, #26251e); }
      .scl-editor-head h1 { margin: 10px 0 0; font-size: clamp(28px, 4vw, 40px); letter-spacing: -.04em; font-weight: 600; }
      .scl-editor-meta { margin: 5px 0 0; font-size: 11px; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-editor-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
      .scl-workbench {
        display: grid;
        grid-template-columns: minmax(0, 1.15fr) minmax(300px, .85fr);
        gap: 14px;
        align-items: start;
      }
      .scl-panel {
        min-width: 0;
        padding: 14px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-panel-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 10px;
      }
      .scl-panel-head h2 { margin: 0; font-size: 14px; font-weight: 600; }
      .scl-panel-head p { margin: 4px 0 0; font-size: 10.5px; line-height: 1.55; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-panel-head > .scl-actions { justify-content: flex-end; }
      .scl-panel-title { min-height: 30px; display: flex; align-items: center; }
      .scl-template {
        display: block;
        width: 100%;
        min-height: 560px;
        box-sizing: border-box;
        padding: 13px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        color: var(--dsw-alias-label-primary, #26251e);
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: 12px;
        line-height: 1.75;
        resize: vertical;
        outline: none;
      }
      .scl-template:focus { border-color: var(--dsw-alias-border-selected, #807d72); }
      .scl-requirements {
        display: block;
        margin-top: 12px;
        font-size: 12px;
        font-weight: 600;
      }
      .scl-template.scl-requirements-input { min-height: 76px; margin-top: 5px; font-weight: 400; }
      .scl-preview {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 420px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        overflow: hidden;
      }
      .scl-preview img { display: block; width: 100%; height: auto; }
      .scl-image-trigger {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        background: transparent;
        cursor: zoom-in;
      }
      .scl-image-trigger:focus-visible { outline-offset: -3px; }
      .scl-image-dialog {
        box-sizing: border-box;
        width: max-content;
        max-width: calc(100vw - 24px);
        max-height: calc(100dvh - 24px);
        padding: 10px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-primary, #26251e);
      }
      .scl-image-dialog::backdrop { background: rgba(20, 19, 16, .82); }
      .scl-image-dialog img {
        display: block;
        max-width: 100%;
        max-height: calc(100dvh - 88px);
        margin: 0 auto;
        object-fit: contain;
      }
      .scl-image-dialog-bar {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 7px;
        margin-bottom: 8px;
      }
      .scl-image-dialog-bar span { font-size: 11px; }
      .scl-preview-empty { padding: 30px; text-align: center; }
      .scl-preview-empty b {
        display: block;
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 9px;
        letter-spacing: .16em;
        color: var(--dsw-alias-brand-primary, #f54e00);
      }
      .scl-preview-empty p { margin: 8px 0 0; font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-looks {
        margin-top: 16px;
      }
      .scl-look-form {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      .scl-look-form label {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        font-size: 9.5px;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-look-form select {
        width: 100%;
        height: 28px;
        padding: 0 7px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-primary, #26251e);
        font: inherit;
        font-size: 11px;
      }
      .scl-look-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 8px;
        margin-top: 12px;
      }
      .scl-look-card {
        position: relative;
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-look-card img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
      .scl-look-card-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 5px;
        padding: 6px 7px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-look-delete {
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--dsw-alias-state-error-primary, #b23b2b);
        font: inherit;
        font-size: 9px;
        cursor: pointer;
      }
      .scl-look-delete:disabled { opacity: .45; cursor: not-allowed; }
      @media (max-width: 760px) {
        .scl-look-form { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .scl-toast {
        position: fixed;
        left: 50%;
        bottom: 24px;
        z-index: 80;
        transform: translateX(-50%);
        max-width: min(480px, calc(100vw - 32px));
        padding: 9px 13px;
        border: 1px solid var(--dsw-alias-border-l2, #d8d4c4);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-toast-bg, #26251e);
        color: var(--dsw-alias-toast-label, #fff);
        box-shadow: 0 10px 30px rgba(0,0,0,.2);
        font-size: 12px;
        line-height: 1.5;
      }
      @media (max-width: 760px) {
        .scl-workbench { grid-template-columns: 1fr; }
        .scl-template { min-height: 440px; }
      }
      @media (max-width: 620px) {
        .scl-shell { padding: 22px 18px 54px; }
        .scl-empty { display: block; }
      }
    `

    const TEMPLATE = `【基础信息】
名字：
性别：女
年龄：24
地域：东亚
身高：

【脸】
脸型：
眼睛：
眉毛：
鼻子：
嘴唇：
发型：
发色：
发质：
标志：

【妆容】
底妆：轻薄半哑光，保留毛孔和真实皮肤纹理
眉妆：自然毛流眉，低饱和
眼妆：低饱和大地色，干净层次
睫毛 / 眼线：自然纤长睫毛，细眼线
腮红：低饱和薄腮红
唇妆：玫瑰豆沙或裸粉，自然唇纹
美甲：裸粉色短甲，干净修整

【皮肤】
面部肤色：白皙自然
面部肤质：细腻，保留真实毛孔、绒毛和轻微肤色不均
身体肤色：
身体肤质：
光泽：自然柔光，不油光

【身体】
肩：
胸部：
腰：
胯：
腿：
手：
脚：

【气质】
性格：
核心主题：

【初始服装】
素色运动内衣 + 平角短裤
`

    const HAIR_LIBRARY = [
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

    const OUTFIT_LIBRARY = [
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

    const SHOE_LIBRARY = [
      { id: 'sneakers', name: '运动鞋', prompt: '白色复古运动鞋' },
      { id: 'ankle-boots', name: '短靴', prompt: '黑色系带短靴' },
      { id: 'long-boots', name: '长靴', prompt: '黑色机能长靴' },
      { id: 'mary-jane', name: '玛丽珍', prompt: '黑色玛丽珍鞋' },
      { id: 'loafers', name: '乐福鞋', prompt: '棕色乐福鞋' },
      { id: 'heels', name: '细高跟', prompt: '黑色细带高跟' },
      { id: 'sandals', name: '凉鞋', prompt: '棕色平底凉鞋' },
      { id: 'platform', name: '厚底鞋', prompt: '黑色厚底鞋' },
    ]

    const ACCESSORY_LIBRARY = [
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

    const POSE_LIBRARY = [
      { id: 'stand', name: '自然站立', prompt: '自然站立，重心均匀，双臂自然下垂' },
      { id: 's-curve', name: 'S形站姿', prompt: 'S形站姿，腰向一侧送出，肩膀放松' },
      { id: 'seated', name: '坐姿', prompt: '放松坐姿，双腿自然交叠' },
      { id: 'side-seated', name: '侧坐', prompt: '侧坐，身体转向一侧' },
      { id: 'crouch', name: '蹲姿', prompt: '低蹲，双手搭在膝上' },
      { id: 'lean', name: '前倾', prompt: '身体前倾，靠近镜头' },
      { id: 'walk', name: '行走', prompt: '向前行走，手臂自然摆动' },
      { id: 'glance', name: '回眸', prompt: '背对镜头，回头看向肩膀后方' },
    ]

    const ANGLE_LIBRARY = [
      { id: 'front', name: '正面', prompt: '正面机位' },
      { id: 'three-quarter', name: '斜45度', prompt: '斜45度机位' },
      { id: 'side', name: '侧面', prompt: '正侧面机位' },
      { id: 'high', name: '俯视', prompt: '轻微俯视机位' },
      { id: 'low', name: '仰视', prompt: '轻微仰视机位' },
    ]

    const EXPRESSION_LIBRARY = [
      { id: 'calm', name: '平静', prompt: '平静表情，眼神稳定' },
      { id: 'curious', name: '好奇', prompt: '好奇表情，头部微侧' },
      { id: 'smile', name: '微笑', prompt: '轻微微笑，眼神柔和' },
      { id: 'confident', name: '自信', prompt: '自信表情，直视镜头' },
      { id: 'surprised', name: '惊讶', prompt: '轻微惊讶，眼睛睁大' },
      { id: 'soft', name: '放松', prompt: '放松表情，嘴唇自然' },
    ]

    function defaultTemplate() {
      return TEMPLATE
    }

    function now() {
      return new Date().toISOString()
    }

    function uid(prefix) {
      return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9)
    }

    function parseField(template, label) {
      const match = new RegExp('^[ \\t]*' + label + '[ \\t]*[：:][ \\t]*(.*)$', 'm').exec(template || '')
      return match ? match[1].trim().split(/[\n【]/)[0].trim() : ''
    }

    function parseName(template) {
      const value = parseField(template, '名字')
      if (!value || /^(性别|年龄|地域|身高|【|初始)/.test(value)) return '未命名角色'
      return value
    }

    function legacyTemplate(raw) {
      const id = raw.identity || {}
      const outfit = raw.outfits?.[0] || {}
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

    function blankCharacter() {
      return {
        schemaVersion: 1,
        id: uid('char'),
        template: defaultTemplate(),
        imageRequirements: '',
        images: [],
        createdAt: now(),
        updatedAt: now(),
      }
    }

    function normalizeCharacter(raw) {
      const template = typeof raw?.template === 'string' && raw.template.trim()
        ? raw.template
        : legacyTemplate(raw || {})
      return {
        schemaVersion: 1,
        id: raw?.id || uid('char'),
        template,
        imageRequirements: typeof raw?.imageRequirements === 'string' ? raw.imageRequirements : '',
        images: Array.isArray(raw?.images) ? raw.images : [],
        createdAt: raw?.createdAt || now(),
        updatedAt: raw?.updatedAt || now(),
      }
    }

    function blankStore() {
      return { schemaVersion: 1, characters: [], settings: { locale: 'zh', selectedCharacterId: null } }
    }

    function loadStore() {
      try {
        const raw = localStorage.getItem(STORE_KEY)
        if (!raw) return blankStore()
        const parsed = JSON.parse(raw)
        return {
          ...blankStore(),
          ...parsed,
          characters: (parsed.characters || []).map(normalizeCharacter),
          settings: { ...blankStore().settings, ...(parsed.settings || {}) },
        }
      } catch (e) {
        return blankStore()
      }
    }

    function normalizeStore(value) {
      return {
        schemaVersion: 1,
        characters: (value?.characters || []).map(normalizeCharacter),
        settings: { ...blankStore().settings, ...(value?.settings || {}) },
      }
    }

    function libraryImageUrl(id) {
      return API + '/image/' + encodeURIComponent(id)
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
      const response = await fetch(libraryImageUrl(id), {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': blob.type || 'image/png' },
        body: blob,
      })
      if (!response.ok) throw new Error('图片保存失败（HTTP ' + response.status + '）')
      return response.json()
    }

    async function deleteLibraryImage(id) {
      const response = await fetch(libraryImageUrl(id), { method: 'DELETE', credentials: 'same-origin' })
      if (!response.ok && response.status !== 404) throw new Error('图片删除失败（HTTP ' + response.status + '）')
    }

    function openDb() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1)
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE, { keyPath: 'id' })
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
    }

    async function getImage(id) {
      const db = await openDb()
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readonly')
        const req = tx.objectStore(DB_STORE).get(id)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return record
    }

    function buildCardPrompt(character) {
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

    function findLibraryItem(list, id) {
      return list.find((item) => item.id === id) || null
    }

    function buildLookPrompt(character, selection) {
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

    async function copyText(text, notify) {
      try {
        await navigator.clipboard.writeText(text)
        notify('已复制角色卡提示词')
        return
      } catch (e) {}
      const area = document.createElement('textarea')
      try {
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        if (!document.execCommand('copy')) throw new Error('复制提示词失败')
        notify('已复制角色卡提示词')
      } catch (e) {
        notify('复制失败，请手动选择文本')
      } finally {
        area.remove()
      }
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

    async function copyImage(src, notify) {
      if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function') {
        notify('当前环境不支持复制图片')
        return
      }
      try {
        // Hand off the fetch promise while the click still grants clipboard access.
        const png = fetchClipboardPng(src)
        await Promise.all([
          png,
          Promise.resolve().then(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])),
        ])
        notify('已复制图片')
      } catch (error) {
        notify('复制图片失败，请重试')
      }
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
          h('span', { role: 'status' }, status),
          h(Btn, { onClick: () => copyImage(image.src, setStatus) }, '复制图片'),
          h(Btn, { onClick: () => dialog.current.close() }, '关闭'),
        ),
        h('img', { src: image.src, alt: image.alt }),
      )
    }

    function PlayIcon({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M5 3.5 12 8l-7 4.5v-9Z' }),
      )
    }

    function CopyIcon({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('rect', { x: 5, y: 5, width: 8, height: 8, rx: 1.5 }),
        h('path', { d: 'M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5' }),
      )
    }

    function IconBtn({ label, onClick, icon, disabled, variant }) {
      return h('button', {
        type: 'button',
        className: 'scl-icon-btn' + (variant ? ' ' + variant : ''),
        onClick,
        disabled,
        title: label,
        'aria-label': label,
      }, icon === 'copy' ? h(CopyIcon) : h(PlayIcon))
    }

    function Btn({ children, onClick, variant, disabled }) {
      return h('button', {
        type: 'button',
        className: 'scl-btn' + (variant ? ' ' + variant : ''),
        onClick,
        disabled,
      }, children)
    }

    function CharacterCard({ character, imageUrl, onOpen, onPreview }) {
      const name = parseName(character.template)
      return h('article', { className: 'scl-char-card' },
        h('div', { className: 'scl-char-cover' },
          imageUrl
            ? h(ImageTrigger, { src: imageUrl, alt: name + '初始角色卡', onPreview })
            : h('span', { className: 'scl-char-initial' }, name.slice(0, 1)),
        ),
        h('button', { className: 'scl-char-body', type: 'button', onClick: onOpen },
          h('strong', null, name),
          h('span', null, '打开角色'),
        ),
      )
    }

    function CharactersView({ characters, imageUrls, onNew, onOpen, onPreview }) {
      return h('div', null,
        h('div', { className: 'scl-page-head' },
          h('div', null,
            h('div', { className: 'scl-kicker' }, 'Character Lab'),
            h('h1', null, '角色'),
            h('p', null, characters.length ? characters.length + ' 个角色' : '从一张初始角色卡开始。'),
          ),
          h('div', { className: 'scl-actions' },
            h(Btn, { onClick: onNew, variant: 'primary' }, '新建角色'),
          ),
        ),
        characters.length
          ? h('div', { className: 'scl-char-grid' },
              ...characters.map((character) => {
                const card = (character.images || []).find((asset) => asset.role === 'card')
                return h(CharacterCard, {
                  key: character.id,
                  character,
                  imageUrl: card ? imageUrls[card.id] : null,
                  onOpen: () => onOpen(character.id),
                  onPreview,
                })
              }),
            )
          : h('div', { className: 'scl-empty' },
              h('div', null, h('h2', null, '还没有角色'), h('p', null, '新建角色，填模板，生成初始角色卡。')),
              h('div', { className: 'scl-actions' }, h(Btn, { onClick: onNew, variant: 'primary' }, '新建角色')),
            ),
      )
    }

    function LookComposer({ character, imageUrls, generating, onGenerate, onDelete, onPreview, notify }) {
      const [selection, setSelection] = useState({
        hair: 'keep',
        outfit: 'french',
        shoes: 'follow',
        accessory: 'none',
        pose: 'stand',
        angle: 'three-quarter',
        expression: 'calm',
      })
      const card = (character.images || []).find((asset) => asset.role === 'card')
      const looks = (character.images || []).filter((asset) => asset.role === 'look')
      const set = (key, value) => setSelection((prev) => ({ ...prev, [key]: value }))
      const outfitName = (findLibraryItem(OUTFIT_LIBRARY, selection.outfit) || {}).name || ''
      const poseName = (findLibraryItem(POSE_LIBRARY, selection.pose) || {}).name || ''
      return h('section', { className: 'scl-panel scl-looks' },
        h('div', { className: 'scl-panel-head' },
          h('div', null, h('h2', null, '衍生角色'), h('p', null, '基于初始角色卡，组合发型、服装、鞋、配饰、姿势和机位。')),
          h('div', { className: 'scl-actions' },
            h(IconBtn, { label: !card ? '先生成初始角色卡' : '组合生成日常角色图', onClick: () => card && onGenerate(selection), variant: 'primary', disabled: !card || generating }),
          ),
        ),
        !card
          ? h('p', { className: 'scl-preview-empty' }, h('p', null, '先生成初始角色卡，才能用角色卡作为参考图。'))
          : h('div', null,
              h('div', { className: 'scl-look-form' },
                h('label', null, '发型', h('select', { value: selection.hair, onChange: (e) => set('hair', e.target.value) },
                  h('option', { value: 'keep' }, '保持角色卡发型'),
                  ...HAIR_LIBRARY.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                )),
                h('label', null, '服装', h('select', { value: selection.outfit, onChange: (e) => set('outfit', e.target.value) },
                  ...OUTFIT_LIBRARY.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                )),
                h('label', null, '鞋履', h('select', { value: selection.shoes, onChange: (e) => set('shoes', e.target.value) },
                  h('option', { value: 'follow' }, '跟随服装'),
                  ...SHOE_LIBRARY.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                )),
                h('label', null, '配饰', h('select', { value: selection.accessory, onChange: (e) => set('accessory', e.target.value) },
                  ...ACCESSORY_LIBRARY.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                )),
                h('label', null, '姿势', h('select', { value: selection.pose, onChange: (e) => set('pose', e.target.value) },
                  ...POSE_LIBRARY.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                )),
                h('label', null, '机位', h('select', { value: selection.angle, onChange: (e) => set('angle', e.target.value) },
                  ...ANGLE_LIBRARY.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                )),
                h('label', null, '表情', h('select', { value: selection.expression, onChange: (e) => set('expression', e.target.value) },
                  ...EXPRESSION_LIBRARY.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                )),
              ),
              looks.length
                ? h('div', { className: 'scl-look-grid' },
                    ...looks.map((asset) => h('figure', { className: 'scl-look-card', key: asset.id },
                      imageUrls[asset.id] ? h(ImageTrigger, { src: imageUrls[asset.id], alt: '日常角色图', onPreview }) : null,
                      h('div', { className: 'scl-look-card-bar' },
                        h('span', null, (asset.look && asset.look.outfitName) || outfitName || '日常'),
                        h('div', { className: 'scl-actions' },
                          imageUrls[asset.id] && h(IconBtn, { label: '复制图片', icon: 'copy', onClick: () => copyImage(imageUrls[asset.id], notify) }),
                          h('button', { className: 'scl-look-delete', type: 'button', disabled: generating, onClick: () => onDelete(asset.id) }, '删除'),
                        ),
                      ),
                    )),
                  )
                : h('p', { className: 'scl-panel-head', style: { marginTop: '10px', display: 'block' } }, '还没有衍生图。选一组库，点右上角生成。'),
            ),
      )
    }

    function Editor({ character, imageUrls, filling, generating, generatingLook, onTemplate, onRequirements, onFill, onGenerate, onGenerateLook, onDeleteLook, onCopy, onBack, onDelete, onPreview, notify }) {
      const name = parseName(character.template)
      const card = (character.images || []).find((asset) => asset.role === 'card')
      const cardUrl = card && imageUrls[card.id]
      return h('div', null,
        h('div', { className: 'scl-editor-head' },
          h('div', null,
            h('button', { type: 'button', className: 'scl-back', onClick: onBack }, '← 返回角色库'),
            h('h1', null, name),
            h('p', { className: 'scl-editor-meta' }, '初始角色卡'),
          ),
          h('div', { className: 'scl-editor-actions' },
            h(Btn, { onClick: onDelete, disabled: filling || generating || generatingLook }, '删除'),
          ),
        ),
        h('div', { className: 'scl-workbench' },
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('h2', { className: 'scl-panel-title' }, '角色模板'),
              h('div', { className: 'scl-actions' },
                h(IconBtn, { label: '复制角色卡提示词', onClick: onCopy, icon: 'copy' }),
                h(Btn, { onClick: onFill, disabled: filling || generating }, filling ? 'Codex 补全中…' : 'Codex 补全'),
              ),
            ),
            h('textarea', {
              className: 'scl-template',
              'aria-label': '角色模板',
              value: character.template,
              onChange: (e) => onTemplate(e.target.value),
              spellCheck: false,
              disabled: filling || generating,
            }),
            h('label', { className: 'scl-requirements' }, '补充生图要求（选填）',
              h('textarea', {
                className: 'scl-template scl-requirements-input',
                value: character.imageRequirements,
                onChange: (e) => onRequirements(e.target.value),
                placeholder: '例如：让肖像的光线更柔和，运动装使用深蓝色。',
                disabled: generating,
              }),
            ),
          ),
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('h2', { className: 'scl-panel-title' }, '初始角色卡'),
              h('div', { className: 'scl-actions' },
                cardUrl && h(IconBtn, { label: '复制图片', icon: 'copy', onClick: () => copyImage(cardUrl, notify) }),
                h(Btn, { onClick: onGenerate, variant: 'primary', disabled: generating || generatingLook || filling }, generating ? 'Codex 生成中…' : 'Codex 生成角色卡'),
              ),
            ),
            cardUrl
              ? h('div', { className: 'scl-preview' }, h(ImageTrigger, { src: cardUrl, alt: name + '初始角色卡', onPreview }))
              : h('div', { className: 'scl-preview' },
                  h('div', { className: 'scl-preview-empty' },
                    h('b', null, 'CHARACTER CREATION'),
                    h('p', null, '点右上角生成角色卡。'),
                  ),
                ),
          ),
        ),
        h(LookComposer, {
          character,
          imageUrls,
          generating: generatingLook || generating,
          onGenerate: onGenerateLook,
          onDelete: onDeleteLook,
          onPreview,
          notify,
        }),
      )
    }

    function LabPage() {
      const [store, setStore] = useState(null)
      const [loaded, setLoaded] = useState(false)
      const [loadError, setLoadError] = useState('')
      const [view, setView] = useState('characters')
      const [selectedId, setSelectedId] = useState(null)
      const [imageUrls, setImageUrls] = useState({})
      const [previewImage, setPreviewImage] = useState(null)
      const [toast, setToast] = useState('')
      const [filling, setFilling] = useState(false)
      const [generating, setGenerating] = useState(false)
      const [generatingLook, setGeneratingLook] = useState(false)
      const toastTimer = useRef(null)
      const notify = (text, duration = 2600) => {
        setToast(text)
        clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(() => setToast(''), duration)
      }
      const selected = store ? store.characters.find((c) => c.id === selectedId) || null : null

      useEffect(() => {
        let alive = true
        ;(async () => {
          try {
            const data = await fetchLibrary()
            let next = normalizeStore(data)
            if (!data.exists) {
              const legacy = loadStore()
              if (legacy.characters.length) {
                await putLibrary(legacy)
                for (const character of legacy.characters) {
                  for (const asset of character.images || []) {
                    try {
                      const record = await getImage(asset.id)
                      if (record?.blob) await putLibraryImage(asset.id, record.blob)
                    } catch (e) {}
                  }
                }
                next = legacy
              }
            }
            if (!alive) return
            const urls = {}
            for (const character of next.characters) {
              for (const asset of character.images || []) urls[asset.id] = libraryImageUrl(asset.id)
            }
            setStore(next)
            setImageUrls(urls)
            setLoaded(true)
          } catch (e) {
            if (alive) {
              setLoadError(e.message || '无法读取本地库')
              setLoaded(true)
            }
          }
        })()
        return () => { alive = false }
      }, [])

      useEffect(() => {
        if (!loaded || !store) return
        const timer = setTimeout(async () => {
          try { await putLibrary(store) } catch (e) { notify('本地库保存失败：' + (e.message || '未知错误'), 5000) }
        }, 400)
        return () => clearTimeout(timer)
      }, [store, loaded])

      const updateCharacter = (id, patch) => {
        setStore((prev) => ({
          ...prev,
          characters: prev.characters.map((c) => c.id === id ? { ...c, ...patch, updatedAt: now() } : c),
        }))
      }

      const createCharacter = () => {
        const character = blankCharacter()
        setStore((prev) => ({ ...prev, characters: [character, ...prev.characters], settings: { ...prev.settings, selectedCharacterId: character.id } }))
        setSelectedId(character.id)
        setView('editor')
      }

      const openCharacter = (id) => { setSelectedId(id); setView('editor') }

      const fillTemplate = async () => {
        if (!selected) return
        setFilling(true)
        notify('Codex 正在补全模板…', 5000)
        try {
          const response = await fetch(API + '/template/fill', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ template: selected.template }),
          })
          if (!response.ok) {
            let message = '模板补全失败（HTTP ' + response.status + '）'
            try {
              const data = await response.json()
              if (data?.error?.message) message = data.error.message
              if (data?.error?.detail) message += '：' + String(data.error.detail).slice(-400)
            } catch (e) {}
            throw new Error(message)
          }
          const data = await response.json()
          updateCharacter(selected.id, { template: data.template })
          notify('模板已补全')
        } catch (e) {
          notify('补全失败：' + (e.message || '未知错误'), 5000)
        } finally {
          setFilling(false)
        }
      }

      const generateCard = async () => {
        if (!selected) return
        const prompt = buildCardPrompt(selected)
        setGenerating(true)
        notify('Codex 正在生成初始角色卡…', 6000)
        try {
          const response = await fetch(API + '/generate', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'image/png, application/json' },
            body: JSON.stringify({ prompt }),
          })
          if (!response.ok) {
            let message = 'Codex 生成失败（HTTP ' + response.status + '）'
            try {
              const data = await response.json()
              if (data?.error?.message) message = data.error.message
              if (data?.error?.detail) {
                console.error('Codex generation detail:', data.error.detail)
                message += '：' + String(data.error.detail).slice(-500)
              }
            } catch (e) {}
            throw new Error(message)
          }
          const blob = await response.blob()
          const bitmap = await createImageBitmap(blob)
          const oldCards = (selected.images || []).filter((asset) => asset.role === 'card')
          const asset = {
            id: uid('img'),
            role: 'card',
            name: 'character-card-' + Date.now() + '.png',
            mime: blob.type || 'image/png',
            width: bitmap.width,
            height: bitmap.height,
            createdAt: now(),
            source: 'generated',
            prompt,
          }
          if (bitmap.close) bitmap.close()
          await putLibraryImage(asset.id, blob)
          setImageUrls((prev) => {
            const next = { ...prev, [asset.id]: libraryImageUrl(asset.id) }
            for (const old of oldCards) delete next[old.id]
            return next
          })
          updateCharacter(selected.id, { images: [...(selected.images || []).filter((image) => image.role !== 'card'), asset] })
          for (const old of oldCards) {
            try { await deleteLibraryImage(old.id) } catch (e) {}
          }
          notify('角色卡已生成')
        } catch (e) {
          notify('生成失败：' + (e.message || '未知错误'), 5000)
        } finally {
          setGenerating(false)
        }
      }

      const generateLook = async (selection) => {
        if (!selected) return
        const card = (selected.images || []).find((asset) => asset.role === 'card')
        if (!card) { notify('先生成初始角色卡'); return }
        const prompt = buildLookPrompt(selected, selection)
        setGeneratingLook(true)
        notify('Codex 正在组合日常角色图…', 6000)
        try {
          const response = await fetch(API + '/generate', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'image/png, application/json' },
            body: JSON.stringify({ prompt, referenceImageId: card.id }),
          })
          if (!response.ok) {
            let message = '角色图生成失败（HTTP ' + response.status + '）'
            try {
              const data = await response.json()
              if (data?.error?.message) message = data.error.message
              if (data?.error?.detail) message += '：' + String(data.error.detail).slice(-500)
            } catch (e) {}
            throw new Error(message)
          }
          const blob = await response.blob()
          const bitmap = await createImageBitmap(blob)
          const outfit = findLibraryItem(OUTFIT_LIBRARY, selection.outfit)
          const pose = findLibraryItem(POSE_LIBRARY, selection.pose)
          const asset = {
            id: uid('img'),
            role: 'look',
            name: 'look-' + Date.now() + '.png',
            mime: blob.type || 'image/png',
            width: bitmap.width,
            height: bitmap.height,
            createdAt: now(),
            source: 'generated',
            prompt,
            look: { ...selection, outfitName: outfit?.name || '', poseName: pose?.name || '' },
          }
          if (bitmap.close) bitmap.close()
          await putLibraryImage(asset.id, blob)
          setImageUrls((prev) => ({ ...prev, [asset.id]: libraryImageUrl(asset.id) }))
          updateCharacter(selected.id, { images: [...(selected.images || []), asset] })
          notify('日常角色图已生成')
        } catch (e) {
          notify('生成失败：' + (e.message || '未知错误'), 5000)
        } finally {
          setGeneratingLook(false)
        }
      }

      const deleteLook = async (assetId) => {
        if (!selected) return
        setImageUrls((prev) => { const next = { ...prev }; delete next[assetId]; return next })
        updateCharacter(selected.id, { images: (selected.images || []).filter((image) => image.id !== assetId) })
        try { await deleteLibraryImage(assetId) } catch (e) {}
        notify('日常角色图已删除')
      }

      const deleteCharacter = async () => {
        if (!selected) return
        if (!window.confirm('删除「' + parseName(selected.template) + '」？')) return
        const character = selected
        setStore((prev) => ({ ...prev, characters: prev.characters.filter((c) => c.id !== character.id) }))
        setSelectedId(null)
        setView('characters')
        for (const asset of character.images || []) {
          try { await deleteLibraryImage(asset.id) } catch (e) {}
        }
        notify('角色已删除')
      }

      if (!loaded) {
        return h('div', { className: 'scl-root' }, h('style', null, CSS), h('div', { className: 'scl-shell' },
          h('div', { className: 'scl-empty' }, h('div', null, h('h2', null, '正在读取本地库'), h('p', null, '~/Documents/character-lab'))),
        ))
      }
      if (loadError) {
        return h('div', { className: 'scl-root' }, h('style', null, CSS), h('div', { className: 'scl-shell' },
          h('div', { className: 'scl-empty' }, h('div', null, h('h2', null, '本地库读取失败'), h('p', null, loadError)),
            h('div', { className: 'scl-actions' }, h(Btn, { onClick: () => window.location.reload(), variant: 'primary' }, '重试'))),
        ))
      }

      return h('div', { className: 'scl-root' },
        h('style', null, CSS),
        h('div', { className: 'scl-shell' },
          h('header', { className: 'scl-topbar' },
            h('div', { className: 'scl-brand' }, h('b', null, 'SleepyZone'), ' / Character Lab'),
            h('span', { className: 'scl-brand' }, store.characters.length + ' CHARACTERS'),
          ),
          view === 'characters' && h(CharactersView, {
            characters: store.characters,
            imageUrls,
            onNew: createCharacter,
            onOpen: openCharacter,
            onPreview: setPreviewImage,
          }),
          view === 'editor' && selected && h(Editor, {
            key: selected.id,
            character: selected,
            imageUrls,
            filling,
            generating,
            generatingLook,
            onTemplate: (template) => updateCharacter(selected.id, { template }),
            onRequirements: (imageRequirements) => updateCharacter(selected.id, { imageRequirements }),
            onFill: fillTemplate,
            onGenerate: generateCard,
            onGenerateLook: generateLook,
            onDeleteLook: deleteLook,
            onCopy: () => copyText(buildCardPrompt(selected), notify),
            onBack: () => setView('characters'),
            onDelete: deleteCharacter,
            onPreview: setPreviewImage,
            notify,
          }),
        ),
        previewImage && h(ImageDialog, { image: previewImage, onClose: () => setPreviewImage(null) }),
        toast ? h('div', { className: 'scl-toast' }, toast) : null,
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

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'character-lab: locale')
        const t = ctx.locale.bind(NS)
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
          }, LabPage)
        })
      },
    }
  },
})
