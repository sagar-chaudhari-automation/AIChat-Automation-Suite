import { expect, type Locator, type Page } from "@playwright/test";

export class ChatbotPage {
  readonly page: Page;
  readonly messageInput: Locator;
  readonly sendButton: Locator;
  readonly conversation: Locator;

  constructor(page: Page) {
    this.page = page;
    this.messageInput = page.getByRole("textbox", { name: "Message" });
    this.sendButton = page.getByRole("button", { name: "Send" });
    this.conversation = page.getByRole("region", { name: "Conversation" });
  }

  async open(): Promise<void> {
    await this.page.goto("/");
    await expect(this.page.getByRole("heading", { name: "QA Chatbot" })).toBeVisible();
  }

  async sendMessage(message: string): Promise<void> {
    await this.messageInput.fill(message);
    await this.sendButton.click();
  }

  userMessage(text: string): Locator {
    return this.page.getByTestId("user-message").filter({ hasText: text });
  }

  assistantMessage(text: string): Locator {
    return this.page.getByTestId("assistant-message").filter({ hasText: text });
  }
}
