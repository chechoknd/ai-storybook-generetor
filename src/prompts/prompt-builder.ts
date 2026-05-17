import { Story, Scene } from "./types";

const DEFAULT_MAX_PROMPT_LENGTH = 900;
const STYLE_LIMIT = 115;
const DESCRIPTION_LIMIT = 170;
const SETTING_LIMIT = 95;
const ACTION_LIMIT = 95;
const APPEARANCE_LIMIT = 72;
const ACCESSORY_LIMIT = 32;
const COLOR_LIMIT = 35;

export interface PromptBuilderOptions {
  maxPromptLength?: number;
}

export class PromptBuilder {
  private story: Story;
  private maxPromptLength: number;

  constructor(story: Story, options: PromptBuilderOptions = {}) {
    this.story = story;
    this.maxPromptLength = options.maxPromptLength ?? DEFAULT_MAX_PROMPT_LENGTH;
  }

  buildFullPrompt(scene: Scene): string {
    const characterNames = scene.characters ?? this.story.characters.map((c) => c.name);
    const sceneChars = this.buildCompactCharacterBlock(characterNames);

    let parts = this.buildPromptParts(scene, sceneChars);

    let prompt = parts.filter(Boolean).join(". ");

    if (prompt.length > this.maxPromptLength) {
      parts = this.buildPromptParts(scene, this.buildMinimalCharacterBlock(characterNames));
      prompt = parts.filter(Boolean).join(". ");
    }

    if (prompt.length > this.maxPromptLength) {
      prompt = this.compactText(prompt, this.maxPromptLength);
    }

    return prompt;
  }

  buildFallbackPrompt(scene: Scene): string {
    const characterNames = scene.characters ?? this.story.characters.map((c) => c.name);
    const characters = characterNames
      .map((name) => {
        const char = this.story.characters.find((c) => c.name === name);
        if (!char) return name;
        return `${char.name}: ${this.compactText(char.appearance, 55)}`;
      })
      .join(", ");

    const parts = [
      "Bright colorful children's storybook illustration, cute friendly characters, warm soft light, clear non-dark image",
      this.compactText(scene.description, 150),
      scene.setting ? this.compactText(scene.setting, 90) : "",
      characters ? `Characters: ${characters}` : "",
    ];

    return parts.filter(Boolean).join(". ");
  }

  private buildPromptParts(scene: Scene, characterBlock: string): string[] {
    return [
      `Estilo: ${this.compactText(
        this.story.style.replace(/Ilustración/i, "Ilustracion").replace(/libro de cuentos/i, "cuento"),
        STYLE_LIMIT
      )}`,
      `Escena: ${this.compactText(scene.description, DESCRIPTION_LIMIT)}`,
      scene.setting ? `Escenario: ${this.compactText(scene.setting, SETTING_LIMIT)}` : "",
      scene.action ? `Accion: ${this.compactText(scene.action, ACTION_LIMIT)}` : "",
      characterBlock,
    ];
  }

  private buildCompactCharacterBlock(characterNames: string[]): string {
    const chars = characterNames
      .map((name) => {
        const char = this.story.characters.find((c) => c.name === name);
        if (!char) return name;

        const details = [
          this.compactText(char.appearance, APPEARANCE_LIMIT),
          char.accessories ? this.compactText(char.accessories, ACCESSORY_LIMIT) : "",
          char.colorPalette ? this.compactText(char.colorPalette, COLOR_LIMIT) : "",
        ]
          .filter(Boolean)
          .join(", ");

        return `${char.name}: ${details}`;
      })
      .join(", ");

    return chars ? `Personajes: ${chars}.` : "";
  }

  private buildMinimalCharacterBlock(characterNames: string[]): string {
    const chars = characterNames
      .map((name) => {
        const char = this.story.characters.find((c) => c.name === name);
        if (!char) return name;
        const details = [
          this.compactText(char.appearance, 45),
          char.accessories ? this.compactText(char.accessories, 22) : "",
          char.colorPalette ? this.compactText(char.colorPalette, 24) : "",
        ]
          .filter(Boolean)
          .join(", ");
        return `${char.name}: ${details}`;
      })
      .join(", ");

    return chars ? `Personajes: ${chars}.` : "";
  }

  private compactText(text: string, maxLength: number): string {
    const normalized = text.trim();
    if (normalized.length <= maxLength) {
      return normalized;
    }

    const compacted = normalized
      .slice(0, maxLength)
      .split(" ")
      .slice(0, -1)
      .join(" ")
      .replace(/[,\s.]+$/g, "");
    return compacted.endsWith(".") ? compacted : `${compacted}.`;
  }
}
