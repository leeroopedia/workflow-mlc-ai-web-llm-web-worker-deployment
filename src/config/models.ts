/**
 * Model configuration and selection utilities.
 *
 * Defines the set of recommended models for Web Worker deployment and
 * provides helpers for building the model selector UI.
 */

/** Descriptor for a model option shown in the UI. */
export interface ModelOption {
  /** Model ID accepted by CreateWebWorkerMLCEngine. */
  id: string;
  /** Human-readable label. */
  label: string;
  /** Approximate download size. */
  size: string;
}

/**
 * Curated list of models that work well for browser-based inference.
 * Smaller quantised variants are listed first for faster first-run experience.
 */
export const RECOMMENDED_MODELS: ModelOption[] = [
  {
    id: "Llama-3.2-1B-Instruct-q4f32_1-MLC",
    label: "Llama 3.2 1B Instruct (q4f32)",
    size: "~800 MB",
  },
  {
    id: "Llama-3.2-3B-Instruct-q4f16_1-MLC",
    label: "Llama 3.2 3B Instruct (q4f16)",
    size: "~2 GB",
  },
  {
    id: "Phi-3.5-mini-instruct-q4f32_1-MLC-1k",
    label: "Phi-3.5 Mini Instruct (q4f32, 1k ctx)",
    size: "~2 GB",
  },
  {
    id: "gemma-2-2b-it-q4f32_1-MLC-1k",
    label: "Gemma 2 2B IT (q4f32, 1k ctx)",
    size: "~1.5 GB",
  },
  {
    id: "Qwen2.5-1.5B-Instruct-q4f32_1-MLC",
    label: "Qwen 2.5 1.5B Instruct (q4f32)",
    size: "~1 GB",
  },
  {
    id: "Llama-3.1-8B-Instruct-q4f32_1-MLC",
    label: "Llama 3.1 8B Instruct (q4f32)",
    size: "~4 GB",
  },
];

/** Default model used when none is explicitly selected. */
export const DEFAULT_MODEL_ID = RECOMMENDED_MODELS[0].id;
