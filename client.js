window.__ModuleLoader__.load({
  id: '@local/sleepy-character-lab',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const NS = 'characterLab'
    const PANEL_ID = 'character-lab'
    const API = '/plugin/sleepy-character-lab/api'
    const MAX_REFERENCE_BYTES = 20 * 1024 * 1024
    const MAX_CARDS = 12
    let prompts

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
        max-width: 1240px;
        margin: 0 auto;
        padding: 26px clamp(20px, 4.5vw, 56px) 64px;
      }
      .scl-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 14px;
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
      .scl-page-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 18px;
        padding: 26px 0 20px;
        flex-wrap: wrap;
      }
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
      .scl-page-head h1 {
        margin: 8px 0 0;
        font-size: clamp(30px, 3.6vw, 38px);
        letter-spacing: -.04em;
        font-weight: 600;
      }
      .scl-page-head p {
        margin: 6px 0 0;
        font-size: 12.5px;
        line-height: 1.6;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-workbench {
        display: grid;
        grid-template-columns: minmax(0, 400px) minmax(0, 1fr);
        gap: 14px;
        align-items: start;
      }
      .scl-col {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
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
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 10px;
      }
      .scl-panel-head h2 { margin: 0; font-size: 14px; font-weight: 600; }
      .scl-panel-head p {
        margin: 4px 0 0;
        font-size: 10.5px;
        line-height: 1.55;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-panel-head > .scl-actions { justify-content: flex-end; }
      .scl-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
      .scl-badge {
        flex: none;
        padding: 2px 7px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: 999px;
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 9px;
        letter-spacing: .08em;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-badge.required {
        border-color: var(--dsw-alias-brand-primary, #f54e00);
        color: var(--dsw-alias-brand-primary, #f54e00);
      }
      .scl-drop {
        display: grid;
        place-items: center;
        gap: 5px;
        width: 100%;
        min-height: 190px;
        padding: 20px;
        border: 1px dashed var(--dsw-alias-border-l2, #d8d4c4);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        color: var(--dsw-alias-label-tertiary, #807d72);
        font: inherit;
        text-align: center;
        cursor: pointer;
      }
      .scl-drop:hover, .scl-drop.dragging {
        border-color: var(--dsw-alias-brand-primary, #f54e00);
        color: var(--dsw-alias-label-secondary, #5a5852);
      }
      .scl-drop:disabled { opacity: .55; cursor: not-allowed; }
      .scl-drop strong { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #26251e); }
      .scl-drop span { font-size: 11px; }
      .scl-drop .scl-drop-meta {
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 8.5px;
        letter-spacing: .08em;
      }
      .scl-ref {
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-ref .scl-image-trigger {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 220px;
      }
      .scl-ref img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; }
      .scl-ref-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px;
        border-top: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-hint {
        margin: 8px 0 0;
        font-size: 10.5px;
        line-height: 1.6;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-fields {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .scl-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
        font-size: 10px;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-field-wide { grid-column: 1 / -1; }
      .scl-field input, .scl-field textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 7px 8px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        color: var(--dsw-alias-label-primary, #26251e);
        font: inherit;
        font-size: 12px;
        outline: none;
      }
      .scl-field input { height: 30px; }
      .scl-field textarea { min-height: 62px; line-height: 1.6; resize: vertical; }
      .scl-field input:focus, .scl-field textarea:focus {
        border-color: var(--dsw-alias-border-selected, #807d72);
      }
      .scl-field input:disabled, .scl-field textarea:disabled { opacity: .6; }
      .scl-generate {
        width: 100%;
        height: 38px;
        margin-top: 12px;
        border: 1px solid var(--dsw-alias-button-primary-fill, #26251e);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-button-primary-fill, #26251e);
        color: var(--dsw-alias-label-on-color, #fff);
        font: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .scl-generate:disabled { opacity: .45; cursor: not-allowed; }
      .scl-generate.scl-generate-inline {
        width: auto;
        height: 28px;
        margin: 0;
        padding: 0 12px;
        border-radius: var(--dsw-radius-sm, 6px);
        font-size: 11px;
      }
      .scl-preview {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 380px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        overflow: hidden;
      }
      .scl-preview img { display: block; width: 100%; height: auto; }
      .scl-preview-empty { padding: 30px; text-align: center; }
      .scl-preview-empty b {
        display: block;
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 9px;
        letter-spacing: .16em;
        color: var(--dsw-alias-brand-primary, #f54e00);
      }
      .scl-preview-empty p {
        margin: 8px 0 0;
        font-size: 11px;
        line-height: 1.6;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-history { margin-top: 14px; }
      .scl-history-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 8px;
      }
      .scl-history-head h2 { margin: 0; font-size: 12px; font-weight: 600; }
      .scl-history-head span {
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 9px;
        letter-spacing: .1em;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-history-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
        gap: 8px;
      }
      .scl-history-item {
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-history-item.active { border-color: var(--dsw-alias-brand-primary, #f54e00); }
      .scl-history-thumb {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        cursor: pointer;
      }
      .scl-history-thumb img {
        display: block;
        width: 100%;
        aspect-ratio: 4 / 3;
        object-fit: cover;
      }
      .scl-history-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 5px;
        padding: 5px 6px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-history-meta span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .scl-history-delete {
        flex: none;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--dsw-alias-state-error-primary, #b23b2b);
        font: inherit;
        font-size: 9px;
        cursor: pointer;
      }
      .scl-history-delete:disabled { opacity: .45; cursor: not-allowed; }
      .scl-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 28px;
        padding: 0 10px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-primary, #26251e);
        font: inherit;
        font-size: 11px;
        white-space: nowrap;
        cursor: pointer;
      }
      .scl-btn:hover { background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-btn:disabled { opacity: .45; cursor: not-allowed; }
      .scl-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-secondary, #5a5852);
        cursor: pointer;
      }
      .scl-icon-btn:hover { background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-icon-btn:disabled { opacity: .45; cursor: not-allowed; }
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
      .scl-toast {
        position: fixed;
        left: 50%;
        bottom: 24px;
        z-index: 80;
        transform: translateX(-50%);
        max-width: min(520px, calc(100vw - 32px));
        padding: 9px 13px;
        border: 1px solid var(--dsw-alias-border-l2, #d8d4c4);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-toast-bg, #26251e);
        color: var(--dsw-alias-toast-label, #fff);
        box-shadow: 0 10px 30px rgba(0,0,0,.2);
        font-size: 12px;
        line-height: 1.5;
      }
      @media (max-width: 820px) {
        .scl-workbench { grid-template-columns: 1fr; }
        .scl-preview { min-height: 300px; }
      }
      @media (max-width: 620px) {
        .scl-shell { padding: 22px 18px 54px; }
        .scl-fields { grid-template-columns: 1fr; }
        .scl-empty { display: block; }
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
      return new Intl.DateTimeFormat('zh-CN', {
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

    function normalizeStore(value) {
      const profile = { ...prompts.blankProfile() }
      const source = value?.draft?.profile
      if (source && typeof source === 'object') {
        for (const key of Object.keys(profile)) {
          if (typeof source[key] === 'string') profile[key] = source[key]
        }
      }
      const cards = Array.isArray(value?.cards)
        ? value.cards.filter((card) => card && typeof card.imageId === 'string')
        : []
      return {
        schemaVersion: 2,
        draft: {
          profile,
          notes: typeof value?.draft?.notes === 'string' ? value.draft.notes : '',
          referenceImageId: typeof value?.draft?.referenceImageId === 'string' ? value.draft.referenceImageId : null,
        },
        cards,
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

    function downloadImage(src, filename) {
      const anchor = document.createElement('a')
      anchor.href = src
      anchor.download = filename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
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

    function CopyIcon({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('rect', { x: 5, y: 5, width: 8, height: 8, rx: 1.5 }),
        h('path', { d: 'M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5' }),
      )
    }

    function DownloadIcon({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M8 2.5v7' }),
        h('path', { d: 'm4.8 6.6 3.2 3.2 3.2-3.2' }),
        h('path', { d: 'M2.5 12.5h11' }),
      )
    }

    function IconBtn({ label, onClick, icon, disabled }) {
      return h('button', {
        type: 'button',
        className: 'scl-icon-btn',
        onClick,
        disabled,
        title: label,
        'aria-label': label,
      }, icon === 'copy' ? h(CopyIcon) : h(DownloadIcon))
    }

    function Btn({ children, onClick, disabled }) {
      return h('button', {
        type: 'button',
        className: 'scl-btn',
        onClick,
        disabled,
      }, children)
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

    function LabPage() {
      const [store, setStore] = useState(null)
      const [loaded, setLoaded] = useState(false)
      const [loadError, setLoadError] = useState('')
      const [activeCardId, setActiveCardId] = useState(null)
      const [previewImage, setPreviewImage] = useState(null)
      const [toast, setToast] = useState('')
      const [saveState, setSaveState] = useState('saved')
      const [uploading, setUploading] = useState(false)
      const [generating, setGenerating] = useState(false)
      const [dragging, setDragging] = useState(false)
      const toastTimer = useRef(null)
      const fileInput = useRef(null)

      const notify = (text, duration = 3200) => {
        setToast(text)
        clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(() => setToast(''), duration)
      }

      useEffect(() => {
        let alive = true
        ;(async () => {
          try {
            const [data, promptModule] = await Promise.all([
              fetchLibrary(),
              import(API + '/prompts.js'),
            ])
            if (!alive) return
            prompts = promptModule
            const next = normalizeStore(data)
            setStore(next)
            setActiveCardId(next.cards[0]?.id || null)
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
          setSaveState('saving')
          try {
            await putLibrary(store)
            setSaveState('saved')
          } catch (e) {
            setSaveState('error')
            notify('本地库保存失败：' + (e.message || '未知错误'), 5000)
          }
        }, 500)
        return () => clearTimeout(timer)
      }, [store, loaded])

      if (!loaded) {
        return h('div', { className: 'scl-root' }, h('style', null, CSS), h('div', { className: 'scl-shell' },
          h('div', { className: 'scl-empty' }, h('div', null, h('h2', null, '正在读取本地库'), h('p', null, '~/Documents/character-lab'))),
        ))
      }
      if (loadError) {
        return h('div', { className: 'scl-root' }, h('style', null, CSS), h('div', { className: 'scl-shell' },
          h('div', { className: 'scl-empty' }, h('div', null, h('h2', null, '本地库读取失败'), h('p', null, loadError)),
            h('div', { className: 'scl-actions' }, h(Btn, { onClick: () => window.location.reload() }, '重试'))),
        ))
      }

      const draft = store.draft
      const profile = draft.profile
      const referenceId = draft.referenceImageId
      const cards = store.cards
      const activeCard = cards.find((card) => card.id === activeCardId) || cards[0] || null
      const busy = generating || uploading
      const activeName = activeCard?.profile?.name || '未命名'

      const setProfile = (key, value) => {
        setStore((prev) => ({
          ...prev,
          draft: { ...prev.draft, profile: { ...prev.draft.profile, [key]: value } },
        }))
      }

      const setNotes = (notes) => {
        setStore((prev) => ({ ...prev, draft: { ...prev.draft, notes } }))
      }

      const acceptFile = async (file) => {
        if (!file || busy) return
        const looksLikeImage = /^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name || '')
        if (!looksLikeImage) {
          notify('请选择 PNG、JPG 或 WebP 图片')
          return
        }
        if (file.size > MAX_REFERENCE_BYTES) {
          notify('参考图不能超过 20 MB')
          return
        }
        setUploading(true)
        try {
          const imageId = uid('img')
          await putLibraryImage(imageId, file)
          const previous = referenceId
          setStore((prev) => ({
            ...prev,
            draft: { ...prev.draft, referenceImageId: imageId },
          }))
          if (previous && previous !== imageId) deleteLibraryImage(previous).catch(() => {})
          notify('参考图已上传')
        } catch (e) {
          notify('参考图上传失败：' + (e.message || '未知错误'), 5000)
        } finally {
          setUploading(false)
        }
      }

      const removeReference = async () => {
        if (!referenceId || busy) return
        const previous = referenceId
        setStore((prev) => ({ ...prev, draft: { ...prev.draft, referenceImageId: null } }))
        try { await deleteLibraryImage(previous) } catch (e) {}
        notify('参考图已移除')
      }

      const generate = async () => {
        if (!referenceId) {
          notify('请先上传参考图')
          return
        }
        if (busy) return
        const ageMatch = /(\d+)/.exec(profile.age || '')
        if (ageMatch && Number(ageMatch[1]) < 18) {
          notify('仅支持生成成年角色')
          return
        }
        const prompt = prompts.buildCardPrompt(profile, draft.notes)
        setGenerating(true)
        notify('Codex 正在生成角色卡…', 8000)
        try {
          const response = await fetch(API + '/generate', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'image/png, image/jpeg, image/webp, application/json' },
            body: JSON.stringify({ prompt, referenceImageId: referenceId }),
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
          const card = {
            id: uid('card'),
            imageId,
            prompt,
            profile: { ...profile },
            referenceImageId: referenceId,
            width,
            height,
            createdAt: now(),
          }
          const nextCards = [card, ...cards]
          const kept = nextCards.slice(0, MAX_CARDS)
          const dropped = nextCards.slice(MAX_CARDS)
          setStore((prev) => ({ ...prev, cards: kept }))
          setActiveCardId(card.id)
          for (const old of dropped) deleteLibraryImage(old.imageId).catch(() => {})
          notify('角色卡已生成', 4200)
        } catch (e) {
          notify('生成失败：' + (e.message || '未知错误'), 6000)
        } finally {
          setGenerating(false)
        }
      }

      const deleteCard = async (card) => {
        if (generating) return
        if (!window.confirm('删除这张角色卡？')) return
        setStore((prev) => ({ ...prev, cards: prev.cards.filter((item) => item.id !== card.id) }))
        if (activeCardId === card.id) setActiveCardId(null)
        try { await deleteLibraryImage(card.imageId) } catch (e) {}
        notify('角色卡已删除')
      }

      const downloadCard = () => {
        if (!activeCard) return
        const safeName = (activeCard.profile?.name || 'character-card').replace(/[\\/:*?"<>|\s]+/g, '-')
        downloadImage(imageUrl(activeCard.imageId), safeName + '-character-card.png')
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
          acceptFile(e.dataTransfer?.files?.[0])
        },
      },
        h('strong', null, uploading ? '参考图上传中…' : '上传参考图'),
        h('span', null, '拖入图片，或点击选择'),
        h('span', { className: 'scl-drop-meta' }, 'PNG / JPG / WebP · 20 MB 内'),
      )

      return h('div', { className: 'scl-root' },
        h('style', null, CSS),
        h('div', { className: 'scl-shell' },
          h('header', { className: 'scl-topbar' },
            h('div', { className: 'scl-brand' }, h('b', null, 'SleepyZone'), ' / Character Lab'),
            h('span', { className: 'scl-brand' },
              (saveState === 'error' ? '保存失败' : saveState === 'saving' ? '保存中…' : '已保存') + ' · ' + cards.length + ' CARDS',
            ),
          ),
          h('div', { className: 'scl-page-head' },
            h('div', null,
              h('div', { className: 'scl-kicker' }, 'Character Lab'),
              h('h1', null, '角色卡'),
              h('p', null, '一张参考图，几条设定，生成可复用的初始角色卡。'),
            ),
          ),
          h('div', { className: 'scl-workbench' },
            h('div', { className: 'scl-col' },
              h('section', { className: 'scl-panel' },
                h('div', { className: 'scl-panel-head' },
                  h('div', null,
                    h('h2', null, '参考图'),
                    h('p', null, '生成时以参考图的脸、发型、肤色和体型为准。'),
                  ),
                  h('span', { className: 'scl-badge required' }, '必填'),
                ),
                referenceId
                  ? h('div', { className: 'scl-ref' },
                      h(ImageTrigger, {
                        src: imageUrl(referenceId),
                        alt: '参考图',
                        onPreview: setPreviewImage,
                      }),
                      h('div', { className: 'scl-ref-bar' },
                        h(Btn, { onClick: () => fileInput.current?.click(), disabled: busy }, uploading ? '上传中…' : '更换'),
                        h(Btn, { onClick: removeReference, disabled: busy }, '移除'),
                      ),
                    )
                  : dropZone,
                h('input', {
                  ref: fileInput,
                  type: 'file',
                  accept: 'image/png,image/jpeg,image/webp',
                  style: { display: 'none' },
                  onChange: (e) => {
                    acceptFile(e.target.files?.[0])
                    e.target.value = ''
                  },
                }),
                h('p', { className: 'scl-hint' }, '仅支持成年角色；请使用你有权使用的参考图。卡内会统一换成素色运动内衣，背景、姿势和服装不会被复制。'),
              ),
              h('section', { className: 'scl-panel' },
                h('div', { className: 'scl-panel-head' },
                  h('div', null,
                    h('h2', null, '基本信息'),
                    h('p', null, '都可以不填；生成时以参考图为准。'),
                  ),
                  h('span', { className: 'scl-badge' }, '选填'),
                ),
                h('div', { className: 'scl-fields' },
                  ...prompts.PROFILE_FIELDS.map((field) => h(Field, {
                    key: field.key,
                    field,
                    value: profile[field.key] || '',
                    disabled: generating,
                    onChange: (value) => setProfile(field.key, value),
                  })),
                  h('label', { className: 'scl-field scl-field-wide' },
                    h('span', null, '补充要求'),
                    h('textarea', {
                      value: draft.notes,
                      placeholder: '例如：保留参考图的短发；职业感更强；不要戴饰品。',
                      spellCheck: false,
                      disabled: generating,
                      onChange: (e) => setNotes(e.target.value),
                    }),
                  ),
                ),
              ),
            ),
            h('div', { className: 'scl-col' },
              h('section', { className: 'scl-panel' },
                h('div', { className: 'scl-panel-head' },
                  h('div', null,
                    h('h2', null, '角色卡'),
                    h('p', null, activeCard ? activeName + ' · ' + formatTime(activeCard.createdAt) : '生成后可复制或下载。'),
                  ),
                  h('div', { className: 'scl-actions' },
                    h('button', {
                      type: 'button',
                      className: 'scl-generate scl-generate-inline',
                      disabled: generating || uploading || !referenceId,
                      onClick: generate,
                    }, generating ? '生成中…' : '生成角色卡'),
                    h(IconBtn, {
                      label: '复制图片',
                      icon: 'copy',
                      disabled: !activeCard || generating,
                      onClick: () => activeCard && copyImage(imageUrl(activeCard.imageId), notify),
                    }),
                    h(IconBtn, {
                      label: '下载图片',
                      icon: 'download',
                      disabled: !activeCard || generating,
                      onClick: downloadCard,
                    }),
                  ),
                ),
                h('div', { className: 'scl-preview' },
                  generating
                    ? h('div', { className: 'scl-preview-empty' },
                        h('b', null, 'GENERATING'),
                        h('p', null, 'Codex 正在生成角色卡…'),
                        h('p', null, '通常需要 30–90 秒，请不要关闭页面。'),
                      )
                    : activeCard
                      ? h(ImageTrigger, {
                          src: imageUrl(activeCard.imageId),
                          alt: activeName + '角色卡',
                          onPreview: setPreviewImage,
                        })
                      : h('div', { className: 'scl-preview-empty' },
                          h('b', null, 'CHARACTER CARD'),
                          h('p', null, referenceId ? '点「生成角色卡」开始。' : '先上传一张参考图。'),
                        ),
                ),
                h('p', { className: 'scl-hint' },
                  !referenceId
                    ? '生成前需要一张参考图。'
                    : generating
                      ? '正在生成，通常需要 30–90 秒。'
                      : '通常需要 30–90 秒；生成时请保持页面打开。',
                ),
              ),
              cards.length
                ? h('section', { className: 'scl-history' },
                    h('div', { className: 'scl-history-head' },
                      h('h2', null, '最近生成'),
                      h('span', null, cards.length + ' 张'),
                    ),
                    h('div', { className: 'scl-history-grid' },
                      ...cards.map((card) => h('div', {
                        key: card.id,
                        className: 'scl-history-item' + (activeCard?.id === card.id ? ' active' : ''),
                      },
                        h('button', {
                          type: 'button',
                          className: 'scl-history-thumb',
                          title: '查看这张角色卡',
                          onClick: () => setActiveCardId(card.id),
                        }, h('img', {
                          src: imageUrl(card.imageId),
                          alt: (card.profile?.name || '未命名') + '角色卡',
                        })),
                        h('div', { className: 'scl-history-meta' },
                          h('span', null, card.profile?.name || '未命名'),
                          h('button', {
                            type: 'button',
                            className: 'scl-history-delete',
                            disabled: generating,
                            onClick: () => deleteCard(card),
                          }, '删除'),
                        ),
                      )),
                    ),
                  )
                : null,
            ),
          ),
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
