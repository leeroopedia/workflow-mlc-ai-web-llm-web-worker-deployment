/**
 * Engine creation utilities.
 *
 * Wraps the Web-LLM factory functions and provides a single entry point
 * for creating a WebWorkerMLCEngine with sensible defaults.
 */

import {
  CreateWebWorkerMLCEngine,
  type MLCEngineConfig,
  type ChatOptions,
  type WebWorkerMLCEngine,
  type InitProgressReport,
} from "@mlc-ai/web-llm";

/** Callback invoked as the model downloads and compiles. */
export type ProgressCallback = (report: InitProgressReport) => void;

/**
 * Spawn a Web Worker and initialise a WebWorkerMLCEngine.
 *
 * The returned engine implements the full MLCEngineInterface and forwards
 * every call to the worker thread via postMessage.
 *
 * @param modelId   - One or more model IDs to load.
 * @param onProgress - Optional callback for download / init progress.
 * @param chatOpts  - Per-model ChatOptions overrides.
 * @returns A ready-to-use WebWorkerMLCEngine.
 */
export async function createWorkerEngine(
  modelId: string | string[],
  onProgress?: ProgressCallback,
  chatOpts?: ChatOptions | ChatOptions[],
): Promise<WebWorkerMLCEngine> {
  // Create the worker pointing to the handler entry point.
  const worker = new Worker(
    new URL("../worker/handler.ts", import.meta.url),
    { type: "module" },
  );

  const engineConfig: MLCEngineConfig = {};
  if (onProgress) {
    engineConfig.initProgressCallback = onProgress;
  }

  // CreateWebWorkerMLCEngine sends a `reload` message to the worker,
  // triggering model download and initialisation, then resolves once
  // the model is fully loaded.
  const engine = await CreateWebWorkerMLCEngine(
    worker,
    modelId,
    engineConfig,
    chatOpts,
  );

  return engine;
}
