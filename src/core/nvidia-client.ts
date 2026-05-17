import { config } from "../config";

export interface NvidiaImageRequest {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  numInferenceSteps?: number;
  guidanceScale?: number;
  seed?: number;
}

export interface NvidiaImageResponse {
  image: string;
  seed?: number;
}

interface NvidiaApiResponse {
  artifacts?: Array<{
    base64?: string;
    seed?: number;
    finishReason?: string;
  }>;
}

export class NvidiaApiClient {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.baseUrl = config.nvidia.baseUrl;
    this.apiKey = config.nvidia.apiKey;
    if (!this.apiKey) {
      throw new Error(
        "Missing required environment variable: NVIDIA_API_KEY. Copy .env.example to .env and set your NVIDIA_API_KEY."
      );
    }
  }

  async generateImage(
    model: string,
    params: NvidiaImageRequest
  ): Promise<NvidiaImageResponse> {
    const modelKey = model.toLowerCase();
    const url = this.buildUrl(modelKey);
    const body = this.buildBody(modelKey, params);

    const response = await this.post(url, body);
    const json = (await response.json()) as NvidiaApiResponse;

    const imageB64 = json.artifacts?.[0]?.base64;
    if (!imageB64) {
      throw new Error(`API response missing image data (model: ${model})`);
    }

    return {
      image: imageB64,
      seed: json.artifacts?.[0]?.seed,
    };
  }

  private buildUrl(modelKey: string): string {
    if (modelKey.includes("sdxl") || modelKey.includes("stable-diffusion")) {
      return `${this.baseUrl}/genai/stabilityai/stable-diffusion-xl`;
    }
    if (modelKey.includes("klein")) {
      return `${this.baseUrl}/genai/black-forest-labs/flux.2-klein-4b`;
    }
    if (modelKey.includes("flux.1-dev") || modelKey.includes("flux1-dev") || modelKey === "flux.1-dev") {
      return `${this.baseUrl}/genai/black-forest-labs/flux.1-dev`;
    }
    return `${this.baseUrl}/genai/black-forest-labs/flux.1-schnell`;
  }

  private buildBody(
    modelKey: string,
    params: NvidiaImageRequest
  ): Record<string, unknown> {
    const isSdxl =
      modelKey.includes("sdxl") || modelKey.includes("stable-diffusion");
    const isFluxDev =
      modelKey.includes("flux.1-dev") || modelKey.includes("flux1-dev");

    if (isSdxl) {
      const textPrompts: Array<Record<string, unknown>> = [
        { text: params.prompt, weight: 1 },
      ];
      if (params.negativePrompt) {
        textPrompts.push({ text: params.negativePrompt, weight: -1 });
      }
      return {
        text_prompts: textPrompts,
        width: params.width ?? 1024,
        height: params.height ?? 1024,
        steps: params.numInferenceSteps ?? 25,
        cfg_scale: params.guidanceScale ?? 5,
        samples: 1,
        ...(params.seed && params.seed > 0 ? { seed: params.seed } : {}),
      };
    }

    return {
      prompt: params.prompt,
      width: params.width ?? 1024,
      height: params.height ?? 1024,
      steps: isFluxDev
        ? Math.min(params.numInferenceSteps ?? 25, 50)
        : Math.min(params.numInferenceSteps ?? 4, 4),
      seed: params.seed ?? 0,
      samples: 1,
      mode: "base",
    };
  }

  private async post(url: string, body: Record<string, unknown>): Promise<Response> {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `NVIDIA API error (${response.status}): ${text}`
      );
    }

    return response;
  }
}
