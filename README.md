# AI Storybook Generator

> An MVP pipeline for generating illustrated children's stories using NVIDIA AI endpoints.

## Overview

This project connects to NVIDIA-hosted AI image generation models to create illustrated storybooks from structured JSON story definitions. It handles prompt construction (including character consistency), API communication, and local image asset organization.

## Architecture

```
src/
  config/          Environment variables and paths
  core/            NVIDIA API client
  prompts/         Story types, prompt builder
  services/        Image generation orchestration
  stories/         JSON story definitions
  utils/           File operations helpers
generated/         Output directory for images
docs/              Documentation
```

### Data Flow

1. A story is defined as a JSON file in `src/stories/`
2. The `PromptBuilder` constructs detailed prompts combining style, character, and scene info
3. The `ImageGenerationService` sends prompts to the NVIDIA API via the `NvidiaApiClient`
4. Generated images are saved to `generated/<story-title>/scene-XX.png`

## Setup

### Prerequisites

- Node.js 18+ (for native `fetch` support)
- An NVIDIA AI API key from [build.nvidia.com](https://build.nvidia.com/)

### Installation

```bash
npm install
```

### Configuration

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
2. Edit `.env` and add your NVIDIA API key:
   ```
   NVIDIA_API_KEY=nvidia_xxxxxxxxxxxxxxxxxxxxx
   ```

**Security**: The `.env` file is listed in `.gitignore` and will never be committed. Never share your API key or commit it to version control.

## Usage

### Generate images for a story

```bash
npm run generate -- generate trex-strangers.json
```

This generates all scenes for the example story and saves them to `generated/trex-learns-about-strangers/`.

### List generated images

```bash
npm run generate -- list
```

### Show configuration info

```bash
npm run generate -- info
```

## Story Format

Stories are JSON files placed in `src/stories/`. Example:

```json
{
  "title": "T-Rex Learns About Strangers",
  "style": "Children's storybook illustration, 2D digital cartoon...",
  "characters": [
    {
      "name": "Rexy",
      "description": "A small, friendly baby T-Rex",
      "appearance": "Round green body, short arms, big expressive eyes...",
      "accessories": "red bandana around the neck",
      "colorPalette": "soft green, warm orange, beige, red"
    }
  ],
  "scenes": [
    {
      "id": 1,
      "description": "Rexy is walking happily in a sunny park...",
      "setting": "bright sunny park with green grass...",
      "characters": ["Rexy"],
      "action": "walking happily, looking around curiously"
    }
  ]
}
```

## Prompt System

The `PromptBuilder` constructs prompts from story data:

- **Global style**: The `style` field defines the art style for all scenes
- **Character descriptions**: Each character has `description`, `appearance`, `accessories`, and `colorPalette`
- **Consistency block**: Every prompt includes character consistency instructions
- **Scene context**: Each scene adds setting, action, and character presence details

This ensures the same characters, accessories, and palette appear throughout all generated images.

## Adding a New Story

1. Create a new JSON file in `src/stories/` following the format above
2. Run: `npm run generate -- generate your-story.json`

Useful generation options:

```bash
npm run generate -- generate your-story.json --scene 3
npm run generate -- generate your-story.json --model sdxl --width 1024 --height 1024 --seed 12345 --steps 30
npm run generate -- generate your-story.json --max-prompt-length 1600
npm run generate -- preview-prompts your-story.json --scene 3
```

Each generated image also writes a matching `scene-XX-prompt.txt` file with the prompt and generation settings used.
Each run writes `story-generation.json` with structured metadata for the generated scenes. Story files are validated before prompts are previewed or images are generated.

## Available Models

The default model is `flux.1-schnell` (fast, 4 inference steps). You can also use:

- `sdxl` — Stable Diffusion XL (25 steps, higher quality but slower)
- `flux.2-klein-4b` — Flux 2 klein variant

To change the model per run, pass it from the CLI with `--model`.

**Note**: Images are saved as `.png` files but the API may return JPEG-compressed data. This is normal — the files open correctly in any image viewer.

## Project Status

MVP phase — focused on image generation foundations. Future phases may add story generation via LLM agents, consistency memory, narration, and video output.
