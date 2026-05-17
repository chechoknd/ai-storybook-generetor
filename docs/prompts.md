# Prompt System

## How Prompts Are Built

The `PromptBuilder` class composes scene prompts from structured story data. This ensures visual consistency while allowing each scene to have unique context.

## Prompt Components

Every generated prompt includes:

### 1. Global Style
From the story's `style` field. Applied to all scenes.

### 2. Character Consistency
List of scene characters with their description, appearance, accessories, and colors — included in every prompt so the model reuses the same visual identity.

### 3. Scene-Specific Context
- **Setting**: Where the scene takes place
- **Characters present**: Which characters appear (subset of all story characters)
- **Action**: What's happening
- **Description**: Free-form scene description

## Example

Given this story snippet:

```json
{
  "style": "Children's storybook illustration, 2D digital cartoon, soft pastel colors",
  "characters": [{
    "name": "Rexy",
    "description": "A small, friendly baby T-Rex",
    "appearance": "Round green body, short arms, big expressive eyes...",
    "accessories": "red bandana",
    "colorPalette": "soft green, warm orange, beige, red"
  }],
  "scenes": [{
    "id": 1,
    "description": "Rexy walking in the park",
    "setting": "sunny park with flowers",
    "action": "walking happily"
  }]
}
```

The generated prompt will look like:

```
Children's storybook illustration, 2D digital cartoon, soft pastel colors.
Rexy walking in the park.
Escenario: sunny park with flowers.
Accion: walking happily.
Personajes: Rexy (A small, friendly baby T-Rex, Round green body, short arms, big expressive eyes..., Accesorios: red bandana, Paleta de colores: soft green, warm orange, beige, red).
```

Prompts are truncated at 900 characters by default. Use `--max-prompt-length <chars>` to change that from the CLI.

## Tips for Good Prompts

- Be descriptive about colors, lighting, and mood
- Repeat character details consistently across scenes
- Use the same `style` field for all scenes in a story
- Include environment details (time of day, weather, season)
- Specify the art style clearly (e.g., "storybook illustration", "2D cartoon")
