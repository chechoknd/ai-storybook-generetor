import fs from "fs";
import path from "path";
import { config } from "../config";

export function loadStory(filename: string): Record<string, unknown> {
  const storyPath = path.join(config.paths.stories, filename);
  if (!fs.existsSync(storyPath)) {
    throw new Error(`Story file not found: ${storyPath}`);
  }
  const content = fs.readFileSync(storyPath, "utf-8");
  return JSON.parse(content);
}

export function listGeneratedStories(): string[] {
  const dir = config.paths.generated;
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((entry) => {
    const fullPath = path.join(dir, entry);
    return fs.statSync(fullPath).isDirectory();
  });
}

export function listGeneratedScenes(storyName: string): string[] {
  const storyDir = path.join(config.paths.generated, storyName);
  if (!fs.existsSync(storyDir)) return [];
  return fs
    .readdirSync(storyDir)
    .filter((f) => f.endsWith(".png"))
    .sort();
}
