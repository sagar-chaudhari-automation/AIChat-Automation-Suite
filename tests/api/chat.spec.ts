import { expect, test, request } from "@playwright/test";

const apiBaseURL = process.env.API_BASE_URL ?? "http://127.0.0.1:3001";
const aiMode = process.env.CHAT_MODE === "ai";

function hasReply(value: unknown): value is { reply: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "reply" in value &&
    typeof value.reply === "string"
  );
}

test.describe("POST /api/chat", () => {
  test("returns a chatbot reply for a valid message", async () => {
    const api = await request.newContext({ baseURL: apiBaseURL });
    try {
      const response = await api.post("/api/chat", {
        data: { message: "What is Playwright?" },
      });

      expect(response.status()).toBe(200);
      await expect(response).toBeOK();
      const payload: unknown = await response.json();
      expect(hasReply(payload)).toBe(true);
      if (hasReply(payload)) {
        expect(payload.reply.trim().length).toBeGreaterThan(0);
        if (!aiMode) {
          expect(payload.reply).toBe("Playwright is a browser automation framework.");
        }
      }
    } finally {
      await api.dispose();
    }
  });

  test("rejects an empty message", async () => {
    const api = await request.newContext({ baseURL: apiBaseURL });
    try {
      const response = await api.post("/api/chat", { data: { message: "   " } });

      expect(response.status()).toBe(400);
      await expect(response.json()).resolves.toEqual({
        error: "message must be a non-empty string",
      });
    } finally {
      await api.dispose();
    }
  });

  test("rejects a request without a string message", async () => {
    const api = await request.newContext({ baseURL: apiBaseURL });
    try {
      const response = await api.post("/api/chat", { data: { message: 42 } });

      expect(response.status()).toBe(400);
      await expect(response.json()).resolves.toEqual({
        error: "message must be a non-empty string",
      });
    } finally {
      await api.dispose();
    }
  });
});
