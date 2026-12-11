window.__ModuleLoader__.load({
  id: '@local/sleepy-character-lab',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const NS = 'characterLab'
    const CLIENT_VERSION = '2.9.3'
    const PANEL_ID = 'character-lab'
    const API = '/plugin/sleepy-character-lab/api'
    const MAX_REFERENCE_IMAGES = 6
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

    const COPY = {
      zh: { panel: '角色工坊' },
      en: { panel: 'Character Studio' },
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
      .scl-version {
        margin-left: 7px;
        padding: 1px 5px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: 999px;
        font-size: 8px;
        letter-spacing: .06em;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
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
      .scl-card-templates-wrap { position: relative; margin: 10px 0; }
      .scl-card-templates { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
      .scl-card-template { padding: 8px; border: 1px solid var(--dsw-alias-border-l1, #e6e5e0); border-radius: var(--dsw-radius-sm, 6px); background: var(--dsw-alias-bg-layer-2, #f4f2e7); color: inherit; font: inherit; text-align: left; cursor: pointer; }
      .scl-card-template strong { display: block; font-size: 10.5px; font-weight: 600; }
      .scl-card-template-hint { display: block; margin-top: 3px; font-size: 8.5px; line-height: 1.4; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-card-template-visual { display: flex; align-items: center; justify-content: center; aspect-ratio: 4 / 3; margin-bottom: 6px; overflow: hidden; border-radius: 4px; background: var(--dsw-alias-bg-layer-1, #fff); }
      .scl-card-template-visual svg { display: block; width: 100%; height: auto; }
      .scl-template-popover { position: absolute; z-index: 30; top: calc(100% + 6px); left: 0; right: 0; display: flex; align-items: center; gap: 12px; padding: 10px; pointer-events: none; border: 1px solid var(--dsw-alias-border-l1, #e6e5e0); border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-bg-layer-1, #fff); box-shadow: 0 10px 30px rgba(0, 0, 0, .12); }
      .scl-template-popover svg { width: 220px; max-width: 55%; height: auto; border-radius: 4px; }
      .scl-template-popover-info { min-width: 0; }
      .scl-template-popover-info strong { display: block; font-size: 11px; }
      .scl-template-popover-info span { display: block; margin-top: 4px; font-size: 9.5px; line-height: 1.4; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-card-template.active { border-color: var(--dsw-alias-brand-primary, #f54e00); box-shadow: inset 0 0 0 1px var(--dsw-alias-brand-primary, #f54e00); }
      .scl-card-template:disabled { opacity: .55; cursor: not-allowed; }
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
      .scl-tabs {
        display: inline-flex;
        gap: 3px;
        padding: 3px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-tab {
        height: 27px;
        padding: 0 13px;
        border: 0;
        border-radius: var(--dsw-radius-sm, 6px);
        background: transparent;
        color: var(--dsw-alias-label-tertiary, #807d72);
        font: inherit;
        font-size: 11px;
        cursor: pointer;
      }
      .scl-tab.active {
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-primary, #26251e);
        box-shadow: 0 1px 3px rgba(0, 0, 0, .07);
      }
      .scl-subtabs {
        display: flex;
        gap: 6px;
        margin-bottom: 12px;
      }
      .scl-subtab {
        height: 28px;
        padding: 0 13px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-tertiary, #807d72);
        font: inherit;
        font-size: 11px;
        cursor: pointer;
      }
      .scl-subtab.active {
        border-color: var(--dsw-alias-button-primary-fill, #26251e);
        background: var(--dsw-alias-button-primary-fill, #26251e);
        color: var(--dsw-alias-label-on-color, #fff);
      }
      .scl-url-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
      }
      .scl-url-input {
        flex: 1;
        min-width: 0;
        height: 30px;
        padding: 0 8px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        color: var(--dsw-alias-label-primary, #26251e);
        font: inherit;
        font-size: 11px;
        outline: none;
      }
      .scl-url-input:focus { border-color: var(--dsw-alias-border-selected, #807d72); }
      .scl-check-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .scl-check {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 8px 9px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        font-size: 11px;
        cursor: pointer;
      }
      .scl-check.active { border-color: var(--dsw-alias-border-selected, #807d72); }
      .scl-check input { margin: 2px 0 0; accent-color: var(--dsw-alias-brand-primary, #f54e00); }
      .scl-check strong { display: block; font-size: 11.5px; font-weight: 600; }
      .scl-check small { display: block; margin-top: 2px; font-size: 10px; line-height: 1.45; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-analyze-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
        gap: 10px;
      }
      .scl-analyze-card {
        display: flex;
        flex-direction: column;
        min-width: 0;
        padding: 10px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-analyze-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }
      .scl-analyze-head strong { display: block; font-size: 12px; }
      .scl-status {
        display: inline-block;
        margin-top: 3px;
        padding: 1px 6px;
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 8.5px;
        letter-spacing: .06em;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-status.generating { color: var(--dsw-alias-brand-primary, #f54e00); }
      .scl-status.error { color: var(--dsw-alias-state-error-primary, #b23b2b); }
      .scl-analyze-fields {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .scl-analyze-form .scl-field input,
      .scl-analyze-form .scl-field textarea { font-size: 11px; }
      .scl-analyze-form .scl-field textarea { min-height: 58px; }
      .scl-analyze-form .scl-generate { margin-top: 10px; height: 32px; font-size: 11px; }
      .scl-analyze-result img {
        display: block;
        width: 100%;
        height: auto;
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-analyze-result-info { padding: 9px 2px 0; }
      .scl-analyze-result-info strong { display: block; font-size: 12px; }
      .scl-analyze-result-info p { margin: 5px 0 0; font-size: 10.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary, #5a5852); }
      .scl-error {
        margin: 7px 0 0;
        font-size: 10px;
        line-height: 1.5;
        color: var(--dsw-alias-state-error-primary, #b23b2b);
      }
      .scl-asset-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 6px;
      }
      .scl-chip-row { display: flex; flex-wrap: wrap; gap: 5px; }
      .scl-chip {
        height: 26px;
        padding: 0 11px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-secondary, #5a5852);
        font: inherit;
        font-size: 10.5px;
        cursor: pointer;
      }
      .scl-chip.active {
        border-color: var(--dsw-alias-button-primary-fill, #26251e);
        background: var(--dsw-alias-button-primary-fill, #26251e);
        color: var(--dsw-alias-label-on-color, #fff);
      }
      .scl-search {
        width: 250px;
        max-width: 100%;
        height: 28px;
        padding: 0 8px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        color: var(--dsw-alias-label-primary, #26251e);
        font: inherit;
        font-size: 11px;
        outline: none;
      }
      .scl-search:focus { border-color: var(--dsw-alias-border-selected, #807d72); }
      .scl-asset-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .scl-asset-card {
        overflow: hidden;
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: inherit;
        text-align: left;
        cursor: pointer;
      }
      .scl-asset-card:hover { border-color: var(--dsw-alias-border-l2, #d8d4c4); }
      .scl-asset-cover {
        aspect-ratio: 3 / 4;
        overflow: hidden;
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-asset-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
      .scl-asset-body { padding: 8px 9px 10px; }
      .scl-asset-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        min-width: 0;
      }
      .scl-asset-title strong {
        overflow: hidden;
        font-size: 12px;
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .scl-tag {
        display: inline-block;
        flex: none;
        padding: 1px 6px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-tertiary, #807d72);
        font-size: 8.5px;
      }
      .scl-asset-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
      .scl-asset-dialog {
        box-sizing: border-box;
        width: min(1000px, 94vw);
        max-width: calc(100vw - 24px);
        max-height: 92vh;
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-primary, #26251e);
        overflow: hidden;
      }
      .scl-asset-dialog::backdrop { background: rgba(20, 19, 16, .82); }
      .scl-detail {
        display: grid;
        grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr);
        max-height: 92vh;
      }
      .scl-detail-media {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 300px;
        padding: 10px;
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        overflow: auto;
      }
      .scl-detail-media img { display: block; max-width: 100%; max-height: calc(92vh - 20px); object-fit: contain; }
      .scl-detail-info {
        max-height: 92vh;
        padding: 18px;
        overflow: auto;
      }
      .scl-detail-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
      }
      .scl-detail-head h2 { margin: 6px 0 0; font-size: 24px; letter-spacing: -.02em; }
      .scl-detail-en {
        margin: 4px 0 0;
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 10px;
        letter-spacing: .04em;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-detail-desc { margin: 14px 0 0; font-size: 12px; line-height: 1.75; white-space: pre-wrap; }
      .scl-detail-fields { display: flex; flex-direction: column; gap: 7px; margin-top: 14px; }
      .scl-detail-row {
        display: grid;
        grid-template-columns: 64px minmax(0, 1fr);
        gap: 8px;
        padding-top: 6px;
        border-top: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        font-size: 11px;
      }
      .scl-detail-row span { color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-detail-row strong { font-weight: 500; line-height: 1.6; }
      .scl-detail-prompt {
        margin-top: 14px;
        padding: 10px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-detail-label {
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 8px;
        letter-spacing: .12em;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-detail-prompt pre {
        margin: 6px 0 0;
        font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
        font-size: 10.5px;
        line-height: 1.65;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .scl-list-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .scl-list-toolbar .scl-hint { margin: 0; }
      .scl-list-info { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .scl-char-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
        gap: 12px;
      }
      .scl-char-card {
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-char-cover {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        aspect-ratio: 4 / 3;
        padding: 0;
        border: 0;
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        overflow: hidden;
        cursor: pointer;
      }
      .scl-char-cover img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 10%; }
      .scl-char-initial { font-size: 42px; color: var(--dsw-alias-label-tertiary, #807d72); opacity: .5; }
      .scl-char-body {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
      }
      .scl-char-main {
        flex: 1;
        min-width: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .scl-char-main strong {
        display: block;
        overflow: hidden;
        font-size: 14px;
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .scl-char-main span {
        display: block;
        margin-top: 4px;
        overflow: hidden;
        font-size: 10px;
        color: var(--dsw-alias-label-tertiary, #807d72);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .scl-char-delete {
        flex: none;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--dsw-alias-state-error-primary, #b23b2b);
        font: inherit;
        font-size: 9px;
        cursor: pointer;
      }
      .scl-editor-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding-bottom: 6px;
      }
      .scl-editor-title {
        margin: 10px 0 0;
        font-size: clamp(24px, 3vw, 34px);
        letter-spacing: -.03em;
      }
      .scl-editor-meta { margin: 5px 0 0; font-size: 11px; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-editor-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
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
      .scl-steps {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 10px 0 14px;
      }
      .scl-step {
        height: 28px;
        padding: 0 12px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-tertiary, #807d72);
        font: inherit;
        font-size: 10.5px;
        white-space: nowrap;
        cursor: pointer;
      }
      .scl-step.active {
        border-color: var(--dsw-alias-button-primary-fill, #26251e);
        background: var(--dsw-alias-button-primary-fill, #26251e);
        color: var(--dsw-alias-label-on-color, #fff);
      }
      .scl-step:disabled { opacity: .45; cursor: not-allowed; }
      .scl-step-line { flex: 1; height: 1px; background: var(--dsw-alias-border-l1, #e6e5e0); }
      .scl-mode-tabs {
        display: flex;
        gap: 3px;
        margin: 10px 0;
        padding: 3px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-mode-tab {
        flex: 1;
        height: 26px;
        padding: 0 8px;
        border: 0;
        border-radius: var(--dsw-radius-sm, 6px);
        background: transparent;
        color: var(--dsw-alias-label-tertiary, #807d72);
        font: inherit;
        font-size: 10.5px;
        white-space: nowrap;
        cursor: pointer;
      }
      .scl-mode-tab.active {
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-label-primary, #26251e);
        box-shadow: 0 1px 3px rgba(0, 0, 0, .07);
      }
      .scl-mode-tab:disabled { opacity: .45; cursor: not-allowed; }
      .scl-ref-mini { display: flex; align-items: center; gap: 10px; }
      .scl-ref-mini .scl-image-trigger { flex: none; width: auto; }
      .scl-ref-mini img {
        display: block;
        width: 76px;
        height: 100px;
        object-fit: cover;
        object-position: 50% 10%;
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-ref-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; width: 100%; padding: 8px; }
      .scl-ref-tile { position: relative; overflow: hidden; border: 1px solid var(--dsw-alias-border-l1, #e6e5e0); border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-bg-layer-1, #fff); }
      .scl-ref-tile .scl-image-trigger { display: block; }
      .scl-ref-tile img { display: block; width: 100%; max-height: 260px; object-fit: contain; background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-ref-primary { position: absolute; top: 6px; left: 6px; padding: 2px 6px; border: 0; border-radius: 999px; background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #26251e); font: inherit; font-size: 9px; box-shadow: 0 1px 3px rgba(0, 0, 0, .18); cursor: pointer; }
      .scl-ref-primary:disabled { opacity: .55; cursor: not-allowed; }
      .scl-ref-remove { position: absolute; top: 6px; right: 6px; padding: 2px 6px; border: 0; border-radius: 999px; background: rgba(0, 0, 0, .55); color: #fff; font: inherit; font-size: 9px; cursor: pointer; }
      .scl-ref-remove:disabled { opacity: .5; cursor: not-allowed; }
      .scl-ref-mini-grid { display: flex; flex-wrap: wrap; gap: 6px; }
      .scl-ref-mini-grid .scl-ref-tile { width: 64px; }
      .scl-ref-mini-grid .scl-ref-tile img { max-height: 82px; }
      .scl-ref-mini-multi { align-items: flex-start; }
      .scl-ref-stage {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 460px;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        overflow: hidden;
      }
      .scl-ref-stage .scl-image-trigger {
        display: flex;
        align-items: center;
        justify-content: center;
        width: auto;
        max-width: 100%;
        max-height: 560px;
      }
      .scl-ref-stage img {
        display: block;
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 560px;
        object-fit: contain;
      }
      .scl-ref-stage-empty { min-height: 460px; }
      .scl-ref-stage-empty .scl-preview-empty { padding: 30px; }
      .scl-step-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        margin: 0 0 14px;
        padding: 9px 10px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-step-nav-hint { font-size: 10.5px; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-step-nav .scl-generate.scl-generate-inline { height: 30px; padding: 0 13px; }
      .scl-ref-placeholder {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 76px;
        height: 100px;
        padding: 8px;
        border: 1px dashed var(--dsw-alias-border-l2, #d8d4c4);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        color: var(--dsw-alias-label-tertiary, #807d72);
        font-size: 9px;
        line-height: 1.4;
        text-align: center;
      }
      .scl-ref-mini strong { display: block; font-size: 11px; }
      .scl-ref-mini span { display: block; margin-top: 3px; font-size: 10px; color: var(--dsw-alias-label-tertiary, #807d72); }
      .scl-source-chars {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
        gap: 6px;
        max-height: 260px;
        overflow: auto;
        padding-right: 2px;
      }
      .scl-source-char {
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        overflow: hidden;
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .scl-source-char img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-source-char span { display: block; padding: 5px 6px; overflow: hidden; font-size: 9.5px; text-overflow: ellipsis; white-space: nowrap; }
      .scl-source-char.active { border-color: var(--dsw-alias-brand-primary, #f54e00); }
      .scl-source-current {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        font-size: 10.5px;
        color: var(--dsw-alias-label-tertiary, #807d72);
      }
      .scl-text-btn:disabled { opacity: .45; cursor: not-allowed; }
      .scl-source-char:disabled, .scl-pick-item:disabled { opacity: .55; cursor: not-allowed; }
      .scl-text-btn {
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--dsw-alias-brand-primary, #f54e00);
        font: inherit;
        font-size: 10px;
        cursor: pointer;
      }
      .scl-render-upload {
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
      }
      .scl-render-upload .scl-image-trigger { display: flex; align-items: center; justify-content: center; height: 260px; }
      .scl-render-upload img { width: auto; height: auto; max-width: 100%; max-height: 100%; object-fit: contain; }
      .scl-render-upload .scl-actions { padding: 8px; border-top: 1px solid var(--dsw-alias-border-l1, #e6e5e0); background: var(--dsw-alias-bg-layer-1, #fff); }
      .scl-asset-pick { margin-top: 10px; }
      .scl-asset-pick:first-child { margin-top: 0; }
      .scl-asset-pick-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
      .scl-asset-pick-head strong { font-size: 10.5px; }
      .scl-asset-pick-title { display: flex; align-items: center; gap: 6px; min-width: 0; }
      .scl-asset-strip {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(64px, 1fr));
        grid-auto-rows: 100px;
        gap: 6px;
        box-sizing: border-box;
        max-height: 212px;
        padding: 2px 2px 4px;
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: thin;
      }
      .scl-asset-strip::-webkit-scrollbar { width: 6px; }
      .scl-asset-strip::-webkit-scrollbar-thumb { border-radius: 999px; background: var(--dsw-alias-border-l2, #d8d5cb); }
      .scl-pick-item {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: 100%;
        height: 100px;
        min-width: 0;
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        overflow: hidden;
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .scl-pick-item img { display: block; flex: none; width: 100%; height: 78px; object-fit: cover; background: var(--dsw-alias-bg-layer-2, #f4f2e7); }
      .scl-pick-item span { display: block; flex: none; box-sizing: border-box; height: 20px; padding: 2px 5px; overflow: hidden; font-size: 8.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary, #807d72); text-overflow: ellipsis; white-space: nowrap; }
      .scl-pick-item.active { border-color: var(--dsw-alias-brand-primary, #f54e00); }
      .scl-pick-item.active span { color: var(--dsw-alias-label-primary, #26251e); }
      .scl-render-notes {
        display: block;
        box-sizing: border-box;
        width: 100%;
        min-height: 90px;
        padding: 9px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        color: var(--dsw-alias-label-primary, #26251e);
        font: inherit;
        font-size: 11.5px;
        line-height: 1.6;
        resize: vertical;
        outline: none;
      }
      .scl-render-notes:focus { border-color: var(--dsw-alias-border-selected, #807d72); }
      .scl-render-preview {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 520px;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-md, 8px);
        background: var(--dsw-alias-bg-layer-2, #f4f2e7);
        overflow: hidden;
      }
      .scl-render-preview img {
        display: block;
        width: auto;
        max-width: 100%;
        max-height: 640px;
        object-fit: contain;
      }
      .scl-render-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 6px; }
      .scl-render-item {
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        border-radius: var(--dsw-radius-sm, 6px);
        background: var(--dsw-alias-bg-layer-1, #fff);
      }
      .scl-render-item.active { border-color: var(--dsw-alias-brand-primary, #f54e00); }
      .scl-render-thumb { display: block; width: 100%; padding: 0; border: 0; background: var(--dsw-alias-bg-layer-2, #f4f2e7); cursor: pointer; }
      .scl-render-thumb img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
      .scl-render-delete {
        width: 100%;
        padding: 4px 5px;
        border: 0;
        border-top: 1px solid var(--dsw-alias-border-l1, #e6e5e0);
        background: var(--dsw-alias-bg-layer-1, #fff);
        color: var(--dsw-alias-state-error-primary, #b23b2b);
        font: inherit;
        font-size: 8.5px;
        cursor: pointer;
      }
      .scl-assets-error { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      @media (max-width: 820px) {
        .scl-detail { grid-template-columns: 1fr; }
        .scl-detail-media { max-height: 40vh; }
        .scl-detail-info { max-height: 50vh; }
        .scl-analyze-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 820px) {
        .scl-workbench { grid-template-columns: 1fr; }
        .scl-preview { min-height: 300px; }
        .scl-render-preview { min-height: 300px; }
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
      return item ? item.label : type
    }

    function AssetDialog({ item, onClose, onDelete, notify }) {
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
                h(Btn, { onClick: () => copyImage(src, notify) }, '复制图片'),
                h(Btn, { onClick: () => copyText(item.prompt || '', notify, '已复制 prompt') }, '复制 prompt'),
                h(Btn, { onClick: () => onDelete(item) }, '删除'),
                h(Btn, { onClick: () => dialog.current.close() }, '关闭'),
              ),
            ),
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

    function AssetsPage({ notify, onCount, active, settings = DEFAULT_SETTINGS }) {
      const [data, setData] = useState(null)
      const [loaded, setLoaded] = useState(false)
      const [loadError, setLoadError] = useState('')
      const [subTab, setSubTab] = useState('ingest')
      const [refIds, setRefIds] = useState([])
      const [refUrl, setRefUrl] = useState('')
      const [urlInput, setUrlInput] = useState('')
      const [fetching, setFetching] = useState(false)
      const [uploading, setUploading] = useState(false)
      const [analyzing, setAnalyzing] = useState(false)
      const [analysis, setAnalysis] = useState(null)
      const [drafts, setDrafts] = useState(null)
      const [selected, setSelected] = useState({ hair: true, outfit: true, shoe: true, pose: true })
      const [status, setStatus] = useState({})
      const [errors, setErrors] = useState({})
      const [generatingAll, setGeneratingAll] = useState(false)
      const [filter, setFilter] = useState('all')
      const [query, setQuery] = useState('')
      const [detail, setDetail] = useState(null)
      const [previewImage, setPreviewImage] = useState(null)
      const [libraryDir, setLibraryDir] = useState('')
      const [dragging, setDragging] = useState(false)
      const fileInput = useRef(null)

      const loadData = async () => {
        const response = await fetch(API + '/assets', {
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
        })
        if (!response.ok) throw new Error('无法读取素材库（HTTP ' + response.status + '）')
        const payload = await response.json()
        setData(payload.types || {})
        setLibraryDir(payload.libraryDir || '')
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
            body: JSON.stringify({ referenceImageIds: refIds }),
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
        if (!window.confirm('删除「' + (item.name || '未命名') + '」？')) return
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
        h('strong', null, uploading ? '参考图上传中…' : refIds.length ? '添加参考图' : '上传参考图'),
        h('span', null, '拖入、粘贴图片，或点击选择（可多选）'),
        h('span', { className: 'scl-drop-meta' }, 'PNG / JPG / WebP · 每张 ' + formatBytes(settings.maxUploadBytes) + ' 内 · 最多 ' + MAX_REFERENCE_IMAGES + ' 张'),
      )

      const renderReferencePanel = () => h('section', { className: 'scl-panel' },
        h('div', { className: 'scl-panel-head' },
          h('div', null,
            h('h2', null, '参考图'),
            h('p', null, '同一角色的多张图一起解析；第一张是主参考，姿势以它为准，其他图辅助确认细节。'),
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
                className: 'scl-url-input',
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
        h('p', { className: 'scl-hint' }, '仅支持 PNG / JPG / WebP，每张 ' + formatBytes(settings.maxUploadBytes) + ' 内，最多 ' + MAX_REFERENCE_IMAGES + ' 张；请使用你有权使用的参考图。'),
      )

      const renderTypesPanel = () => h('section', { className: 'scl-panel' },
        h('div', { className: 'scl-panel-head' },
          h('div', null,
            h('h2', null, '入库类型'),
            h('p', null, '默认四类都解析；取消不想入库的类型。'),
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
        }, analyzing ? '解析中…' : '解析参考图'),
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
        h('div', { className: 'scl-asset-toolbar' },
          h('div', { className: 'scl-chip-row' },
            h('button', {
              type: 'button',
              className: 'scl-chip' + (filter === 'all' ? ' active' : ''),
              onClick: () => setFilter('all'),
            }, '全部 ' + total),
            ...prompts.ASSET_TYPES.map((type) => h('button', {
              key: type.key,
              type: 'button',
              className: 'scl-chip' + (filter === type.key ? ' active' : ''),
              onClick: () => setFilter(type.key),
            }, type.label + ' ' + ((data?.[type.key]?.items || []).length))),
          ),
          h('div', { className: 'scl-actions' },
            h('input', {
              className: 'scl-search',
              value: query,
              placeholder: '搜索名称、描述、标签或 prompt',
              spellCheck: false,
              onChange: (e) => setQuery(e.target.value),
            }),
            h(Btn, { onClick: () => copyText(libraryDir, notify, '已复制库路径') }, '复制路径'),
          ),
        ),
        h('p', { className: 'scl-hint' }, libraryDir ? '库目录：' + libraryDir : ''),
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
                h('p', null, total ? '换个关键词或类型试试。' : '到「入库」扔一张参考图，解析后生成第一张素材。'),
              ),
              total ? null : h('div', { className: 'scl-actions' },
                h(Btn, { onClick: () => setSubTab('ingest') }, '去入库'),
              ),
            ),
      )

      return h('div', { className: 'scl-assets' },
        h('div', { className: 'scl-subtabs' },
          h('button', {
            type: 'button',
            className: 'scl-subtab' + (subTab === 'ingest' ? ' active' : ''),
            onClick: () => setSubTab('ingest'),
          }, '入库'),
          h('button', {
            type: 'button',
            className: 'scl-subtab' + (subTab === 'library' ? ' active' : ''),
            onClick: () => setSubTab('library'),
          }, '素材库 ' + total),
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
                            h('b', null, 'ASSET ANALYSIS'),
                            h('p', null, refIds.length ? '点「解析参考图」开始。' : '先上传参考图。'),
                          )
                        : selectedTypes.length
                          ? h('div', { className: 'scl-analyze-grid' },
                              ...selectedTypes.map((type) => renderAnalysisCard(type.key)),
                            )
                          : h('p', { className: 'scl-hint' }, '至少勾选一类素材。'),
                    ),
                  ),
                )
              : renderLibrary(),
        previewImage && h(ImageDialog, { image: previewImage, onClose: () => setPreviewImage(null) }),
        detail && h(AssetDialog, {
          key: detail.type + ':' + detail.id,
          item: detail,
          onClose: () => setDetail(null),
          onDelete: deleteItem,
          notify,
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
      const [assetData, setAssetData] = useState(null)
      const [assetsLoading, setAssetsLoading] = useState(false)
      const [assetsError, setAssetsError] = useState('')
      const [characterId, setCharacterId] = useState(null)
      const [uploadId, setUploadId] = useState(null)
      const [sourceMode, setSourceMode] = useState('character')
      const [selected, setSelected] = useState({ hair: null, outfit: null, shoe: null, pose: null })
      const [notes, setNotes] = useState('')
      const [generating, setGenerating] = useState(false)
      const [uploading, setUploading] = useState(false)
      const [dragging, setDragging] = useState(false)
      const [activeRenderId, setActiveRenderId] = useState(null)
      const [previewImage, setPreviewImage] = useState(null)
      const fileInput = useRef(null)

      const loadAssets = async () => {
        setAssetsLoading(true)
        setAssetsError('')
        try {
          const response = await fetch(API + '/assets', {
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error('无法读取素材库（HTTP ' + response.status + '）')
          const payload = await response.json()
          setAssetData(payload.types || {})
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
        const prompt = prompts.buildRenderPrompt({
          hasReference: Boolean(referenceId),
          character: selectedCharacter?.profile || null,
          assets,
          notes: notes.trim(),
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
            body: JSON.stringify({ prompt, referenceImageId: referenceId || '' }),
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
        if (!window.confirm('删除这张角色图？')) return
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
        h('strong', null, uploading ? '图片上传中…' : '上传图片'),
        h('span', null, '拖入、粘贴图片，或点击选择'),
        h('span', { className: 'scl-drop-meta' }, 'PNG / JPG / WebP · ' + formatBytes(settings.maxUploadBytes) + ' 内'),
      )

      const renderAssetStrip = (type) => {
        const items = assetItems(type)
        const chosen = selectedEntry(type)
        return h('div', { className: 'scl-asset-pick', key: type },
          h('div', { className: 'scl-asset-pick-head' },
            h('strong', null, assetTypeLabel(type)),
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
        h('div', { className: 'scl-workbench' },
          h('div', { className: 'scl-col' },
            h('section', { className: 'scl-panel' },
              h('div', { className: 'scl-panel-head' },
                h('div', null,
                  h('h2', null, '角色参考'),
                  h('p', null, '选角色卡或上传图片；不选也可以生成。'),
                ),
                h('span', { className: 'scl-badge' }, '可选'),
              ),
              h('div', { className: 'scl-mode-tabs' },
                h('button', {
                  type: 'button',
                  className: 'scl-mode-tab' + (sourceMode === 'character' ? ' active' : ''),
                  disabled: generating,
                  onClick: () => setSourceMode('character'),
                }, '选择角色卡'),
                h('button', {
                  type: 'button',
                  className: 'scl-mode-tab' + (sourceMode === 'upload' ? ' active' : ''),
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
                  h('p', null, '发型 / 服装 / 鞋履 / 姿势各选一个；每类最多显示两行，更多可滚动；服装自带鞋履，默认不选鞋。'),
                ),
                h('span', { className: 'scl-badge' }, selectedCount ? '已选 ' + selectedCount : '可选'),
              ),
              assetsError
                ? h('div', { className: 'scl-assets-error' },
                    h('p', { className: 'scl-hint' }, assetsError),
                    h(Btn, { onClick: loadAssets }, '重试'),
                  )
                : h('div', null,
                    renderAssetStrip('hair'),
                    renderAssetStrip('outfit'),
                    renderAssetStrip('shoe'),
                    renderAssetStrip('pose'),
                  ),
            ),
            h('section', { className: 'scl-panel' },
              h('div', { className: 'scl-panel-head' },
                h('div', null,
                  h('h2', null, '其他信息'),
                  h('p', null, '场景、光线、表情、风格等；选填。'),
                ),
              ),
              h('textarea', {
                className: 'scl-render-notes',
                value: notes,
                placeholder: '例如：傍晚的河堤，穿深色外套，表情放松，电影感。',
                spellCheck: false,
                disabled: generating,
                onChange: (e) => setNotes(e.target.value),
              }),
              h('button', {
                type: 'button',
                className: 'scl-generate',
                onClick: generate,
              }, generating ? '生成中…' : uploading ? '上传中…' : '生成角色图'),
            ),
          ),
          h('div', { className: 'scl-col' },
            h('section', { className: 'scl-panel' },
              h('div', { className: 'scl-panel-head' },
                h('div', null,
                  h('h2', null, '角色图'),
                  h('p', null, activeRender
                    ? (activeRender.characterName || '未命名') + ' · ' + formatTime(activeRender.createdAt)
                    : '生成后可复制或下载。'),
                ),
                h('div', { className: 'scl-actions' },
                  h('button', {
                    type: 'button',
                    className: 'scl-generate scl-generate-inline',
                    onClick: generate,
                  }, generating ? '生成中…' : uploading ? '上传中…' : '生成角色图'),
                  h(IconBtn, {
                    label: '复制图片',
                    icon: 'copy',
                    onClick: copyActive,
                  }),
                  h(IconBtn, {
                    label: '下载图片',
                    icon: 'download',
                    onClick: downloadActive,
                  }),
                ),
              ),
              h('div', { className: 'scl-render-preview' },
                generating
                  ? h('div', { className: 'scl-preview-empty' },
                      h('b', null, 'GENERATING'),
                      h('p', null, 'Codex 正在生成角色图…'),
                      h('p', null, '通常需要 30–90 秒，请不要关闭页面。'),
                    )
                  : activeRender
                    ? h(ImageTrigger, {
                        src: activeUrl,
                        alt: (activeRender.characterName || '角色图') + '角色图',
                        onPreview: setPreviewImage,
                      })
                    : h('div', { className: 'scl-preview-empty' },
                        h('b', null, 'CHARACTER IMAGE'),
                        h('p', null, '选角色卡或上传图片，配上素材和文字，点「生成角色图」。'),
                      ),
              ),
              h('p', { className: 'scl-hint' }, '角色卡、素材都不是必选；只填其他信息也能生成。'),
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
                        onClick: () => setActiveRenderId(render.id),
                      }, h('img', {
                        src: imageUrl(render.imageId),
                        alt: (render.characterName || '角色图') + '角色图',
                        loading: 'lazy',
                      })),
                      h('button', {
                        type: 'button',
                        className: 'scl-render-delete',
                        onClick: () => removeRender(render),
                      }, '删除'),
                    )),
                  ),
                )
              : null,
          ),
        ),
        previewImage && h(ImageDialog, { image: previewImage, onClose: () => setPreviewImage(null) }),
      )
    }

    function CharacterListItem({ character, onOpen, onDelete }) {
      const name = character.profile?.name || '未命名角色'
      const imageId = character.card?.imageId || character.referenceImageId
      const meta = [character.profile?.age, character.profile?.region, character.profile?.occupation]
        .filter(Boolean)
        .join(' · ')
      return h('article', { className: 'scl-char-card' },
        h('button', {
          type: 'button',
          className: 'scl-char-cover',
          onClick: onOpen,
          title: '打开角色',
        },
          imageId
            ? h('img', {
                src: imageUrl(imageId),
                alt: name + (character.card ? '角色卡' : '参考图'),
                loading: 'lazy',
              })
            : h('span', { className: 'scl-char-initial' }, name.slice(0, 1)),
        ),
        h('div', { className: 'scl-char-body' },
          h('button', { type: 'button', className: 'scl-char-main', onClick: onOpen },
            h('strong', null, name),
            h('span', null, character.card ? (meta || '已生成角色卡') : '草稿 · 未生成角色卡'),
          ),
          h('button', { type: 'button', className: 'scl-char-delete', onClick: onDelete }, '删除'),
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
      const [store, setStore] = useState(null)
      const [settings, setSettings] = useState(DEFAULT_SETTINGS)
      const [loaded, setLoaded] = useState(false)
      const [loadError, setLoadError] = useState('')
      const [view, setView] = useState('list')
      const [selectedId, setSelectedId] = useState(null)
      const [step, setStep] = useState(1)
      const [cardTemplate, setCardTemplate] = useState('classic')
      const [cardTemplateHover, setCardTemplateHover] = useState(null)
      const [charQuery, setCharQuery] = useState('')
      const [tab, setTab] = useState('card')
      const [assetCount, setAssetCount] = useState(0)
      const [previewImage, setPreviewImage] = useState(null)
      const [toast, setToast] = useState('')
      const [saveState, setSaveState] = useState('saved')
      const [uploading, setUploading] = useState(false)
      const [generating, setGenerating] = useState(false)
      const [generatingReference, setGeneratingReference] = useState(false)
      const [completing, setCompleting] = useState(false)
      const [importing, setImporting] = useState(false)
      const [dragging, setDragging] = useState(false)
      const [refMode, setRefMode] = useState('upload')
      const [refPrompt, setRefPrompt] = useState('')
      const [pathInput, setPathInput] = useState('')
      const toastTimer = useRef(null)
      const fileInput = useRef(null)
      const pasteHandler = useRef(null)

      const notify = (text, duration = 3200) => {
        setToast(text)
        clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(() => setToast(''), duration)
      }

      useEffect(() => {
        let alive = true
        ;(async () => {
          try {
            const [data, config] = await Promise.all([fetchLibrary(), fetchConfig()])
            const promptModule = await import(API + '/prompts.js?v=' + (config.version || CLIENT_VERSION))
            if (!alive) return
            setSettings(config)
            prompts = promptModule
            const next = normalizeStore(data)
            setStore(next)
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
      const filteredCharacters = charQueryText
        ? characters.filter((character) => [
            character.profile?.name,
            character.profile?.region,
            character.profile?.occupation,
            character.profile?.hobbies,
            character.profile?.personality,
          ].join(' ').toLowerCase().includes(charQueryText))
        : characters
      const selected = characters.find((character) => character.id === selectedId) || null
      const referenceIds = selected?.referenceImageIds?.length
        ? selected.referenceImageIds
        : selected?.referenceImageId ? [selected.referenceImageId] : []
      const hasReferences = referenceIds.length > 0
      const referenceId = referenceIds[0] || null
      const referenceUrl = referenceId ? imageUrl(referenceId) : ''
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
        if (!window.confirm('删除「' + (character.profile?.name || '未命名角色') + '」？')) return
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
            body: JSON.stringify({ prompt }),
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
        const prompt = prompts.buildCardPrompt(selected.profile, selected.notes, cardTemplate)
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
        h('div', { className: 'scl-list-toolbar' },
          h('div', { className: 'scl-list-info' },
            h('span', { className: 'scl-brand' }, filteredCharacters.length + ' / ' + characters.length + ' 个角色'),
            h('input', {
              className: 'scl-search',
              value: charQuery,
              placeholder: '搜索姓名、地区、职业',
              spellCheck: false,
              onChange: (e) => setCharQuery(e.target.value),
            }),
          ),
          h(Btn, { onClick: createCharacter }, '新建角色'),
        ),
        characters.length
          ? filteredCharacters.length
            ? h('div', { className: 'scl-char-grid' },
                ...filteredCharacters.map((character) => h(CharacterListItem, {
                  key: character.id,
                  character,
                  onOpen: () => openCharacter(character),
                  onDelete: () => deleteCharacter(character),
                })),
              )
            : h('div', { className: 'scl-empty' },
                h('div', null,
                  h('h2', null, '没有匹配的角色'),
                  h('p', null, '换个姓名、地区或职业试试。'),
                ),
                h('div', { className: 'scl-actions' },
                  h(Btn, { onClick: () => setCharQuery('') }, '清除搜索'),
                ),
              )
          : h('div', { className: 'scl-empty' },
              h('div', null,
                h('h2', null, '还没有角色'),
                h('p', null, '新建角色，上传 / 生成一张参考图，再生成角色卡。'),
              ),
              h('div', { className: 'scl-actions' },
                h(Btn, { onClick: createCharacter }, '新建角色'),
              ),
            ),
      )

      const renderReferenceStep = () => h('div', { className: 'scl-workbench' },
        h('div', { className: 'scl-col' },
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('div', null,
                h('h2', null, '参考图来源'),
                h('p', null, settings.allowLocalImagePaths ? '上传、Codex 生成，或从本地路径导入。' : '上传或用 Codex 生成参考图。'),
              ),
              h('span', { className: 'scl-badge required' }, '必填'),
            ),
            h('div', { className: 'scl-mode-tabs' },
              h('button', {
                type: 'button',
                className: 'scl-mode-tab' + (refMode === 'upload' ? ' active' : ''),
                disabled: busy,
                onClick: () => setRefMode('upload'),
              }, '上传'),
              h('button', {
                type: 'button',
                className: 'scl-mode-tab' + (refMode === 'generate' ? ' active' : ''),
                disabled: busy,
                onClick: () => setRefMode('generate'),
              }, 'Codex 生成'),
              settings.allowLocalImagePaths
                ? h('button', {
                    type: 'button',
                    className: 'scl-mode-tab' + (refMode === 'path' ? ' active' : ''),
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
                    h('p', { className: 'scl-hint' }, 'Codex 会生成一张干净的身份参考图；通常 30–90 秒。'),
                  )
                : settings.allowLocalImagePaths
                  ? h('div', null,
                    h('div', { className: 'scl-url-row' },
                      h('input', {
                        className: 'scl-url-input',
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
            h('p', { className: 'scl-hint' }, '仅支持成年角色；请使用你有权使用的参考图。'),
          ),
        ),
        h('div', { className: 'scl-col' },
          h('section', { className: 'scl-panel' },
            h('div', { className: 'scl-panel-head' },
              h('div', null,
                h('h2', null, '参考图'),
                h('p', null, hasReferences ? referenceCountLabel + ' · 已设置' : '设置后在这里查看'),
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
                    h('b', null, 'REFERENCE'),
                    h('p', null, '上传、生成或导入后，参考图会显示在这里。'),
                    h('p', null, '同一角色的多张图，角度、光线和细节越全，生成越准。'),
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
                h('p', null, hasReferences ? referenceCountLabel + '；换参考图会影响下一次生成。' : '还没有参考图；设置后可以重新生成。'),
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
                    h('strong', null, referenceIds.length + ' 张参考图'),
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
                h('p', null, 'Codex 会参考第一步提示词和参考图补全空字段；姓名按地区生成。'),
              ),
              h('div', { className: 'scl-actions' },
                h(Btn, {
                  onClick: completeProfile,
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
            h('p', { className: 'scl-hint' }, '补全只填空字段，不会覆盖已填内容。'),
          ),
        ),
        h('div', { className: 'scl-col' },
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
                }, generating ? '生成中…' : '生成角色卡'),
                h(IconBtn, {
                  label: '复制图片',
                  icon: 'copy',
                  onClick: copyCard,
                }),
                h(IconBtn, {
                  label: '下载图片',
                  icon: 'download',
                  onClick: downloadCard,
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
                  onMouseEnter: () => setCardTemplateHover(item.key),
                  onFocus: () => setCardTemplateHover(item.key),
                  onBlur: () => setCardTemplateHover(null),
                  onClick: () => setCardTemplate(item.key),
                },
                  h('div', { className: 'scl-card-template-visual' }, h(TemplateDiagram, { template: item.key })),
                  h('strong', null, item.label),
                  h('span', { className: 'scl-card-template-hint' }, item.hint),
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
            h('p', { className: 'scl-hint' }, '悬停模板查看版式示意；三套模板统一使用经典卡面服装，生成前可以随时切换。'),
            h('div', { className: 'scl-preview' },
              generating
                ? h('div', { className: 'scl-preview-empty' },
                    h('b', null, 'GENERATING'),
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
                      h('b', null, 'CHARACTER CARD'),
                      h('p', null, hasReferences ? '点「生成角色卡」开始。' : '先回第一步设置参考图。'),
                    ),
            ),
            h('p', { className: 'scl-hint' },
              !hasReferences
                ? '当前角色卡可以查看；设置参考图后才能重新生成。'
                : generating
                  ? '正在生成，通常需要 30–90 秒。'
                  : '通常需要 30–90 秒；生成时请保持页面打开。',
            ),
          ),
        ),
      )

      const renderEditor = () => h('div', null,
        h('div', { className: 'scl-editor-head' },
          h('div', null,
            h('button', { type: 'button', className: 'scl-back', onClick: backToList }, '← 角色列表'),
            h('h2', { className: 'scl-editor-title' }, characterName),
            h('p', { className: 'scl-editor-meta' }, card ? '角色卡 · ' + formatTime(card.createdAt) : '草稿 · 尚未生成角色卡'),
          ),
          h('div', { className: 'scl-editor-actions' },
            h(Btn, { onClick: () => deleteCharacter(selected), disabled: busy }, '删除角色'),
          ),
        ),
        h('div', { className: 'scl-steps' },
          h('button', {
            type: 'button',
            className: 'scl-step' + (step === 1 ? ' active' : ''),
            disabled: busy,
            onClick: () => setStep(1),
          }, '01 参考图'),
          h('span', { className: 'scl-step-line' }),
          h('button', {
            type: 'button',
            className: 'scl-step' + (step === 2 ? ' active' : ''),
            disabled: busy || (!hasReferences && !card),
            onClick: () => (hasReferences || card) ? setStep(2) : notify('先设置参考图'),
          }, '02 基本信息'),
        ),
        h('div', { className: 'scl-step-nav' },
          h('span', { className: 'scl-step-nav-hint' },
            step === 1
              ? (hasReferences ? referenceCountLabel + ' · 已设置' : '参考图必填')
              : (hasReferences ? '检查资料后生成角色卡' : '设置参考图后才能重新生成'),
          ),
          h('div', { className: 'scl-actions' },
            step === 1
              ? h(Btn, { onClick: backToList }, '← 返回列表')
              : h(Btn, { onClick: () => setStep(1), disabled: busy }, '← 上一步：参考图'),
            step === 1
              ? h('button', {
                  type: 'button',
                  className: 'scl-generate scl-generate-inline',
                  disabled: busy || !hasReferences,
                  onClick: () => setStep(2),
                }, '下一步：基本信息 →')
              : h('button', {
                  type: 'button',
                  className: 'scl-generate scl-generate-inline',
                  disabled: busy || !hasReferences,
                  onClick: generateCard,
                }, generating ? '生成中…' : '生成角色卡 →'),
          ),
        ),
        step === 1 ? renderReferenceStep() : renderInfoStep(),
      )

      return h('div', { className: 'scl-root' },
        h('style', null, CSS),
        h('div', { className: 'scl-shell' },
          h('header', { className: 'scl-topbar' },
            h('div', { className: 'scl-brand' },
              h('b', null, 'SleepyZone'),
              ' / Character Studio',
              h('span', { className: 'scl-version' }, 'v' + settings.version),
            ),
            h('span', { className: 'scl-brand' },
              tab === 'card'
                ? (saveState === 'error' ? '保存失败' : saveState === 'saving' ? '保存中…' : '已保存') + ' · ' + characters.length + ' CHARACTERS'
                : tab === 'assets'
                  ? assetCount + ' ASSETS'
                  : (saveState === 'error' ? '保存失败' : saveState === 'saving' ? '保存中…' : '已保存') + ' · ' + renders.length + ' RENDERS',
            ),
          ),
          h('div', { className: 'scl-page-head' },
            h('div', null,
              h('div', { className: 'scl-kicker' }, 'CHARACTER STUDIO'),
              h('h1', null, tab === 'assets' ? '素材库' : tab === 'render' ? '角色图' : isEditor ? '角色卡' : '角色'),
              h('p', null, tab === 'assets'
                ? '把一张参考图拆成发型、服装、鞋履和姿势，生成白底素材图入库；服装自带鞋履，鞋履另存一份用于替换。'
                : tab === 'render'
                  ? '选角色卡或上传图片，配上素材，生成一张新的角色图。'
                  : isEditor
                    ? '第 ' + step + ' 步 · ' + (step === 1 ? '设置参考图' : '基本信息与生成')
                    : '整理和管理你的角色卡。'),
            ),
            h('nav', { className: 'scl-tabs', 'aria-label': '实验室页面' },
              h('button', {
                type: 'button',
                className: 'scl-tab' + (tab === 'card' ? ' active' : ''),
                onClick: () => setTab('card'),
              }, '角色卡'),
              h('button', {
                type: 'button',
                className: 'scl-tab' + (tab === 'assets' ? ' active' : ''),
                onClick: () => setTab('assets'),
              }, '素材库'),
              h('button', {
                type: 'button',
                className: 'scl-tab' + (tab === 'render' ? ' active' : ''),
                onClick: () => setTab('render'),
              }, '角色图'),
            ),
          ),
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
          }, LabRoot)
        })
      },
    }
  },
})
