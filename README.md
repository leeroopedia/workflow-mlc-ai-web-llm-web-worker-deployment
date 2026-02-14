# Web-LLM Web Worker Deployment

> Run LLM inference in a browser Web Worker so the UI never freezes during model loading or text generation.

## Overview

### What is this?

A ready-to-run starter project that moves LLM inference off the main browser thread and into a Web Worker using [MLC Web-LLM](https://github.com/mlc-ai/web-llm). The result is a chat interface that stays fully interactive while the model downloads, compiles, and generates tokens in the background.

### Why use this?

Running an LLM on the main thread blocks the event loop: the page freezes during every prefill and decode step, scroll events stop, and buttons become unresponsive. Web Workers solve this by executing the engine in a separate thread. The main thread only sends lightweight messages and receives token-by-token streaming updates. This is the deployment pattern recommended by the Web-LLM project for any user-facing application.

### When to use this?

Use this workflow when you are building a web application that:

- Needs a responsive UI while the model loads (progress bar, animations, navigation).
- Streams tokens to the user in real time without jank.
- May load multiple models concurrently (e.g. an embedding model + an LLM for RAG).

**Example use cases:**

- Chat assistants embedded in web apps
- On-device AI copilots that run entirely in the browser
- Privacy-sensitive applications where data never leaves the client
- Demos and prototypes that need quick LLM integration without a server

---

## Quick Start

### Prerequisites

- **Browser:** Chrome 113+ or Edge 113+ with WebGPU enabled
- **Node.js:** 18+ (for the dev server)
- **GPU:** Any GPU with WebGPU support (most modern discrete and integrated GPUs)

### Installation

```bash
git clone https://github.com/leeroopedia/workflow-mlc-ai-web-llm-web-worker-deployment.git
cd workflow-mlc-ai-web-llm-web-worker-deployment
npm install
```

### Basic Usage

```bash
npm run dev
```

Open the printed URL (usually `http://localhost:5173`). Select a model, click **Initialize**, and start chatting.

---

## Project Structure

```
workflow-mlc-ai-web-llm-web-worker-deployment/
├── README.md
├── package.json
├── tsconfig.json
├── vite.config.ts              # Vite dev server + build config
├── index.html                  # Main chat demo entry point
├── src/
│   ├── main.ts                 # Main-thread orchestration (Steps 2-4)
│   ├── config/
│   │   └── models.ts           # Recommended model list and defaults
│   ├── engine/
│   │   ├── create.ts           # createWorkerEngine() factory (Step 2)
│   │   └── chat.ts             # Streaming & non-streaming chat helpers (Steps 3-4)
│   ├── worker/
│   │   └── handler.ts          # Web Worker entry point (Step 1)
│   └── ui/
│       ├── dom.ts              # DOM manipulation helpers
│       └── styles.css          # Chat UI styles
├── examples/
│   └── multi-model/            # Multi-model concurrent inference (Step 5)
│       ├── index.html
│       └── src/
│           └── main.ts
└── .gitignore
```

**Why this structure?**

The code is split by responsibility: `worker/` contains everything that runs inside the Web Worker thread, `engine/` holds the main-thread proxy and chat utilities, `config/` has model definitions, and `ui/` keeps DOM manipulation separate from business logic. This mirrors the two-thread architecture (main thread vs. worker thread) and makes it easy to swap the UI layer without touching the inference code.

---

## Configuration

### Choosing a Model

Edit `src/config/models.ts` to change the models offered in the dropdown, or pass any model ID from the [Web-LLM model list](https://github.com/mlc-ai/web-llm#models) directly to `createWorkerEngine()`.

### Key Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `modelId` | Model identifier from Web-LLM's prebuilt registry | `Llama-3.2-1B-Instruct-q4f32_1-MLC` |
| `temperature` | Sampling temperature (0 = greedy, 2 = most random) | `0.7` |
| `top_p` | Nucleus sampling threshold | `undefined` (model default) |
| `max_tokens` | Maximum tokens to generate | `undefined` (model default) |
| `stream` | Enable token-by-token streaming | `true` |

---

## Detailed Usage

### Workflow Steps

This project implements the five-step **Web Worker Deployment** workflow:

#### Step 1 — Create the Worker Script (`src/worker/handler.ts`)

A minimal file that runs inside the Web Worker. It instantiates `WebWorkerMLCEngineHandler` from `@mlc-ai/web-llm` and wires `self.onmessage` to the handler. The handler creates an internal `MLCEngine` and routes every incoming `WorkerRequest` to the correct engine method.

```ts
import { WebWorkerMLCEngineHandler } from "@mlc-ai/web-llm";

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (msg: MessageEvent) => handler.onmessage(msg);
```

#### Step 2 — Initialise the Engine (`src/engine/create.ts`)

On the main thread, `createWorkerEngine()` spawns a `Worker` and passes it to `CreateWebWorkerMLCEngine()`. The factory sends a `reload` message to the worker, which triggers model download and WASM compilation. A progress callback forwards status updates back to the main thread.

```ts
import { createWorkerEngine } from "./engine/create.js";

const engine = await createWorkerEngine("Llama-3.2-1B-Instruct-q4f32_1-MLC", (report) => {
  console.log(report.text, Math.round(report.progress * 100) + "%");
});
```

#### Step 3 — Send Chat Completion Requests (`src/engine/chat.ts`)

Use `engine.chat.completions.create()` — the same OpenAI-compatible API as the main-thread engine. The `WebWorkerMLCEngine` proxy serialises the request into a `WorkerRequest`, sends it to the worker via `postMessage`, and deserialises the response.

#### Step 4 — Process Streaming Responses

When `stream: true` is set, the proxy returns an `AsyncIterable<ChatCompletionChunk>`. Iterate with `for await` to receive tokens one at a time without blocking the main thread:

```ts
import { chatCompleteStream } from "./engine/chat.js";

const response = await chatCompleteStream(
  engine,
  { messages: [{ role: "user", content: "Hello!" }] },
  (chunk, accumulated) => {
    document.getElementById("output")!.textContent = accumulated;
  },
);
```

#### Step 5 — Multi-Model Routing (`examples/multi-model/`)

Load multiple models into one worker by passing an array of IDs. Each request must include a `model` field to indicate which model handles it. Different models run concurrently; requests to the same model are queued.

```ts
const engine = await createWorkerEngine(["model-a", "model-b"]);

// These run in parallel because they target different models:
const [r1, r2] = await Promise.all([
  chatCompleteStream(engine, { messages, model: "model-a" }, onChunk1),
  chatCompleteStream(engine, { messages, model: "model-b" }, onChunk2),
]);
```

### Advanced Options

- **Interrupt generation:** Call `engine.interruptGenerate()` to cancel an in-progress response.
- **Reset conversation:** Call `engine.resetChat()` to clear KV cache and conversation state.
- **Runtime stats:** Call `engine.runtimeStatsText()` to get prefill/decode speed and memory usage.

---

## Development

### Type Checking

```bash
npm run typecheck
```

### Building for Production

```bash
npm run build
npm run preview   # serve the production build locally
```

The production build is output to `dist/`. Serve it with any static file server. Make sure the server sets these headers for WebGPU + SharedArrayBuffer support:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

---

## References

- [MLC Web-LLM repository](https://github.com/mlc-ai/web-llm)
- [Web-LLM documentation](https://webllm.mlc.ai)
- [Web Workers API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)
- [WebGPU specification](https://www.w3.org/TR/webgpu/)

---

## License

This project is released under the [MIT License](https://opensource.org/licenses/MIT).
