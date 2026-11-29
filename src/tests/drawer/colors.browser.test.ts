import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest";
import { resolveCssColor } from "../support/cssColor";
import type { Locator } from "playwright";

const it = createComponentTest({
  component: "drawer/NavigationColorFixture.svelte",
  stylesheets: [
    "base",
    "components/badge",
    "components/list",
    "components/nav-item",
    "components/drawer",
    "components/railbar",
  ],
  readySelector: "#inbox",
  pageOptions: { reducedMotion: "reduce" },
});

// Sample empty space inside the row, away from the label and badge.
function getBackgroundClip(row: Locator) {
  return row.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { x: Math.floor(box.x + box.width / 2), y: Math.floor(box.y + 8), width: 1, height: 1 };
  });
}

it("uses a 32% scrim for modal drawers", async ({ page, openFixture }) => {
  await openFixture("modal");
  const scrim = page.locator(".q-drawer__scrim--active");
  await expect.poll(() => scrim.evaluate((el) => getComputedStyle(el).opacity)).toBe("0.32");
});

it.for(["light", "dark"] as const)(
  "uses a plain drawer count and preserves the dot in %s mode",
  async (colorScheme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme });
    await openFixture();
    const badges = page.locator(".q-nav-item__badge");
    expect(
      await badges.evaluateAll((els) =>
        els.map((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor])
      )
    ).toEqual([
      [await resolveCssColor(page, "var(--on-surface-variant)"), "rgba(0, 0, 0, 0)"],
      [await resolveCssColor(page, "var(--on-error)"), await resolveCssColor(page, "var(--error)")],
    ]);
  }
);

it.for(["hover", "focus", "press"])(
  "uses on-surface for the inactive drawer icon and label on %s",
  async (state, { page, openFixture }) => {
    await openFixture();
    const inbox = page.getByRole("button", { name: "Inbox" });
    const muted = await resolveCssColor(page, "var(--on-surface-variant)");
    const color = await resolveCssColor(page, "var(--on-surface)");
    const readColors = () =>
      inbox
        .locator(".q-icon, .q-nav-item__label")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
    expect(await readColors()).toEqual([muted, muted]);
    if (state === "focus") {
      await page.keyboard.press("Tab");
      expect(await inbox.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
    } else {
      await inbox.hover();
      if (state === "press") {
        await page.mouse.down();
      }
    }
    expect(await readColors()).toEqual([color, color]);
  }
);

it.for(["#inbox", "#archive"])(
  "keeps the selected drawer color for the state layer and ripple on %s",
  async (selector, { page, openFixture }) => {
    await openFixture("active");
    const row = page.locator(selector);
    const layer = selector === "#inbox" ? row.locator(".q-nav-item__target") : row;
    const readLayer = () => layer.evaluate((el) => getComputedStyle(el, "::after").backgroundColor);
    const selected = await resolveCssColor(page, "var(--on-secondary-container)");
    await row.hover();
    expect(await readLayer()).toBe(selected);
    await page.mouse.down();
    const ripple = await row
      .locator(".q-ripple")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect([await readLayer(), ripple]).toEqual([selected, selected]);
    await page.mouse.up();
  }
);

it.for(["#inbox", "#archive"])(
  "paints a visible touch press on the unselected drawer row %s at maximum contrast",
  async (selector, { page, openFixture }) => {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await page.emulateMedia({ colorScheme: "light" });
    await openFixture("monochrome");
    const row = page.locator(selector);
    const clip = await getBackgroundClip(row);
    const resting = await page.screenshot({ clip });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: clip.x, y: clip.y }],
    });

    try {
      const ripple = row.locator(".q-ripple");
      await ripple.waitFor({ state: "attached" });
      expect(await page.screenshot({ clip, animations: "disabled" })).not.toEqual(resting);
      const expected = await resolveCssColor(page, "var(--on-surface)");
      const layer = selector === "#inbox" ? row.locator(".q-nav-item__target") : row;
      expect(await layer.evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(
        expected
      );
      expect(await ripple.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(expected);
    } finally {
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await session.detach();
    }
  }
);

it("paints a visible hover layer on an unselected expanded rail destination at maximum contrast", async ({
  page,
  openFixture,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openFixture("rail&monochrome");
  const inbox = page.getByRole("button", { name: "Inbox" });
  const clip = await getBackgroundClip(inbox);
  const resting = await page.screenshot({ clip });
  await inbox.hover();
  expect(await page.screenshot({ clip })).not.toEqual(resting);
  const color = await resolveCssColor(page, "var(--on-surface)");
  const target = inbox.locator(".q-nav-item__target");
  expect(await target.evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(
    color
  );
  expect(
    await inbox.locator(".q-badge").evaluate((el) => getComputedStyle(el).backgroundColor)
  ).toBe(await resolveCssColor(page, "var(--error)"));
  await page.mouse.down();
  expect(
    await inbox.locator(".q-ripple").evaluate((el) => getComputedStyle(el).backgroundColor)
  ).toBe(color);
});

it.for(["rail&active", "rail&collapsed"])(
  "keeps the secondary container interaction color for %s",
  async (query, { page, openFixture }) => {
    await openFixture(query);
    const inbox = page.getByRole("button", { name: "Inbox" });
    await inbox.hover();
    expect(
      await inbox
        .locator(".q-nav-item__target")
        .evaluate((el) => getComputedStyle(el, "::after").backgroundColor)
    ).toBe(await resolveCssColor(page, "var(--on-secondary-container)"));
  }
);

it("keeps wrapped and direct icons in the active drawer destination color", async ({
  page,
  openFixture,
}) => {
  await openFixture("expressive");
  const row = page.locator("#favorites");
  const expected = Array(3).fill(await resolveCssColor(page, "var(--on-secondary-container)"));
  const readColors = () =>
    row
      .locator(".q-icon, .q-item__section--headline")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).color));

  expect(await readColors()).toEqual(expected);
  await page.keyboard.press("Tab");
  expect(await row.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
  expect.soft(await readColors()).toEqual(expected);
  await row.hover();
  expect.soft(await readColors()).toEqual(expected);
  await page.mouse.down();
  expect(await readColors()).toEqual(expected);
});

it("keeps a nested unselected row's colors inside a standard active destination", async ({
  page,
  openFixture,
}) => {
  await openFixture("nested");
  const nested = page.locator("#nested");
  const expected = [
    await resolveCssColor(page, "var(--on-surface-variant)"),
    await resolveCssColor(page, "var(--on-surface)"),
  ];
  const readColors = () =>
    nested
      .locator(".q-icon, .q-item__section--headline")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
  expect.soft(await readColors()).toEqual(expected);
  await nested.hover();
  expect(await readColors()).toEqual(expected);
});

it.for(["drawer", "rail"])(
  "respects the %s destination's state layer color on hover and press",
  async (query, { page, openFixture }) => {
    await openFixture(query);
    const inbox = page.getByRole("button", { name: "Inbox" });
    const custom = "rgb(32, 56, 90)";
    await page.evaluate(
      (color) =>
        document.documentElement.style.setProperty("--q-nav-item-state-layer-color", color),
      custom
    );
    await inbox.hover();
    const target = inbox.locator(".q-nav-item__target");
    expect(await target.evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(
      custom
    );
    await page.mouse.down();
    expect(
      await inbox.locator(".q-ripple").evaluate((el) => getComputedStyle(el).backgroundColor)
    ).toBe(custom);
  }
);
