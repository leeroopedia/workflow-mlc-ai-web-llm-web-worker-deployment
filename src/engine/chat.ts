/**
 * Chat completion helpers.
 *
 * Provides high-level functions for streaming and non-streaming chat
 * completions through a WebWorkerMLCEngine, abstracting the async
 * generator plumbing.
 */

import type {
  WebWorkerMLCEngine,
  ChatCompletionMessageParam,
  ChatCompletionChunk,
} from "@mlc-ai/web-llm";

/** Parameters for a chat request. */
export interface ChatRequestParams {
  messages: ChatCompletionMessageParam[];
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  /** When using multiple models, specify which one handles this request. */
  model?: string;
}

/** Result of a non-streaming chat completion. */
export interface ChatResult {
  content: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    extra?: {
      prefill_tokens_per_s?: number;
      decode_tokens_per_s?: number;
    };
  };
  finishReason: string | null;
}

/**
 * Run a non-streaming chat completion on the worker engine.
 *
 * The request is serialised to a WorkerRequest, forwarded to the worker,
 * and the full ChatCompletion is returned once generation is done.
 */
export async function chatComplete(
  engine: WebWorkerMLCEngine,
  params: ChatRequestParams,
): Promise<ChatResult> {
  const response = await engine.chat.completions.create({
    messages: params.messages,
    temperature: params.temperature ?? 0.7,
    top_p: params.top_p,
    max_tokens: params.max_tokens,
    model: params.model,
    stream: false,
  });

  const choice = response.choices[0];
  return {
    content: choice.message.content ?? "",
    usage: {
      prompt_tokens: response.usage?.prompt_tokens ?? 0,
      completion_tokens: response.usage?.completion_tokens ?? 0,
      total_tokens: response.usage?.total_tokens ?? 0,
      extra: (response.usage as any)?.extra,
    },
    finishReason: choice.finish_reason,
  };
}

/**
 * Run a streaming chat completion and invoke `onChunk` for every token.
 *
 * Under the hood, the proxy sends a `chatCompletionStreamInit` message
 * to the worker, then repeatedly sends `completionStreamNextChunk` to
 * pull one ChatCompletionChunk at a time through the async generator.
 *
 * @returns The fully accumulated response text.
 */
export async function chatCompleteStream(
  engine: WebWorkerMLCEngine,
  params: ChatRequestParams,
  onChunk: (chunk: ChatCompletionChunk, accumulated: string) => void,
): Promise<string> {
  const stream = await engine.chat.completions.create({
    messages: params.messages,
    temperature: params.temperature ?? 0.7,
    top_p: params.top_p,
    max_tokens: params.max_tokens,
    model: params.model,
    stream: true,
    stream_options: { include_usage: true },
  });

  let accumulated = "";

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content ?? "";
    accumulated += delta;
    onChunk(chunk, accumulated);
  }

  return accumulated;
}
