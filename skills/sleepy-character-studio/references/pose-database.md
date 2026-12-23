# External pose database (AI Pose Database)

The pose database has an MCP server for searching and retrieving approved pose references. Use the agent's MCP connection when available; otherwise use the DSH plugin's External pose library tab or accept a share code / screenshot from the user.

- Site: `https://ai-pose-database.pages.dev`
- MCP setup page (after sign-in): `https://ai-pose-database.pages.dev/mcp`
- Endpoint shown there: `https://ai-pose-database-mcp.agiaibusi.workers.dev/mcp`
- The user supplies the MCP token value from that setup page (not the login password and without a `Bearer` prefix). Never ask the user to type poseId/angle/map; resolve and preview poses for them.

## MCP tools

- `list_categories` — categories and counts.
- `search_poses` — keyword/category/angle/map search (max 50 results; display a shortlist for the user to choose from).
- `get_pose` — one chosen pose: name, angle/map, tags, `prompt_ja`/`prompt_en`, and a short-lived image URL. Use `map: "mannequin"` by default and `angle: "front"` when available; fall back to an available map/angle and tell the user.

## Import as pose reference

1. Search and show candidates to the user; do not import until the user chooses one.
2. `get_pose` for the chosen pose. Download that image (prefer `mannequin`) into `_sources/ref_<...>.<ext>` using the normal source path.
3. Import it as a pose reference source. Then use the normal `buildAssetAnalysisPrompt(lang)` → pose fields → `buildAssetImagePrompt('pose', asset, lang)` workflow. Do not treat the database line-art mannequin as a finished portrait or copy its background/text.
4. When a host supports source metadata, keep the pose id/angle/map as optional metadata (e.g. `source.external`); otherwise keep it in your notes. The stored URL should be the source site, not the expiring signed image URL.
5. If the image URL expires before download, call `get_pose` again for a fresh URL.

## Sharing without user-entered fields

The plugin generates share codes for a selected pose:

```text
ai-pose-database:<poseId>?angle=<front|diag|side|high|low>&map=<mannequin|depth|openpose|canny>
```

A user can paste one into the plugin's External pose library tab or give it to an agent. Parse it internally, call `get_pose`, show the preview, and import on confirmation. This is an internal/transport format; do not ask users to author it.

## If the agent has no MCP connection

- Ask the user to sign in to the pose site and copy the MCP token/setup, or paste a share code.
- As a zero-config fallback, accept a screenshot or local image as a generic pose reference and continue with the normal analysis workflow. No source metadata is required for that fallback.
