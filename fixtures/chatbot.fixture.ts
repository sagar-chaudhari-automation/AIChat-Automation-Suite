import { test as base, expect } from "@playwright/test";
import { ChatbotPage } from "../pages/ChatbotPage.js";

type ChatbotFixtures = {
  chatbot: ChatbotPage;
};

export const test = base.extend<ChatbotFixtures>({
  chatbot: async ({ page }, use) => {
    const chatbot = new ChatbotPage(page);
    await use(chatbot);
  },
});

export { expect };
