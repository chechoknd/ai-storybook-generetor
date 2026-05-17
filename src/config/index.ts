import dotenv from "dotenv";
import path from "path";

dotenv.config();

export function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${key}. ` +
        `Copy .env.example to .env and set your ${key}.`
    );
  }
  return value;
}

export const config = {
  nvidia: {
    apiKey: process.env.NVIDIA_API_KEY || "",
    baseUrl:
      process.env.NVIDIA_BASE_URL || "https://ai.api.nvidia.com/v1",
  },
  paths: {
    generated: path.resolve(process.cwd(), "generated"),
    stories: path.resolve(process.cwd(), "src", "stories"),
    prompts: path.resolve(process.cwd(), "src", "prompts"),
  },
} as const;
