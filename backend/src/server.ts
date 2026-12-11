import express from "express";
import type { Request, Response } from "express";

const app = express();
const port = Number(process.env.PORT ?? 3001);
const chatMode = process.env.CHAT_MODE ?? "mock";
const openAIModel = process.env.OPENAI_MODEL ?? "gpt-5-nano";
const openAIKey = process.env.OPENAI_API_KEY;

if (chatMode !== "mock" && chatMode !== "ai") {
  throw new Error('CHAT_MODE must be either "mock" or "ai".');
}

if (chatMode === "ai" && !openAIKey) {
  throw new Error("OPENAI_API_KEY is required when CHAT_MODE=ai.");
}

app.use(express.json({ limit: "16kb" }));

app.get("/health", (_request: Request, response: Response) => {
  response.status(200).json({ status: "ok" });
});

app.post("/api/chat", async (request: Request, response: Response) => {
  const message: unknown = request.body?.message;

  if (typeof message !== "string" || message.trim().length === 0) {
    response.status(400).json({ error: "message must be a non-empty string" });
    return;
  }

  try {
    const reply = chatMode === "ai" ? await replyWithOpenAI(message) : replyTo(message);
    response.status(200).json({ reply });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown provider error.";
    if (error instanceof OpenAIRequestError) {
      console.error(`OpenAI request failed with status ${error.status}.`);
    } else if (error instanceof Error) {
      console.error(`OpenAI request failed: ${detail}`);
    } else {
      console.error("OpenAI request failed with an unknown error.");
    }

    response.status(502).json({
      error: "The chatbot provider request failed.",
      ...(error instanceof OpenAIRequestError ? { providerStatus: error.status } : {}),
      ...(process.env.NODE_ENV === "production" ? {} : { detail }),
    });
  }
});

async function replyWithOpenAI(message: string): Promise<string> {
  const result = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAIKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: openAIModel,
      reasoning: { effort: "low" },
      instructions: "You are a helpful assistant. Answer clearly and concisely.",
      input: message,
      max_output_tokens: 1024,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!result.ok) {
    throw new OpenAIRequestError(result.status);
  }

  const reply = extractResponseText(await result.json());
  if (!reply) {
    throw new Error("OpenAI returned no text output.");
  }

  return reply;
}

function extractResponseText(value: unknown): string | undefined {
  if (!isRecord(value) || !Array.isArray(value.output)) {
    return undefined;
  }

  const textParts: string[] = [];
  for (const item of value.output) {
    if (!isRecord(item) || !Array.isArray(item.content)) {
      continue;
    }

    for (const part of item.content) {
      if (isRecord(part) && part.type === "output_text" && typeof part.text === "string") {
        textParts.push(part.text);
      }
    }
  }

  const text = textParts.join("\n").trim();
  return text || undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function replyTo(message: string): string {
  if (/playwright/i.test(message)) {
    return "Playwright is a browser automation framework.";
  }

  return `You asked: ${message.trim()}`;
}

class OpenAIRequestError extends Error {
  constructor(readonly status: number) {
    super(`OpenAI returned HTTP ${status}.`);
  }
}

app.listen(port, "0.0.0.0", () => {
  console.log(`Chatbot API listening on http://0.0.0.0:${port} (${chatMode} mode)`);
});
