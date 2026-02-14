/**
 * Main thread entry point for the Web Worker chat demo.
 *
 * Orchestrates the five workflow steps:
 *   1. Create Worker Script        – handled by src/worker/handler.ts
 *   2. Initialise Engine            – createWorkerEngine()
 *   3. Send Chat Completion Request – chatCompleteStream()
 *   4. Process Streaming Response   – onChunk callback updates the UI
 *   5. (Optional) Multi-model       – see examples/multi-model/
 */

import type { ChatCompletionMessageParam } from "@mlc-ai/web-llm";
import { createWorkerEngine } from "./engine/create.js";
import { chatCompleteStream } from "./engine/chat.js";
import { RECOMMENDED_MODELS } from "./config/models.js";
import {
  populateModelSelect,
  getSelectedModel,
  setProgress,
  addMessage,
  updateMessage,
  setStats,
  setChatEnabled,
  setInitEnabled,
  consumeUserInput,
  onInitClick,
  onSend,
} from "./ui/dom.js";

import type { WebWorkerMLCEngine } from "@mlc-ai/web-llm";

// ---------------------------------------------------------------------------
// Application state
// ---------------------------------------------------------------------------
let engine: WebWorkerMLCEngine | null = null;
let generating = false;
const conversationHistory: ChatCompletionMessageParam[] = [];

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------
populateModelSelect(RECOMMENDED_MODELS);
onInitClick(handleInit);
onSend(handleSend);

// ---------------------------------------------------------------------------
// Step 2: Initialise the engine
// ---------------------------------------------------------------------------
async function handleInit(): Promise<void> {
  const modelId = getSelectedModel();
  setInitEnabled(false);
  setChatEnabled(false);
  addMessage("system", `Loading ${modelId}...`);

  try {
    engine = await createWorkerEngine(modelId, (report) => {
      setProgress(report.text, report.progress);
    });

    setProgress("Model loaded.", 1);
    addMessage("system", "Model ready. Start chatting!");
    setChatEnabled(true);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    setProgress(`Error: ${msg}`, 0);
    addMessage("system", `Failed to load model: ${msg}`);
    setInitEnabled(true);
  }
}

// ---------------------------------------------------------------------------
// Steps 3 & 4: Send request and process the streaming response
// ---------------------------------------------------------------------------
async function handleSend(): Promise<void> {
  if (!engine || generating) return;

  const text = consumeUserInput();
  if (!text) return;

  generating = true;
  setChatEnabled(false);

  // Append the user message to history and display it.
  conversationHistory.push({ role: "user", content: text });
  addMessage("user", text);

  // Create a placeholder bubble for the assistant response.
  const assistantBubble = addMessage("assistant", "...");

  try {
    const fullResponse = await chatCompleteStream(
      engine,
      { messages: conversationHistory },
      (_chunk, accumulated) => {
        updateMessage(assistantBubble, accumulated);
      },
    );

    // Store the assistant reply in conversation history.
    conversationHistory.push({ role: "assistant", content: fullResponse });

    // Show performance stats.
    const statsText = await engine.runtimeStatsText();
    setStats(statsText);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    updateMessage(assistantBubble, `Error: ${msg}`);
  } finally {
    generating = false;
    setChatEnabled(true);
  }
}
