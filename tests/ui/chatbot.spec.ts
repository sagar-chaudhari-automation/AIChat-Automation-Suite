import { test, expect } from "../../fixtures/chatbot.fixture.js";

const aiMode = process.env.CHAT_MODE === "ai";

test("chatbot page loads with an empty conversation", async ({ chatbot }) => {
  await chatbot.open();
  await expect(chatbot.conversation).toContainText("How can I help?");
  await expect(chatbot.messageInput).toBeVisible();
  await expect(chatbot.sendButton).toBeDisabled();
});

test("sends a message and renders the chatbot response", async ({ chatbot }) => {
  await chatbot.open();
  await chatbot.sendMessage("What is Playwright?");

  await expect(chatbot.userMessage("What is Playwright?")).toBeVisible();
  const assistantMessage = chatbot.conversation.getByTestId("assistant-message");
  await expect(assistantMessage).toBeVisible();
  if (aiMode) {
    await expect(assistantMessage).toHaveText(/\S+/);
  } else {
    await expect(assistantMessage).toHaveText(
      "Playwright is a browser automation framework.",
    );
  }
});

test("preserves messages across a conversation", async ({ chatbot }) => {
  await chatbot.open();
  await chatbot.sendMessage("What is Playwright?");
  const assistantMessages = chatbot.conversation.getByTestId("assistant-message");
  await expect(assistantMessages).toHaveCount(1);
  if (!aiMode) {
    await expect(assistantMessages.nth(0)).toHaveText(
      "Playwright is a browser automation framework.",
    );
  }

  await chatbot.sendMessage("Tell me about CI.");
  await expect(chatbot.userMessage("Tell me about CI.")).toBeVisible();
  await expect(assistantMessages).toHaveCount(2);
  if (aiMode) {
    await expect(assistantMessages.nth(1)).toHaveText(/\S+/);
  } else {
    await expect(assistantMessages.nth(1)).toHaveText("You asked: Tell me about CI.");
  }
  await expect(chatbot.conversation.getByTestId("user-message")).toHaveCount(2);
});

test("shows the loading indicator while a reply is pending", async ({ page, chatbot }) => {
  let releaseResponse!: () => void;
  const responseGate = new Promise<void>((resolve) => {
    releaseResponse = resolve;
  });

  await page.route("**/api/chat", async (route) => {
    await responseGate;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ reply: "A delayed reply." }),
    });
  });

  await chatbot.open();
  await chatbot.sendMessage("Wait for a reply");
  await expect(page.getByRole("status", { name: "Assistant is typing" })).toBeVisible();
  releaseResponse();
  await expect(chatbot.assistantMessage("A delayed reply.")).toBeVisible();
});

test("shows a clear error when the API fails", async ({ page, chatbot }) => {
  await page.route("**/api/chat", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }),
  );

  await chatbot.open();
  await chatbot.sendMessage("This request will fail");
  await expect(page.getByRole("alert")).toHaveText("Unable to reach the chatbot. Please try again.");
  await expect(chatbot.userMessage("This request will fail")).toBeVisible();
});

test("reports a request timeout", async ({ page, chatbot }) => {
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      status: 408,
      contentType: "application/json",
      body: JSON.stringify({ error: "request timed out" }),
    }),
  );

  await chatbot.open();
  await chatbot.sendMessage("This request will time out");
  await expect(page.getByRole("alert")).toHaveText("The request timed out. Please try again.");
});

test("rejects an invalid API response shape", async ({ page, chatbot }) => {
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ unexpected: "missing reply" }),
    }),
  );

  await chatbot.open();
  await chatbot.sendMessage("Return an invalid response");
  await expect(page.getByRole("alert")).toHaveText("The chatbot returned an invalid response.");
});
