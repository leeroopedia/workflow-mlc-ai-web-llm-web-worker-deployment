/**
 * Multi-model concurrent inference example.
 *
 * Demonstrates Step 5 of the Web Worker Deployment workflow:
 *   - Load two models into a single Web Worker engine
 *   - Send requests in parallel (different models run concurrently)
 *   - Route responses by specifying `model` in each request
 */

import { createWorkerEngine } from "../../../src/engine/create.js";
import { chatCompleteStream } from "../../../src/engine/chat.js";

const MODEL_1 = "Phi-3.5-mini-instruct-q4f32_1-MLC-1k";
const MODEL_2 = "gemma-2-2b-it-q4f32_1-MLC-1k";

const $ = {
  progressLabel: () => document.getElementById("progress-label")!,
  progressFill: () => document.getElementById("progress-bar-fill")!,
  startBtn: () => document.getElementById("start-btn") as HTMLButtonElement,
  output1: () => document.getElementById("output1")!,
  output2: () => document.getElementById("output2")!,
  model1Title: () => document.getElementById("model1-title")!,
  model2Title: () => document.getElementById("model2-title")!,
  stats: () => document.getElementById("stats")!,
};

$.model1Title().textContent = MODEL_1;
$.model2Title().textContent = MODEL_2;

$.startBtn().addEventListener("click", run);

async function run(): Promise<void> {
  $.startBtn().disabled = true;
  $.output1().textContent = "";
  $.output2().textContent = "";

  // -----------------------------------------------------------------------
  // Load both models into one worker
  // -----------------------------------------------------------------------
  $.progressLabel().textContent = "Loading models...";
  const engine = await createWorkerEngine(
    [MODEL_1, MODEL_2],
    (report) => {
      $.progressLabel().textContent = report.text;
      $.progressFill().style.width = `${Math.round(report.progress * 100)}%`;
    },
  );
  $.progressLabel().textContent = "Both models loaded.";
  $.progressFill().style.width = "100%";

  const prompt = "Explain what a Web Worker is in one paragraph.";

  // -----------------------------------------------------------------------
  // Generate from both models concurrently
  // -----------------------------------------------------------------------
  const model1Response = chatCompleteStream(
    engine,
    {
      messages: [{ role: "user", content: prompt }],
      model: MODEL_1,
      max_tokens: 256,
    },
    (_chunk, acc) => {
      $.output1().textContent = acc;
    },
  );

  const model2Response = chatCompleteStream(
    engine,
    {
      messages: [{ role: "user", content: prompt }],
      model: MODEL_2,
      max_tokens: 256,
    },
    (_chunk, acc) => {
      $.output2().textContent = acc;
    },
  );

  await Promise.all([model1Response, model2Response]);

  const statsText = await engine.runtimeStatsText();
  $.stats().textContent = statsText;
  $.startBtn().disabled = false;
}
