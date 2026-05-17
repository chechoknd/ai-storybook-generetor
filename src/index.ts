import { config } from "./config";
import { ImageGenerationService } from "./services";
import { loadStory, listGeneratedStories, listGeneratedScenes } from "./utils";
import { PromptBuilder, Story, validateStory } from "./prompts";

interface GenerateCliOptions {
  sceneId?: number;
  model?: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  numInferenceSteps?: number;
  guidanceScale?: number;
  seed?: number;
  maxPromptLength?: number;
}

function parsePositiveInt(value: string, flag: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${flag} must be a positive integer`);
  }
  return parsed;
}

function parsePositiveNumber(value: string, flag: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${flag} must be a positive number`);
  }
  return parsed;
}

function readFlagValue(args: string[], index: number, flag: string): string {
  const value = args[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${flag} requires a value`);
  }
  return value;
}

function parseGenerateOptions(args: string[]): GenerateCliOptions {
  const options: GenerateCliOptions = {};

  for (let i = 0; i < args.length; i++) {
    const flag = args[i];

    switch (flag) {
      case "--scene": {
        const value = readFlagValue(args, i, flag);
        options.sceneId = parsePositiveInt(value, flag);
        i++;
        break;
      }
      case "--model": {
        options.model = readFlagValue(args, i, flag);
        i++;
        break;
      }
      case "--negative-prompt": {
        options.negativePrompt = readFlagValue(args, i, flag);
        i++;
        break;
      }
      case "--width": {
        const value = readFlagValue(args, i, flag);
        options.width = parsePositiveInt(value, flag);
        i++;
        break;
      }
      case "--height": {
        const value = readFlagValue(args, i, flag);
        options.height = parsePositiveInt(value, flag);
        i++;
        break;
      }
      case "--steps": {
        const value = readFlagValue(args, i, flag);
        options.numInferenceSteps = parsePositiveInt(value, flag);
        i++;
        break;
      }
      case "--guidance-scale": {
        const value = readFlagValue(args, i, flag);
        options.guidanceScale = parsePositiveNumber(value, flag);
        i++;
        break;
      }
      case "--seed": {
        const value = readFlagValue(args, i, flag);
        options.seed = parsePositiveInt(value, flag);
        i++;
        break;
      }
      case "--max-prompt-length": {
        const value = readFlagValue(args, i, flag);
        options.maxPromptLength = parsePositiveInt(value, flag);
        i++;
        break;
      }
      default:
        throw new Error(`Unknown option: ${flag}`);
    }
  }

  return options;
}

function loadValidatedStory(storyName: string): Story {
  return validateStory(loadStory(storyName));
}

function selectScenes(story: Story, sceneId?: number) {
  if (!sceneId) {
    return story.scenes;
  }
  const scene = story.scenes.find((s) => s.id === sceneId);
  if (!scene) {
    throw new Error(`Scene with id ${sceneId} not found in story "${story.title}"`);
  }
  return [scene];
}

function printGenerateUsage(): void {
  console.log("Usage:");
  console.log("  npm run generate -- generate <story-file> [options]");
  console.log("  npm run generate -- preview-prompts <story-file> [options]");
  console.log("");
  console.log("Options:");
  console.log("  --scene <id>                 Generate only one scene");
  console.log("  --model <name>               flux.1-schnell, flux.1-dev, flux.2-klein-4b, sdxl");
  console.log("  --width <px>                 Image width, default 1024");
  console.log("  --height <px>                Image height, default 1024");
  console.log("  --seed <number>              Reuse a deterministic seed when supported");
  console.log("  --steps <number>             Inference steps, capped by some models");
  console.log("  --guidance-scale <number>    SDXL guidance scale");
  console.log("  --max-prompt-length <chars>  Prompt truncation limit, default 900");
  console.log("  --negative-prompt <text>     Override the default negative prompt");
}

async function main() {
  const action = process.argv[2];
  const storyName = process.argv[3];
  const generateArgs = process.argv.slice(4);

  switch (action) {
    case "generate": {
      if (!storyName) {
        printGenerateUsage();
        process.exit(1);
      }

      const options = parseGenerateOptions(generateArgs);
      const storyData = loadValidatedStory(storyName);
      const service = new ImageGenerationService();
      const scenesToGenerate = options.sceneId ? 1 : storyData.scenes.length;

      console.log(`Generating illustrations for: "${storyData.title}"`);
      console.log(`Scenes to generate: ${scenesToGenerate}`);
      if (options.sceneId) {
        console.log(`Scene selected: ${options.sceneId}`);
      }
      if (options.model) {
        console.log(`Model: ${options.model}`);
      }
      console.log("");

      const results = options.sceneId
        ? [
            await service.generateSceneImage({
              story: storyData,
              sceneId: options.sceneId,
              model: options.model,
              negativePrompt: options.negativePrompt,
              width: options.width,
              height: options.height,
              numInferenceSteps: options.numInferenceSteps,
              guidanceScale: options.guidanceScale,
              seed: options.seed,
              maxPromptLength: options.maxPromptLength,
            }),
          ]
        : await service.generateAllScenes({
            story: storyData,
            model: options.model,
            negativePrompt: options.negativePrompt,
            width: options.width,
            height: options.height,
            numInferenceSteps: options.numInferenceSteps,
            guidanceScale: options.guidanceScale,
            seed: options.seed,
            maxPromptLength: options.maxPromptLength,
          });

      if (options.sceneId) {
        service.writeSceneManifest(storyData, results[0]);
      }

      console.log("");
      console.log("Done! Generated images:");
      for (const result of results) {
        console.log(`  ${result.imagePath}`);
        console.log(`  ${result.promptPath}`);
      }
      console.log("  story-generation.json");
      break;
    }

    case "preview-prompts": {
      if (!storyName) {
        printGenerateUsage();
        process.exit(1);
      }

      const options = parseGenerateOptions(generateArgs);
      const storyData = loadValidatedStory(storyName);
      const scenes = selectScenes(storyData, options.sceneId);
      const builder = new PromptBuilder(storyData, {
        maxPromptLength: options.maxPromptLength,
      });

      console.log(`Previewing prompts for: "${storyData.title}"`);
      console.log(`Scenes: ${scenes.length}`);
      console.log("");

      for (const scene of scenes) {
        console.log(`--- Scene ${scene.id} ---`);
        console.log(builder.buildFullPrompt(scene));
        console.log("");
      }
      break;
    }

    case "list": {
      const stories = listGeneratedStories();
      if (stories.length === 0) {
        console.log("No generated stories found.");
        console.log("Run: npm run generate -- generate trex-strangers.json");
        break;
      }
      console.log("Generated stories:");
      for (const s of stories) {
        console.log(`  ${s}/`);
        const scenes = listGeneratedScenes(s);
        for (const sc of scenes) {
          console.log(`    ${sc}`);
        }
      }
      break;
    }

    case "info": {
      console.log("AI Storybook Generator v0.1.0");
      console.log(`Generated images dir: ${config.paths.generated}`);
      console.log(`Stories dir: ${config.paths.stories}`);
      console.log(`NVIDIA API Base URL: ${config.nvidia.baseUrl}`);
      break;
    }

    default: {
      console.log("AI Storybook Generator");
      console.log("");
      console.log("Usage:");
      console.log("  npm run generate -- generate <story-file>   Generate images for a story");
      console.log("  npm run generate -- generate <story-file> --scene <id>");
      console.log("  npm run generate -- preview-prompts <story-file>");
      console.log("  npm run generate -- list                    List generated images");
      console.log("  npm run generate -- info                    Show configuration info");
      console.log("");
      console.log("Quick start:");
      console.log("  1. Copy .env.example to .env and add your NVIDIA_API_KEY");
      console.log("  2. npm run generate -- generate trex-strangers.json");
      break;
    }
  }
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
