import fs from "fs";
import path from "path";
import { config } from "../config";
import { NvidiaApiClient, NvidiaImageRequest } from "../core";
import { PromptBuilder, Story } from "../prompts";

export interface GenerateImageParams {
  story: Story;
  sceneId: number;
  model?: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  numInferenceSteps?: number;
  guidanceScale?: number;
  seed?: number;
  maxPromptLength?: number;
}

export interface GeneratedSceneResult {
  sceneId: number;
  imagePath: string;
  promptPath: string;
  prompt: string;
  negativePrompt: string;
  model: string;
  width: number;
  height: number;
  requestedSeed?: number;
  returnedSeed?: number;
  numInferenceSteps?: number;
  guidanceScale?: number;
  maxPromptLength: number;
}

interface StoryGenerationManifest {
  storyTitle: string;
  generatedAt: string;
  scenes: Array<{
    sceneId: number;
    status: "success";
    imagePath: string;
    promptPath: string;
    model: string;
    width: number;
    height: number;
    requestedSeed?: number;
    returnedSeed?: number;
    numInferenceSteps?: number;
    guidanceScale?: number;
    maxPromptLength: number;
    prompt: string;
    negativePrompt: string;
  }>;
}

const DEFAULT_NEGATIVE_PROMPT =
  "blurry, low quality, distorted anatomy, extra limbs, malformed hands, unreadable text, watermark, logo, scary, dark, realistic horror, photorealistic";
const DEFAULT_WIDTH = 1024;
const DEFAULT_HEIGHT = 1024;
const DEFAULT_MAX_PROMPT_LENGTH = 900;
const MAX_IMAGE_ATTEMPTS = 3;

function sanitizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function buildStoryOutputDir(story: Story): string {
  return path.join(config.paths.generated, sanitizeName(story.title));
}

function writeManifest(story: Story, outputDir: string, results: GeneratedSceneResult[]): string {
  const manifest: StoryGenerationManifest = {
    storyTitle: story.title,
    generatedAt: new Date().toISOString(),
    scenes: results.map((result) => ({
      sceneId: result.sceneId,
      status: "success",
      imagePath: result.imagePath,
      promptPath: result.promptPath,
      model: result.model,
      width: result.width,
      height: result.height,
      requestedSeed: result.requestedSeed,
      returnedSeed: result.returnedSeed,
      numInferenceSteps: result.numInferenceSteps,
      guidanceScale: result.guidanceScale,
      maxPromptLength: result.maxPromptLength,
      prompt: result.prompt,
      negativePrompt: result.negativePrompt,
    })),
  };
  const manifestPath = path.join(outputDir, "story-generation.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  return manifestPath;
}

function minExpectedImageBytes(width: number, height: number): number {
  return Math.max(4000, Math.floor(width * height * 0.02));
}

function randomSeed(): number {
  return Math.floor(Math.random() * 4_294_967_295);
}

export class ImageGenerationService {
  private client: NvidiaApiClient;

  constructor() {
    this.client = new NvidiaApiClient();
  }

  async generateSceneImage(params: GenerateImageParams): Promise<GeneratedSceneResult> {
    const {
      story,
      sceneId,
      model = "flux.1-schnell",
      negativePrompt = DEFAULT_NEGATIVE_PROMPT,
      width,
      height,
      numInferenceSteps,
      guidanceScale,
      seed,
      maxPromptLength,
    } = params;
    const finalWidth = width ?? DEFAULT_WIDTH;
    const finalHeight = height ?? DEFAULT_HEIGHT;
    const finalMaxPromptLength = maxPromptLength ?? DEFAULT_MAX_PROMPT_LENGTH;

    const scene = story.scenes.find((s) => s.id === sceneId);
    if (!scene) {
      throw new Error(`Scene with id ${sceneId} not found in story "${story.title}"`);
    }

    const builder = new PromptBuilder(story, { maxPromptLength: finalMaxPromptLength });
    const prompt = builder.buildFullPrompt(scene);
    const fallbackPrompt = builder.buildFallbackPrompt(scene);

    const outputDir = buildStoryOutputDir(story);
    ensureDir(outputDir);

    const request: NvidiaImageRequest = {
      prompt,
      negativePrompt,
      width: finalWidth,
      height: finalHeight,
      numInferenceSteps,
      guidanceScale,
      seed,
    };

    const filename = `scene-${String(sceneId).padStart(2, "0")}.png`;
    const outputPath = path.join(outputDir, filename);

    let result;
    let buffer: Buffer | undefined;
    let finalPrompt = prompt;
    const minBytes = minExpectedImageBytes(finalWidth, finalHeight);

    for (let attempt = 1; attempt <= MAX_IMAGE_ATTEMPTS; attempt++) {
      if (seed === undefined) {
        request.seed = randomSeed();
      }
      if (attempt > 1) {
        request.prompt = fallbackPrompt;
      }
      finalPrompt = request.prompt;
      result = await this.client.generateImage(model, request);
      buffer = Buffer.from(result.image, "base64");

      if (buffer.length >= minBytes) {
        break;
      }

      if (attempt === MAX_IMAGE_ATTEMPTS) {
        throw new Error(
          `Generated image for scene ${sceneId} is suspiciously small (${buffer.length} bytes, expected at least ${minBytes}). It may be black or empty. Try a shorter prompt, another model, or regenerate the scene.`
        );
      }
    }

    if (!result || !buffer) {
      throw new Error(`Image generation failed for scene ${sceneId}`);
    }

    fs.writeFileSync(outputPath, buffer);

    const promptOutputPath = path.join(
      outputDir,
      `scene-${String(sceneId).padStart(2, "0")}-prompt.txt`
    );
    const promptMetadata = [
      `Story: ${story.title}`,
      `Scene: ${sceneId}`,
      `Model: ${model}`,
      `Width: ${finalWidth}`,
      `Height: ${finalHeight}`,
      seed !== undefined ? `Seed requested: ${seed}` : undefined,
      result.seed !== undefined ? `Seed returned: ${result.seed}` : undefined,
      numInferenceSteps !== undefined ? `Steps: ${numInferenceSteps}` : undefined,
      guidanceScale !== undefined ? `Guidance scale: ${guidanceScale}` : undefined,
      `Max prompt length: ${finalMaxPromptLength}`,
      "",
      "Prompt:",
      finalPrompt,
      finalPrompt !== prompt ? `\nOriginal prompt:\n${prompt}` : undefined,
      "",
      "Negative prompt:",
      negativePrompt,
      "",
    ]
      .filter((line) => line !== undefined)
      .join("\n");
    fs.writeFileSync(promptOutputPath, promptMetadata, "utf-8");

    return {
      sceneId,
      imagePath: outputPath,
      promptPath: promptOutputPath,
      prompt: finalPrompt,
      negativePrompt,
      model,
      width: finalWidth,
      height: finalHeight,
      requestedSeed: seed,
      returnedSeed: result.seed,
      numInferenceSteps,
      guidanceScale,
      maxPromptLength: finalMaxPromptLength,
    };
  }

  async generateAllScenes(params: Omit<GenerateImageParams, "sceneId">): Promise<GeneratedSceneResult[]> {
    const results: GeneratedSceneResult[] = [];
    for (const scene of params.story.scenes) {
      const result = await this.generateSceneImage({
        ...params,
        sceneId: scene.id,
      });
      results.push(result);
    }
    writeManifest(params.story, buildStoryOutputDir(params.story), results);
    return results;
  }

  writeSceneManifest(story: Story, result: GeneratedSceneResult): string {
    return writeManifest(story, buildStoryOutputDir(story), [result]);
  }
}
