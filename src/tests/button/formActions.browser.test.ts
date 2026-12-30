import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest.js";

const it = createComponentTest({
  component: "button/FormActionsFixture.svelte",
  readySelector: "form output",
  pageOptions: { reducedMotion: "reduce" },
});

it("keeps component actions from submitting their enclosing form", async ({
  page,
  openFixture,
}) => {
  await openFixture();

  const submitters = page.locator("form button:not([type=button])");
  expect(await submitters.allInnerTexts()).toEqual(["Save"]);

  await page.getByRole("button", { name: "Next page" }).click();
  await page.getByRole("button", { name: "Previous page" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  expect(await page.locator("output").textContent()).toBe("0");
});

it("lets Enter reach the submit button after an expansion toggle", async ({
  page,
  openFixture,
}) => {
  await openFixture();

  await page.getByLabel("Title").press("Enter");
  expect(await page.locator("output").textContent()).toBe("1");
});
