---
name: sleepy-character-studio
description: Tool-agnostic method for working with the SleepyZone Character Studio library from any agent. Covers characters, reference images, profiles, character cards, hair/outfit/shoe/pose assets, and renders using the agent's own vision and image tools. No CLI or vendor-specific image backend is required.
---

# SleepyZone Character Studio — method skill

This is a **method**, not an executable client. It does not select an image backend, and it does not require a command-line wrapper. Use whatever vision, image-generation/editing, file, and JSON tools the current agent has.

Its job is to tell you **how** to read, reason about, and safely update the SleepyZone Character Studio library — the same local character/asset library used by the DSH plugin.

## Read before acting

- [references/data-model.md](references/data-model.md) — exact file layout, JSON records, IDs, configuration fields that affect data, and safe-write rules.
- [references/workflows.md](references/workflows.md) — step-by-step methods for references, profiles, cards, assets, and renders.
- [references/prompt-method.md](references/prompt-method.md) — prompt composition and the rules each task must preserve.
- [references/validation.md](references/validation.md) — checks to run before reporting success.

The canonical prompt builders and schemas in the plugin repository are `prompts.js`, `assets.schema.json`, and `profile.schema.json`. If you can read them, use the relevant builder's text instead of retyping the method. This skill's references are enough to carry out the work when those files are not readable.

The DSH plugin has a top-right **refresh** icon that reloads `library.json` and the asset indexes after an external agent or skill writes to the library.

For external pose references from AI Pose Database, use the MCP workflow in [references/pose-database.md](references/pose-database.md): search, preview, and import a chosen pose as a reference source. Never make the user type poseId, angle, or map; the plugin/skill resolves those from a selection or a generated share code.

## Resolve the library first

The data root is the plugin's `libraryDir` configuration (default `~/Documents/character-lab`). The DSH plugin stores it in the profile's `cordis.patch.yml` row for `character-lab`; otherwise use the repository's `cordis.patch.yml` default. If the user gives an explicit path, use that.

Use the **same config fields that affect data**:

- `libraryDir`
- `maxUploadBytes` (default 20 MiB)
- `maxPromptChars` (default 8000)
- `maxRecentRenders` (default 8)
- `thumbnailMaxSide` (default 460)
- `allowRemoteImageFetch`
- `allowLocalImagePaths`

The skill carries no configuration file of its own. The plugin's executor/model/timeout settings are not part of this method — use the current agent's own tools and do not invent or change those settings. If the data root is missing or is a legacy schema you do not understand, stop and ask instead of writing.

## What the library contains

- `library.json` — schemaVersion 3: `characters` (profiles, reference-image ids, current card) and `renders` (newest first).
- `images/` — character reference images, cards, and rendered images.
- `library/` — four asset types: `hair`, `outfit`, `shoe`, `pose` (each `index.json` + images), `_sources/` for analysis source images, and the aggregate `index.json`.

Read the exact records in [references/data-model.md](references/data-model.md) before writing.

## Task map

| User asks for | Method |
| --- | --- |
| A new character or character reference image | Create the schemaVersion-3 record; add references in order; first reference is primary. Use `prompts.js`'s `buildReferencePrompt` if you need to generate one. |
| Fill in a character profile | Attach the references, use `buildProfileCompletePrompt` (same language), fill empty fields only, validate against `profile.schema.json`. |
| A character card | Use `buildCardPrompt(profile, notes, template, lang)` with template `classic`, `studio`, `lineup`, or `outfit`; pass the character's references to the agent's image-generation/editing tool; save the result and update `card`. |
| Asset library ingest | Analyze references with `buildAssetAnalysisPrompt(lang)` into the shape in `assets.schema.json`, then generate the selected type with `buildAssetImagePrompt(type, asset, lang)`; write the asset entry and indexes. |
| A character render | Use `buildRenderPrompt({...})` with the identity reference (latest card, else primary reference), selected assets, profile, notes, and language; generate one image and add a render record. |
| An external pose reference | See [references/pose-database.md](references/pose-database.md): use the pose database MCP to search/choose a pose, get its mannequin image as a source reference, then run the normal pose asset workflow. Apply a generated share code automatically; do not ask the user to fill PoseRef fields. |
| Inspect/delete records or images | Follow the data model; remove only the requested record and unreferenced files; keep the aggregate index in sync. |

## Tool contract

1. **Vision** — use the host's image-reading capability to inspect the actual references. Never invent a hairstyle, shoe, brand, or hidden detail. If the host cannot inspect images, show the task as blocked.
2. **Image generation/editing** — use the host's image tool. Pass the reference images in the order described by the prompt; use image conditioning/edit support when available. If the host cannot do reference-conditioned generation, do not silently generate an unrelated image; tell the user what capability is missing.
3. **Files/JSON** — read the latest library files, write them atomically, and validate after editing. Use the repository's schemas as the contract.

No external image backend, CLI, API key, or model name is part of this skill.

## Hard constraints (all tasks)

- **Same person across all views.** All views of a character must share one face, bone structure, skin tone, hair, height, and body. When references disagree, use the clearest consistent features; never average into a stranger.
- **First reference is primary.** A character can have up to six reference images; the first sets the pose/camera for assets, others confirm the same person.
- **A single multi-panel image:** the leftmost/first panel is the primary pose, camera-angle, and composition reference; other panels are for hairstyle/outfit/shoe details. Never combine poses from different panels.
- **Pose assets use only the first reference image** as the pose reference.
- **Ignore handheld/work props** — phones, badges, lanyards, tablets, books, cups, bags — in analysis, prompts, and generated asset images even if the reference mentions them. **Selfie exception:** if the primary reference is a selfie or mirror-selfie pose, keep the phone as part of the pose — describe the phone-holding hand in the pose analysis and model a neutral, unbranded phone with no readable screen in the pose asset/render. Other asset types still exclude phones. Set `pose.fields.selfie` to `是`/`否` (or `Yes`/`No` in English).
- **Adults only; fully clothed; non-sexualized.** No nudity, sexual poses, or minors. Do not copy brand marks, logos, watermarks, or text from references.
- **No text, watermark, logo, signature, border, or card layout** in assets or renders. The `classic` and `outfit` character-card templates are the documented exceptions: their sheet-style labels and layout (including the outfit breakdown) are intentional. `studio` and `lineup` cards explicitly forbid text.
- **One task, one output.** Do not make grids or multiple characters unless the requested character-card template calls for multiple views of the same person.
- **Language:** use the user's language for labels and requests; use `lang: 'zh'` or `'en'` when calling a prompt builder whose text must match that language.
- **Never overwrite unrelated records**; back up `library.json` before a large edit. Do not delete a file that another character, card, or render still references.
- **Do not modify source/reference images.** If an input is too large for the host's vision/image tool, make a temporary smaller copy (preserve aspect ratio) and keep the original.
- **Ask** when the data root, target character, template, or image tool behavior is ambiguous; otherwise use the defaults documented in the references.

## Reporting back

Return a short summary with the affected record id(s), the image path(s), and what changed. Do not dump the whole library. Mention any capability you could not use and any images you did not generate. If you only analyzed something (no asset entry written), say so clearly.
