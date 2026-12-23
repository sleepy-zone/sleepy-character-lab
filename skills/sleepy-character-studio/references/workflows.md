# Workflows

These are agent-independent methods. Do the steps with the current agent's file/JSON tools, vision, and image-generation/editing tools. If a prompt builder is readable in the repository, use its text; otherwise follow [prompt-method.md](prompt-method.md). Never substitute a random image for a reference-conditioned generation.

## 1. Character reference images

A character can have at most **6** reference images. The order matters: the first is the primary reference used as the pose/camera reference for asset analysis and as the fallback identity for renders.

### Add an existing image

1. Validate the file by content: PNG, JPEG, or WebP; size <= `maxUploadBytes`.
2. Choose a new id such as `img_<timestamp>_<random>` and copy the file to `<libraryDir>/images/<id>.<ext>`.
3. In `library.json`, append the id to the character's `referenceImageIds`; if there was no primary, set `referenceImageId` to it. Set `referenceSource` to `upload` (a URL download also counts as `upload`) or `path` for a local-path import, and set `updatedAt`.
4. If the user changes the primary, reorder `referenceImageIds` so the chosen id is first and update `referenceImageId`.
5. Save atomically and check that every reference file exists.

### Generate a reference image

Use the image-generation tool without reference input and the prompt from `buildReferencePrompt(userPrompt, lang)` (3:4, one original adult, full-body front view, plain background, no text, no card layout). Save the returned image under `images/<img_id>.<ext>`, then add it as above with `referenceSource: "generated"` and `referencePrompt` set to the user brief.
If the host can only generate images with reference conditioning, do not pass unrelated images as fake references; say that a text-only reference image is needed.

## 2. Complete a character profile

1. Load the character and inspect its reference images (and `referencePrompt` if present).
2. Build the prompt with `buildProfileCompletePrompt(character.profile, character.referencePrompt, { lang, existingNames })`; pass the character's references to the vision model with it.
3. Parse the result as the object matching `profile.schema.json` (eight string fields). Fill only **empty** fields; keep existing non-empty values and the character name unless the user explicitly changed it. Do not produce an adult age below 18; use the locale-consistent naming rules in the prompt and avoid names already used by other characters.
4. Apply the non-empty fields to `profile`, update `updatedAt`, save atomically, and re-validate. Do not overwrite user-specified fields.

This task is text/vision only — no image generation is needed.

## 3. Character card

1. Choose the template: `classic`, `studio`, `lineup`, or `outfit`. Default to `classic` only if the user has no preference.
2. Build the prompt with `buildCardPrompt(profile, notes, template, lang)`.
   - `classic`: 4:3 sheet-style game character card with deliberate labels, layout, proportion and detail panels.
   - `studio`: 3:2 text-free, light-grey studio reference sheet: one wide close-up + front/side/back full-body views.
   - `lineup`: 16:9 text-free, pure-white sheet: three full-body views + three head/shoulder views.
   - `outfit`: 3:2 outfit-reference sheet. Left: front/side/back full-body views wearing the outfit from the references (not the classic sports-bra outfit). Right: outfit breakdown on ghost mannequins, close-ups of garment/accessory/fabric/legwear details, a standalone pair of shoes, and a 4–6 swatch color palette. Uses concise text labels for the modules, and explicitly excludes body-proportion diagrams, height rulers, body/skin detail close-ups, and expression grids. This is not a text-free sheet.
3. Attach the character's references (same person, in the existing order) to the image-generation/editing tool. All views must share one face, bone structure, skin tone, hair, height and body. The `classic` and `outfit` card layouts/labels are intentional; `studio` and `lineup` must not contain text or card UI. For `outfit`, carry over the clearest complete outfit from the references and keep all breakdown details identical to the worn outfit.
4. Save the output image in `<libraryDir>/images/<new_image_id>.<ext>`. Set `character.card` to `{imageId, prompt, template, width, height, createdAt}` and update `character.updatedAt`.
5. If there was a previous card, only delete its image file if no other character/render still references it. Do not delete unrelated references.
6. Report the card image id/path and template.

## 3b. External pose reference (AI Pose Database)

- If the user asks to reuse poses from the pose database and the agent has MCP access, search with `search_poses`, show a shortlist, then `get_pose` for the chosen item. Use `map: "mannequin"` and `angle: "front"` by default (fall back to an available value). No poseId/angle/map input is required from the user.
- Download only the chosen image into `library/_sources/ref_<...>.<ext>` and treat it as a pose reference source; continue with the normal pose analysis and generation workflow below. The image URL is short-lived; call `get_pose` again if it has expired.
- Or accept a generated share code such as `ai-pose-database:<poseId>?angle=front&map=mannequin` and resolve it internally. A screenshot/local image also works as a generic pose reference when no MCP is available.
- See [pose-database.md](pose-database.md) for the connection, tool and sharing details.

## 4. Analyze the asset library (hair / outfit / shoe / pose)

