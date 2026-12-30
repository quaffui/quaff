import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest";
import type { Page } from "playwright";

const it = createComponentTest({
  component: "field/FormResetFixture.svelte",
  readySelector: "output",
});

async function readForm(page: Page) {
  return page.evaluate(() => ({
    model: JSON.parse(document.querySelector("output")!.value),
    fields: Array.from(document.querySelectorAll("input"), (input) => input.value),
    data: Array.from(new FormData(document.querySelector("form")!)),
  }));
}

async function resetForm(page: Page) {
  return page.evaluate(() => {
    const form = document.querySelector("form")!;
    form.reset();
    return Array.from(new FormData(form));
  });
}

it.for(["client", "hydrated"])(
  "restores initial fields, models and submitted values (%s)",
  async (mode, { openFixture, page }) => {
    await openFixture(mode === "hydrated" ? "ssr" : "");

    if (mode === "hydrated") {
      await page.evaluate(() => window.hydrateFixture());
    }

    const initial = await readForm(page);
    await page.getByRole("slider", { name: "Volume" }).press("ArrowRight");
    await page.getByRole("slider", { name: "Maximum" }).press("End");
    await page.getByRole("slider", { name: "Minimum" }).press("End");
    await page.locator('[name="title"]').fill("Edited");
    await page.locator('[name="code"]').fill("5678");
    await page.locator('[name="count"]').fill("8");
    await page.getByRole("button", { name: "Edit pickers" }).click();
    const edited = await readForm(page);
    expect(edited.model).toMatchObject({
      volume: 26,
      price: [100, 100],
      code: "5678",
      city: "Rome",
    });

    const reset = page.getByRole("button", { name: "Reset" });
    await page.evaluate(() => {
      document.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    });
    await reset.click();
    expect(await readForm(page)).toEqual(edited);

    await reset.click();
    await expect.poll(() => readForm(page)).toEqual(initial);
  }
);

it("respects explicit defaults and keeps the current picker formats", async ({
  openFixture,
  page,
}) => {
  await openFixture("defaults");
  await page.getByRole("button", { name: "Change format" }).click();
  const displays = page.locator("#date, #time");
  const formatted = await displays.evaluateAll((inputs) =>
    inputs.map((input) => (input as HTMLInputElement).value)
  );
  await page.getByRole("button", { name: "Edit pickers" }).click();
  await page.getByRole("slider", { name: "Minimum" }).press("Home");
  await page.getByRole("slider", { name: "Maximum" }).press("Home");
  const immediate = await resetForm(page);
  const reset = await readForm(page);
  expect(immediate).toEqual(reset.data);
  expect(reset.model).toMatchObject({ price: [10, 90], code: "4226", count: 3 });
  expect(reset.data).toEqual([
    ["volume", "25"],
    ["price", "10"],
    ["price", "90"],
    ["title", "Hello"],
    ["code", "42-26"],
    ["color", "#123456"],
    ["count", "3"],
  ]);
  expect(reset.fields).toEqual(expect.arrayContaining(formatted));
  await resetForm(page);
  expect(await readForm(page)).toEqual(reset);
});

it("discards unfinished edits even when the selected values have not changed", async ({
  openFixture,
  page,
}) => {
  await openFixture("inline");
  const initial = await readForm(page);
  const hex = page.getByLabel("HEX");
  await hex.fill("invalid");
  await hex.blur();
  expect(await hex.getAttribute("aria-invalid")).toBe("true");
  await page.locator(".q-select__input").fill("Ro");
  await resetForm(page);
  expect(await readForm(page)).toEqual(initial);
  expect(await hex.getAttribute("aria-invalid")).toBeNull();
});
