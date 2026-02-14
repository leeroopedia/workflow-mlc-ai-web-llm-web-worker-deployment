/**
 * Web Worker entry point.
 *
 * This file runs inside the Web Worker context. It creates a
 * WebWorkerMLCEngineHandler that wraps an internal MLCEngine and routes
 * incoming messages from the main thread to the appropriate engine methods.
 *
 * Usage:
 *   Instantiate a Worker pointing to this file:
 *     new Worker(new URL("./worker/handler.ts", import.meta.url), { type: "module" })
 */

import { WebWorkerMLCEngineHandler } from "@mlc-ai/web-llm";

// ---------------------------------------------------------------------------
// Step 1: Create the handler
// ---------------------------------------------------------------------------
// The handler creates an internal MLCEngine instance and forwards
// initProgressCallback updates back to the main thread via postMessage.
const handler = new WebWorkerMLCEngineHandler();

// ---------------------------------------------------------------------------
// Step 2: Wire worker messages to the handler
// ---------------------------------------------------------------------------
// Every message from the main thread (WorkerRequest) is dispatched to
// the handler, which parses the `kind` field and calls the right engine
// method (reload, chatCompletion, getMessage, etc.).
self.onmessage = (msg: MessageEvent) => {
  handler.onmessage(msg);
};
