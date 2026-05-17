# Architecture Overview

## Clean Architecture Layers

```
┌────────────────────────────────────────┐
│           Entry Point (index.ts)       │  CLI dispatch
├────────────────────────────────────────┤
│            Services Layer              │  ImageGenerationService
├────────────────────────────────────────┤
│         Core / Domain Layer            │  NvidiaApiClient, Story types, PromptBuilder
├────────────────────────────────────────┤
│         Config & Utils                 │  Environment, file ops
└────────────────────────────────────────┘
```

## Module Responsibilities

### `src/config/index.ts`
Loads environment variables via dotenv. Exposes a frozen `config` object with NVIDIA credentials and file paths. Throws on missing required variables.

### `src/core/nvidia-client.ts`
Reusable HTTP client for NVIDIA AI image generation API. Handles authentication, request construction, response parsing, and base64/image URL fetching.

### `src/prompts/`
- `types.ts` — TypeScript interfaces for `Story`, `Character`, `Scene`
- `prompt-builder.ts` — Composes structured prompts from story data, ensuring character consistency across scenes

### `src/services/image-generation.ts`
Orchestrates the full generation flow: builds prompts via `PromptBuilder`, sends requests via `NvidiaApiClient`, saves images to organized directories.

### `src/utils/file-utils.ts`
File system helpers for loading story JSON files and listing generated assets.

## Key Design Decisions

1. **No external HTTP library**: Uses Node.js 18+ native `fetch` to avoid adding `axios` as a dependency
2. **No framework**: Pure TypeScript — easy to understand and extend
3. **Base64 images**: The API returns images as base64 strings, avoiding extra download round-trips
4. **Sanitized directory names**: Story titles are sanitized to safe filesystem paths

## Output Structure

```
generated/
  t-rex-learns-about-strangers/
    scene-01.png
    scene-02.png
    scene-03.png
    scene-04.png
```

## Error Handling

- Missing `NVIDIA_API_KEY`: throws when image generation initializes the NVIDIA client
- API errors: logged with status code and response body
- Missing story files: descriptive error with full path
- Network errors: propagated from fetch with clear messages
