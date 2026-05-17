import { Story } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function optionalStringIsValid(value: unknown): boolean {
  return value === undefined || isNonEmptyString(value);
}

export function validateStory(value: unknown): Story {
  const errors: string[] = [];

  if (!isRecord(value)) {
    throw new Error("Story JSON must be an object.");
  }

  if (!isNonEmptyString(value.title)) {
    errors.push("title must be a non-empty string");
  }
  if (!isNonEmptyString(value.style)) {
    errors.push("style must be a non-empty string");
  }
  if (!Array.isArray(value.characters) || value.characters.length === 0) {
    errors.push("characters must be a non-empty array");
  }
  if (!Array.isArray(value.scenes) || value.scenes.length === 0) {
    errors.push("scenes must be a non-empty array");
  }

  const characterNames = new Set<string>();
  if (Array.isArray(value.characters)) {
    value.characters.forEach((character, index) => {
      const path = `characters[${index}]`;
      if (!isRecord(character)) {
        errors.push(`${path} must be an object`);
        return;
      }

      if (!isNonEmptyString(character.name)) {
        errors.push(`${path}.name must be a non-empty string`);
      } else if (characterNames.has(character.name)) {
        errors.push(`${path}.name duplicates "${character.name}"`);
      } else {
        characterNames.add(character.name);
      }

      if (!isNonEmptyString(character.description)) {
        errors.push(`${path}.description must be a non-empty string`);
      }
      if (!isNonEmptyString(character.appearance)) {
        errors.push(`${path}.appearance must be a non-empty string`);
      }
      if (!optionalStringIsValid(character.accessories)) {
        errors.push(`${path}.accessories must be a non-empty string when provided`);
      }
      if (!optionalStringIsValid(character.colorPalette)) {
        errors.push(`${path}.colorPalette must be a non-empty string when provided`);
      }
    });
  }

  const sceneIds = new Set<number>();
  if (Array.isArray(value.scenes)) {
    value.scenes.forEach((scene, index) => {
      const path = `scenes[${index}]`;
      if (!isRecord(scene)) {
        errors.push(`${path} must be an object`);
        return;
      }

      if (!Number.isInteger(scene.id) || Number(scene.id) <= 0) {
        errors.push(`${path}.id must be a positive integer`);
      } else if (sceneIds.has(scene.id as number)) {
        errors.push(`${path}.id duplicates ${scene.id}`);
      } else {
        sceneIds.add(scene.id as number);
      }

      if (!isNonEmptyString(scene.description)) {
        errors.push(`${path}.description must be a non-empty string`);
      }
      if (!optionalStringIsValid(scene.setting)) {
        errors.push(`${path}.setting must be a non-empty string when provided`);
      }
      if (!optionalStringIsValid(scene.action)) {
        errors.push(`${path}.action must be a non-empty string when provided`);
      }

      if (scene.characters !== undefined) {
        if (!Array.isArray(scene.characters)) {
          errors.push(`${path}.characters must be an array when provided`);
        } else {
          scene.characters.forEach((name, charIndex) => {
            if (!isNonEmptyString(name)) {
              errors.push(`${path}.characters[${charIndex}] must be a non-empty string`);
            } else if (characterNames.size > 0 && !characterNames.has(name)) {
              errors.push(`${path}.characters[${charIndex}] references unknown character "${name}"`);
            }
          });
        }
      }
    });
  }

  if (errors.length > 0) {
    throw new Error(`Invalid story JSON:\n- ${errors.join("\n- ")}`);
  }

  return value as unknown as Story;
}
