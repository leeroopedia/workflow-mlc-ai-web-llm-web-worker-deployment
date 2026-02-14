/**
 * Minimal DOM helpers for the chat UI.
 *
 * Keeps DOM manipulation out of the main orchestration logic so the
 * engine / worker code stays UI-agnostic.
 */

/** Cached element references. */
const $ = {
  progressLabel: () => document.getElementById("progress-label")!,
  progressFill: () => document.getElementById("progress-bar-fill")!,
  modelSelect: () => document.getElementById("model-select") as HTMLSelectElement,
  initBtn: () => document.getElementById("init-btn") as HTMLButtonElement,
  messages: () => document.getElementById("messages")!,
  userInput: () => document.getElementById("user-input") as HTMLTextAreaElement,
  sendBtn: () => document.getElementById("send-btn") as HTMLButtonElement,
  stats: () => document.getElementById("stats")!,
};

/** Update the progress bar and label text. */
export function setProgress(text: string, progress: number): void {
  $.progressLabel().textContent = text;
  $.progressFill().style.width = `${Math.round(progress * 100)}%`;
}

/** Populate the model selector <select>. */
export function populateModelSelect(
  options: { id: string; label: string; size: string }[],
): void {
  const select = $.modelSelect();
  select.innerHTML = "";
  for (const opt of options) {
    const el = document.createElement("option");
    el.value = opt.id;
    el.textContent = `${opt.label}  (${opt.size})`;
    select.appendChild(el);
  }
}

/** Return the currently selected model ID. */
export function getSelectedModel(): string {
  return $.modelSelect().value;
}

/** Append a message bubble to the chat log. */
export function addMessage(
  role: "user" | "assistant" | "system",
  text: string,
): HTMLDivElement {
  const div = document.createElement("div");
  div.className = `message ${role}`;
  div.textContent = text;
  $.messages().appendChild(div);
  $.messages().scrollTop = $.messages().scrollHeight;
  return div;
}

/** Update the text of an existing message element (for streaming). */
export function updateMessage(el: HTMLDivElement, text: string): void {
  el.textContent = text;
  $.messages().scrollTop = $.messages().scrollHeight;
}

/** Show runtime stats below the chat. */
export function setStats(text: string): void {
  $.stats().textContent = text;
}

/** Enable or disable the chat input controls. */
export function setChatEnabled(enabled: boolean): void {
  $.userInput().disabled = !enabled;
  $.sendBtn().disabled = !enabled;
}

/** Enable or disable the init button. */
export function setInitEnabled(enabled: boolean): void {
  $.initBtn().disabled = !enabled;
}

/** Read and clear the user input field. */
export function consumeUserInput(): string {
  const input = $.userInput();
  const value = input.value.trim();
  input.value = "";
  return value;
}

/** Register a click handler on the init button. */
export function onInitClick(handler: () => void): void {
  $.initBtn().addEventListener("click", handler);
}

/** Register handlers for sending a message (button click + Enter key). */
export function onSend(handler: () => void): void {
  $.sendBtn().addEventListener("click", handler);
  $.userInput().addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handler();
    }
  });
}
