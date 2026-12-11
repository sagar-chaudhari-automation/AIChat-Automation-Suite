import { type FormEvent, useRef, useState } from "react";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
};

function isChatResponse(value: unknown): value is { reply: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "reply" in value &&
    typeof value.reply === "string" &&
    value.reply.trim().length > 0
  );
}

const requestTimeoutMs = Number(import.meta.env.VITE_API_TIMEOUT_MS ?? 60000);

export function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const nextId = useRef(0);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (!message || isLoading) return;

    setInput("");
    setError("");
    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: "user", text: message },
    ]);
    setIsLoading(true);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), requestTimeoutMs);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 408 || response.status === 504) {
          throw new Error("CHAT_REQUEST_TIMEOUT");
        }
        throw new Error(`Chat request failed (${response.status})`);
      }

      const result: unknown = await response.json();
      if (!isChatResponse(result)) {
        throw new Error("The chatbot returned an invalid response.");
      }

      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: "assistant", text: result.reply },
      ]);
    } catch (caught) {
      setError(
        caught instanceof Error &&
        (caught.name === "AbortError" || caught.message === "CHAT_REQUEST_TIMEOUT")
          ? "The request timed out. Please try again."
          : caught instanceof Error && caught.message.includes("invalid response")
            ? caught.message
            : "Unable to reach the chatbot. Please try again.",
      );
    } finally {
      window.clearTimeout(timeout);
      setIsLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="chat-card" aria-labelledby="page-title">
        <header className="chat-header">
          <div className="brand-mark" aria-hidden="true">Q</div>
          <div>
            <p className="eyebrow">QUALITY ENGINEERING DEMO</p>
            <h1 id="page-title">QA Chatbot</h1>
          </div>
          <span className="connection-status"><span /> Ready</span>
        </header>

        <section className="conversation" aria-label="Conversation" aria-live="polite">
          {messages.length === 0 ? (
            <div className="welcome-panel">
              <span className="welcome-icon" aria-hidden="true">✦</span>
              <h2>How can I help?</h2>
              <p>Ask a question to start a conversation.</p>
            </div>
          ) : (
            messages.map((message) => (
              <div className={`message-row ${message.role}`} key={message.id}>
                <span className="message-avatar" aria-hidden="true">
                  {message.role === "user" ? "Y" : "Q"}
                </span>
                <p className="message-bubble" data-testid={`${message.role}-message`}>
                  {message.text}
                </p>
              </div>
            ))
          )}
          {isLoading && (
            <div className="message-row assistant" role="status" aria-label="Assistant is typing">
              <span className="message-avatar" aria-hidden="true">Q</span>
              <div className="typing-indicator" aria-hidden="true">
                <span /><span /><span />
              </div>
              <span className="sr-only">Assistant is typing</span>
            </div>
          )}
        </section>

        <div className="composer-wrap">
          {error && <p className="error-message" role="alert">{error}</p>}
          <form className="composer" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="chat-message">Message</label>
            <input
              id="chat-message"
              name="message"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your message..."
              autoComplete="off"
              disabled={isLoading}
            />
            <button type="submit" disabled={isLoading || input.trim().length === 0}>
              <span>Send</span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>
          <p className="privacy-note">Responses are generated for demonstration purposes.</p>
        </div>
      </section>
    </main>
  );
}
