import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest";
import { resolveCssColor } from "../support/cssColor";
import type { Locator } from "playwright";

const it = createComponentTest({
  component: "list/ItemColorFixture.svelte",
  stylesheets: [
    "base",
    "components/list",
    "components/icon",
    "components/menu",
    "components/chip",
    "components/avatar",
  ],
  readySelector: "#selected",
  pageOptions: { reducedMotion: "reduce" },
});

function readBackground(row: Locator) {
  return row.evaluate((element) => getComputedStyle(element).backgroundColor);
}

function readForegrounds(row: Locator) {
  return row
    .locator(".q-icon, .q-item__section--headline")
    .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).color));
}

function readImageOpacities(root: Locator) {
  return root.locator("img").evaluateAll((images) =>
    images.map((image) => {
      let opacity = 1;

      for (let parent: Element | null = image; parent; parent = parent.parentElement) {
        opacity *= Number(getComputedStyle(parent).opacity);
      }

      return opacity;
    })
  );
}

it.for(["light", "dark"] as const)(
  "keeps baseline menu selections visible when disabled in %s mode",
  async (theme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openFixture("standard");
    await page.getByText("Open menu").click();

    const enabled = page.locator("#menu-enabled");
    const disabled = page.locator("#menu-selected");
    const unselected = page.locator("#menu-unselected");
    const fill = await resolveCssColor(page, "var(--surface-container-highest)");
    const text = await resolveCssColor(page, "var(--on-surface)");
    const disabledFill = await resolveCssColor(
      page,
      "color-mix(in srgb, var(--surface-container-highest) 38%, transparent)"
    );
    const disabledText = await resolveCssColor(
      page,
      "color-mix(in srgb, var(--on-surface) 38%, transparent)"
    );

    expect.soft(await readBackground(enabled)).toBe(fill);
    expect.soft(await readForegrounds(enabled)).toEqual(Array(3).fill(text));
    expect.soft(await readBackground(disabled)).toBe(disabledFill);
    expect.soft(await readForegrounds(disabled)).toEqual(Array(3).fill(disabledText));
    expect(await readBackground(unselected)).toBe(await resolveCssColor(page, "transparent"));
  }
);

it.for(["light", "dark"] as const)(
  "preserves the selected colors on a disabled expressive menu item in %s mode",
  async (theme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openFixture();
    await page.getByText("Open menu").click();

    const selected = page.locator("#menu-selected");
    const selectedText = await resolveCssColor(
      page,
      "color-mix(in srgb, var(--on-tertiary-container) 38%, transparent)"
    );
    const selectedFill = await resolveCssColor(
      page,
      "color-mix(in srgb, var(--tertiary-container) 38%, transparent)"
    );
    const disabledText = await resolveCssColor(
      page,
      "color-mix(in srgb, var(--on-surface) 38%, transparent)"
    );

    expect.soft(await readBackground(selected)).toBe(selectedFill);
    expect.soft(await readForegrounds(selected)).toEqual(Array(3).fill(selectedText));
    expect(await readForegrounds(page.locator("#menu-unselected"))).toEqual(
      Array(3).fill(disabledText)
    );
  }
);

it("dims a currentColor menu theme only once per selected row", async ({ page, openFixture }) => {
  await openFixture("currentColor");
  await page.getByText("Open menu").click();
  const expected = await resolveCssColor(page, "color-mix(in srgb, #204060 38%, transparent)");
  expect(await readForegrounds(page.locator("#menu-selected"))).toEqual(Array(3).fill(expected));
});

it("dims disabled menu content inside a colored wrapper", async ({ page, openFixture }) => {
  await openFixture();
  await page.getByText("Open menu").click();
  const disabledError = await resolveCssColor(
    page,
    "color-mix(in srgb, var(--error) 38%, transparent)"
  );
  expect(await readForegrounds(page.locator("#menu-error"))).toEqual(Array(3).fill(disabledError));
});

it("dims the foreground supplied by activeStyle on a disabled selected menu item", async ({
  page,
  openFixture,
}) => {
  await openFixture("custom");
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-selected");
  const expected = await resolveCssColor(page, "color-mix(in srgb, #5d4789 38%, transparent)");
  expect(await readBackground(row)).toBe("rgb(255, 255, 255)");
  expect(await readForegrounds(row)).toEqual(Array(3).fill(expected));
});

it("keeps a translucent disabled row and its sections at the same opacity", async ({
  page,
  openFixture,
}) => {
  await openFixture();
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-selected");
  await row.evaluate((el) => el.style.setProperty("--q-item-color", "rgb(93 71 137 / 18%)"));
  const expected = await resolveCssColor(page, "color-mix(in srgb, #5d4789 18%, transparent)");
  const rowColor = await row.evaluate((el) => getComputedStyle(el).color);
  expect([rowColor, ...(await readForegrounds(row))]).toEqual(Array(4).fill(expected));
});

