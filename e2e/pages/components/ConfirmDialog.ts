import type { Locator, Page } from "@playwright/test";

/** Нативный <dialog> подтверждения деструктивного действия. */
export class ConfirmDialog {
  readonly root: Locator;
  readonly keepButton: Locator;

  constructor(page: Page) {
    this.root = page.getByRole("dialog");
    this.keepButton = this.root.getByRole("button", { name: "Оставить как есть" });
  }

  async confirm(label: string): Promise<void> {
    await this.root.getByRole("button", { name: label }).click();
  }

  async dismiss(): Promise<void> {
    await this.keepButton.click();
  }
}
