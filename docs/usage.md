# How to Create a New Story

You create stories as JSON files inside `src/stories/`. Each file defines the art style, characters, and scenes — then the system generates one PNG per scene inside `generated/<story-title>/`.

---

## Step 1: Create the JSON file

Create a file in `src/stories/`, for example `src/stories/my-story.json`:

```json
{
  "title": "The Little Robot Who Learned to Dance",
  "style": "Children's storybook illustration, 2D digital cartoon, warm colors, soft lighting, cute and friendly art style",
  "characters": [
    {
      "name": "Beep",
      "description": "A small, curious robot",
      "appearance": "Silver rounded body, one big blue eye (screen), short metal arms and legs, antenna on head with a glowing yellow tip, wired joints",
      "accessories": "red bow tie",
      "colorPalette": "silver, blue, yellow, red"
    },
    {
      "name": "Nova",
      "description": "A kind girl who builds robots",
      "appearance": "Young girl with curly brown hair in a ponytail, wearing a purple mechanic apron over a yellow dress, safety goggles on forehead, freckles",
      "accessories": "purple mechanic apron, yellow dress, pink sneakers",
      "colorPalette": "brown, purple, yellow, pink"
    }
  ],
  "scenes": [
    {
      "id": 1,
      "description": "Beep stands still in a cozy workshop while Nova tries to teach him to dance, showing a gentle spin",
      "setting": "cozy workshop with tools on the wall, a workbench, warm lamp light, wooden floor",
      "characters": ["Beep", "Nova"],
      "action": "Nova spinning gracefully, Beep watching with his blue eye glowing"
    },
    {
      "id": 2,
      "description": "Beep attempts his first dance move, arms raised awkwardly, Nova clapping happily",
      "setting": "same workshop, golden afternoon light coming through a window",
      "characters": ["Beep", "Nova"],
      "action": "Beep wobbling with arms up, Nova clapping and smiling"
    },
    {
      "id": 3,
      "description": "Beep and Nova dancing together in the workshop, Beep's bow tie glowing, both laughing",
      "setting": "workshop at sunset, warm orange light, tools and parts scattered around",
      "characters": ["Beep", "Nova"],
      "action": "both dancing, Beep's red bow tie slightly glowing, Nova laughing"
    }
  ]
}
```

---

## Step 2: Generate the images

```bash
npm run generate -- generate my-story.json
```

To generate a single scene:

```bash
npm run generate -- generate my-story.json --scene 2
```

To preview prompts without calling the NVIDIA API:

```bash
npm run generate -- preview-prompts my-story.json
npm run generate -- preview-prompts my-story.json --scene 2 --max-prompt-length 1600
```

To control model, size, seed, steps, or prompt length:

```bash
npm run generate -- generate my-story.json --model sdxl --width 1024 --height 1024 --seed 12345 --steps 30 --max-prompt-length 1600
```

**Expected output (terminal):**

```
Generating illustrations for: "The Little Robot Who Learned to Dance"
Scenes to generate: 3

Done! Generated images:
  /home/user/project/generated/the-little-robot-who-learned-to-dance/scene-01.png
  /home/user/project/generated/the-little-robot-who-learned-to-dance/scene-02.png
  /home/user/project/generated/the-little-robot-who-learned-to-dance/scene-03.png
```

---

## Step 3: View the images

The images are saved **locally on your computer** as PNG files. They are **not uploaded to any website**.

To view them:

| Method | How |
|---|---|
| File explorer | Navigate to `generated/the-little-robot-who-learned-to-dance/` and double-click any PNG |
| Terminal | `open generated/the-little-robot-who-learned-to-dance/` (macOS) or `xdg-open generated/the-little-robot-who-learned-to-dance/` (Linux) |
| VS Code | Drag the folder into VS Code's explorer and click the PNG files |

---

## Output Structure

After generation, your project will look like this:

```
generated/
  t-rex-learns-about-strangers/
    scene-01.png
    scene-02.png
    scene-03.png
    scene-04.png
  the-little-robot-who-learned-to-dance/
    scene-01.png
    scene-01-prompt.txt
    scene-02.png
    scene-02-prompt.txt
    scene-03.png
    scene-03-prompt.txt
    story-generation.json
```

Each story gets its own folder named after the sanitized title. Files are named `scene-XX.png` where `XX` is the scene id (zero-padded).
Each generated scene also gets a `scene-XX-prompt.txt` file with the prompt, negative prompt, model, size, seed, and prompt limit used for that image.
The `story-generation.json` manifest stores the same generation metadata for the latest run in structured JSON.

---

## Character Consistency Rules

To keep the same character looking the same across scenes:

1. **Keep `name` identical** in every `characters[]` entry (used internally for matching)
2. **Reference characters by name** in `scene.characters[]` array
3. **Repeat appearance details** — the system includes all character info in every scene prompt
4. **Use the same `style` field** for the whole story

---

## Story Validation

Before generating or previewing prompts, the CLI validates the story JSON. It checks:

- `title` and `style` are non-empty strings
- `characters` and `scenes` are non-empty arrays
- every character has `name`, `description`, and `appearance`
- character names are unique
- every scene has a positive integer `id` and a `description`
- scene ids are unique
- `scene.characters[]` references known character names

If validation fails, the command stops before calling the API and prints the invalid fields.

---

## CLI Commands Reference

```bash
npm run generate -- generate <filename>                         # Generate all scenes
npm run generate -- generate <filename> --scene <id>            # Generate one scene
npm run generate -- generate <filename> --model sdxl            # Use a specific model
npm run generate -- generate <filename> --width 1024 --height 1024
npm run generate -- generate <filename> --seed 12345
npm run generate -- generate <filename> --steps 30
npm run generate -- generate <filename> --max-prompt-length 1600
npm run generate -- generate <filename> --negative-prompt "blurry, text, watermark"
npm run generate -- preview-prompts <filename>                  # Print prompts without generating images
npm run generate -- preview-prompts <filename> --scene <id>     # Preview one scene prompt
npm run generate -- list                                        # Show generated PNG scenes
npm run generate -- info                                        # Show configuration paths and API base URL
npm run build                                                   # Compile TypeScript
```
