import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest";
import type { Page } from "playwright";

const it = createComponentTest({
  component: "field/SelectOptionFocusFixture.svelte",
  stylesheets: ["base", "shared/field", "components/list", "components/menu", "components/select"],
  readySelector: ".q-select__input",
  pageOptions: { colorScheme: "dark", reducedMotion: "reduce" },
});

async function readOutlinedOptions(page: Page) {
  return page
    .getByRole("option")
    .evaluateAll((options) =>
      options
        .filter((option) => getComputedStyle(option).outlineStyle !== "none")
        .map((option) => option.textContent?.trim())
    );
}

it.for(["none", "active"] as const)(
  "outlines only the keyboard-active option with forced colors %s",
  async (forcedColors, { page, openFixture }) => {
    await page.emulateMedia({ forcedColors });
    await openFixture();
    const input = page.getByRole("combobox");
    const office = page.getByRole("option", { name: "Office" });
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    expect(await readOutlinedOptions(page)).toEqual(["Home"]);
    await page.keyboard.press("ArrowDown");
    expect(await readOutlinedOptions(page)).toEqual(["Office"]);
    expect(await office.getAttribute("aria-selected")).toBe("false");
    expect(await input.evaluate((element) => element.matches(":focus"))).toBe(true);
    expect(await input.getAttribute("aria-activedescendant")).toBe(await office.getAttribute("id"));
    await page.keyboard.press("Enter");
    expect(await office.getAttribute("aria-selected")).toBe("true");
    expect(await readOutlinedOptions(page)).toEqual(["Office"]);

    await office.hover();
    expect(await readOutlinedOptions(page)).toEqual([]);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowDown");
    expect(await readOutlinedOptions(page)).toEqual(["Office"]);
    await office.click();
    expect(await readOutlinedOptions(page)).toEqual([]);
    expect(await office.getAttribute("aria-selected")).toBe("false");
    await page.keyboard.press("End");
    await page.keyboard.press("Escape");
    await input.click();
    expect(await input.getAttribute("aria-expanded")).toBe("true");
    expect(await readOutlinedOptions(page)).toEqual([]);
    await page.keyboard.press("Control");
    expect(await readOutlinedOptions(page)).toEqual([]);
  }
);

it("outlines the active result after pasting a filter", async ({ page, openFixture }) => {
  await openFixture("editable");
  await page.context().grantPermissions(["clipboard-write"]);
  await page.keyboard.press("Tab");
  await page.evaluate(() => navigator.clipboard.writeText("Off"));
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+v");

  const input = page.getByRole("combobox");
  const office = page.getByRole("option", { name: "Office" });
  await office.waitFor();
  expect(await input.inputValue()).toBe("Off");
  expect(await input.getAttribute("aria-activedescendant")).toBe(await office.getAttribute("id"));
  expect(await readOutlinedOptions(page)).toEqual(["Office"]);
});