it("dims local section colors in a disabled selected menu row", async ({ page, openFixture }) => {
  await openFixture();
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-error");
  await row
    .locator(".text-error")
    .evaluate((el) => el.style.setProperty("--q-item-color", "green"));
  await row
    .locator(".q-item__section--trailingIcon")
    .evaluate((el) => el.style.setProperty("--q-item-color", "blue"));
  const green = await resolveCssColor(page, "color-mix(in srgb, green 38%, transparent)");
  const blue = await resolveCssColor(page, "color-mix(in srgb, blue 38%, transparent)");
  expect(await readForegrounds(row)).toEqual([green, green, blue]);
});

it("keeps a nested unselected row neutral inside a disabled selected menu row", async ({
  page,
  openFixture,
}) => {
  await openFixture("nested");
  await page.getByText("Open menu").click();
  const expected = await resolveCssColor(
    page,
    "color-mix(in srgb, var(--on-surface) 38%, transparent)"
  );
  expect(await readForegrounds(page.locator("#menu-nested"))).toEqual(Array(3).fill(expected));
});

it("preserves the selected menu corners when a middle row is disabled", async ({
  page,
  openFixture,
}) => {
  await openFixture();
  await page.getByText("Open menu").click();
  const radii = await page
    .locator("#menu-enabled, #menu-selected")
    .evaluateAll((rows) => rows.map((row) => getComputedStyle(row).borderRadius));
  expect(radii).toEqual(["12px", "12px"]);
});

it.for(["standard", "expressive"])(
  "dims both disabled %s list icon images",
  async (variant, { page, openFixture }) => {
    await openFixture(variant);
    expect(await readImageOpacities(page.locator('[data-list-images="false"]'))).toEqual([1, 1]);
    expect(await readImageOpacities(page.locator('[data-list-images="true"]'))).toEqual([
      0.38, 0.38,
    ]);
  }
);

it("dims an icon image inside a disabled row's avatar only once", async ({ page, openFixture }) => {
  await openFixture();
  expect(await readImageOpacities(page.locator("#avatar"))).toEqual([0.38]);
});

it.for(["filter", "input"])(
  "dims each image on a disabled %s chip once",
  async (kind, { page, openFixture }) => {
    await openFixture();
    const chip = `.q-chip--${kind}`;
    expect(await readImageOpacities(page.locator(chip + ":not([aria-disabled])"))).toEqual([1, 1]);
    expect(await readImageOpacities(page.locator(chip + "[aria-disabled]"))).toEqual([0.38, 0.38]);
  }
);

it.for(["hover", "focus", "press"])(
  "keeps selected expressive list icons readable on %s at maximum contrast",
  async (state, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await openFixture("high-contrast");
    const selected = page.locator("#selected");
    await page.mouse.move(0, 600);
    const foreground = await resolveCssColor(page, "var(--on-secondary-container)");
    expect(await readForegrounds(selected)).toEqual(Array(3).fill(foreground));

    if (state === "focus") {
      await page.keyboard.press("Tab");
      expect(await selected.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
    } else {
      await selected.hover();

      if (state === "press") {
        await page.mouse.down();
        await page.mouse.move(0, 600);
        expect(await selected.evaluate((element) => element.matches(":active"))).toBe(true);
      }
    }

    expect(await readForegrounds(selected)).toEqual(Array(3).fill(foreground));
  }
);

it("keeps the resting icon colors when hovering a passive selected row", async ({
  page,
  openFixture,
}) => {
  await openFixture();
  const row = page.locator("#passive");
  const resting = await resolveCssColor(page, "var(--on-secondary-container)");
  await row.hover();
  expect(await readForegrounds(row)).toEqual([resting, resting, resting]);
});

it("keeps a custom selected foreground on the label and icons during interaction", async ({
  page,
  openFixture,
}) => {
  await openFixture("custom");
  const row = page.locator("#selected");
  const white = Array(3).fill("rgb(255, 255, 255)");

  expect(await readForegrounds(row)).toEqual(white);
  await page.keyboard.press("Tab");
  expect(await row.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
  expect.soft(await readForegrounds(row)).toEqual(white);
  await row.hover();
  await page.mouse.down();
  expect(await readForegrounds(row)).toEqual(white);
});

it("keeps the selected foreground during and after a native drag", async ({
  page,
  openFixture,
}) => {
  await openFixture();
  const row = page.locator("#passive");
  const foreground = await resolveCssColor(page, "var(--on-secondary-container)");

  await row.hover({ position: { x: 16, y: 16 } });
  await page.mouse.down();
  await row.hover({ position: { x: 64, y: 16 } });
  await page.mouse.move(0, 600, { steps: 4 });
  await page.locator("#passive.q-item--dragged").waitFor();
  expect(await readForegrounds(row)).toEqual(Array(3).fill(foreground));

  await page.mouse.up();
  await page.locator("#passive.q-item--dragged").waitFor({ state: "detached" });
  expect(await readForegrounds(row)).toEqual(Array(3).fill(foreground));
});

it("keeps the selected foreground as the pointer leaves a dragged row", async ({
  page,
  openFixture,
}) => {
  await openFixture();
  const row = page.locator("#dragged");
  const foreground = await resolveCssColor(page, "var(--on-secondary-container)");

  await row.hover();
  expect(await readForegrounds(row)).toEqual(Array(3).fill(foreground));
  await page.mouse.move(0, 600);
  expect(await readForegrounds(row)).toEqual(Array(3).fill(foreground));
});