1. Copy each selected reference into `<libraryDir>/library/_sources/ref_<timestamp>_<random>.<ext>` (keep originals; for remote images fetch only if `allowRemoteImageFetch`). These are the analysis sources; they stay available for the generation step.
2. Use `buildAssetAnalysisPrompt(lang)` with the source images attached in their intended order. The first source is primary. For a single multi-panel image, the **leftmost/first panel** is the primary pose/camera/composition reference; other panels only confirm hairstyle, outfit and shoe details. Never merge multiple poses.
3. The result must match `assets.schema.json`: `summary` plus `hair`, `outfit`, `shoe`, `pose`. Each type has `name`, `nameEn`, `desc`, `prompt`, `tags`, `fields`. `fields` must use exactly the field keys in the schema.
   - Analyze only what is visible; do not invent brands, fabric, cuts or hidden details.
   - Ignore phones, badges, lanyards, tablets, books, cups, bags and other handheld/work props in the analysis and prompts. **Selfie exception:** for a selfie/mirror-selfie primary reference, keep the phone as part of the pose — put the phone-holding hand/phone position in the pose description, set `pose.fields.selfie` to `是`/`Yes`, and keep the phone only in pose assets/renders, not in hair/outfit/shoe assets. Non-selfie poses set `selfie` to `否`/`No`.
   - Outfit may describe its included shoes; shoe describes shoes separately and says "未露出鞋履" when hidden.
   - The English `prompt` is comma-separated fragments for that type only; no identity/background/quality words (for hair/outfit/shoe).
4. Show or save the structured analysis for review. Do not create asset entries until the user accepts the analysis or asks to generate; in fully autonomous use, proceed but keep the same schema.
5. Keep the source list for generation (normally `source.images`); clean it up only after the user no longer needs those sources.

## 5. Generate an asset entry

1. Take the approved analysis type object (for example `analysis.outfit`) and its source list. Use `buildAssetImagePrompt(type, asset, lang)` as the content prompt.
2. Attach the source reference images:
   - `hair`, `outfit`, `shoe`: all unrelated sources of the same character in order.
   - `pose`: **only the first source**; pose is copied from the primary reference. If it is a selfie pose, keep a neutral unbranded smartphone in the mannequin’s hand as part of the pose; otherwise no phone.
   - If using a single collage, the source prompt's leftmost/first-panel rule applies.
3. Generate a single image with the host's image tool. Expected output: 3:4 vertical, warm-white background. Hair uses a smooth featureless off-white mannequin head/shoulders; outfit uses an invisible/ghost mannequin and no person; shoe is a standalone pair with no legs or socks; pose uses a neutral matte-grey featureless jointed mannequin. No text, logo, watermark, border, extra props, mannequins' eyes/face details, or people in the asset image.
4. Save the result as `<libraryDir>/library/<type>/images/<type>_<timestamp>_<random>.<ext>` and read its real dimensions. Optionally make a smaller thumbnail under `library/<type>/thumbs/` (used by the UI) and set its relative path as `thumb`; otherwise leave `thumb` empty.
5. Build the asset entry exactly per [data-model.md](data-model.md): `schemaVersion: 1`, `id`, `type`, `name`, `nameEn`, `desc`, `prompt`, `tags`, `fields`, `image` (relative to `library/`), `thumb`, `width`, `height`, `source` (relative `image`, `images`, `url`), timestamps.
6. Unshift the entry into `library/<type>/index.json` `items`; update its `updatedAt`; update `library/index.json` counts for all four types while preserving the other entries. Validate the files.
7. Report the asset id, type, name and image path. If the user asked for analysis only, do not write an entry.

## 6. Character render

1. Decide identity:
   - Character source: latest `card.imageId` if present, else a chosen `referenceImageId` / primary. The character's card or reference is the **first** attached image.
   - Upload/image source: a user-supplied image (copy it into `images/` if it should persist).
   - Asset-only or text-only render: no identity image. State that in the record.
2. Select any subset of asset types (at most one per type). Use the entry's actual `id`, `name`, `desc`, `prompt`. Do not silently substitute a different asset.
3. Build the prompt with `buildRenderPrompt({ hasReference, hasAssetReferences, character, assets, notes, lang })`.
   - Reference order: identity first, then the selected assets (hair/outfit/shoe/pose).
   - An outfit includes its own shoes unless a separate shoe asset is selected; a selected shoe asset replaces only the shoes, leaving the outfit unchanged.
   - The identity's face/bone structure/skin tone/height/body wins over all asset images. Never copy an asset mannequin's face or pose.
   - No card layout, grids, text, watermark or multiple people. Adult, fully clothed, non-sexualized. If no outfit asset is selected, use a simple everyday outfit — not the card's underwear/short outfit.
   - Use `notes` for scene, lighting, style, framing and other user requirements.
4. Generate one 3:4 image (full or three-quarter body). Save it in `images/<img_id>.<ext>`; measure dimensions.
5. Build the render record per [data-model.md](data-model.md); set `sourceType` (`character`, `upload`, or `none`), `referenceImageId` (identity or null), `assetIds`, `assetLabels`, `notes`, `width`, `height`, `createdAt`. Unshift it into `renders`; keep older records; the UI shows the most recent `maxRecentRenders`.
6. Report the render id and image path. If the host cannot do reference-conditioned generation and the request needs a reference, do not fall back silently.

## 7. Delete or replace

- Delete a character: remove its record, then remove its image files only if no other character or render uses them. Remove its reference/source images from `_sources` only if unused.
- Replace a card: write the new image and card record, then remove the old card image if unused.
- Delete an asset: remove its item from the type index, update both indexes, then delete `image` and `thumb` if nothing else references them. Leave `_sources` unless the user asks to remove sources; then delete only unused source files.
- Delete a render: remove its record, then delete its image and an uploaded identity image if unused. Never delete a character card or reference still used by the character.
- If the user says "delete" about a character/asset, confirm scope when ambiguous; prefer keeping unreferenced files over deleting the wrong one.
