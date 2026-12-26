import { describe, expect } from "vitest";
import { createComponentTest } from "../support/browserTest";
import { resolveCssColor } from "../support/cssColor";
import type { Locator } from "playwright";

const it = createComponentTest({
  component: "date/PickerColorsFixture.svelte",
  stylesheets: [
    "base",
    "shared/field",
    "components/button",
    "components/dialog",
    "components/menu",
    "components/date",
    "components/time",
    "components/icon",
  ],
  readySelector: '[aria-label="Open picker"]',
  onOpen: async (page) => {
    if (new URL(page.url()).searchParams.has("keyboard")) {
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      return;
    }

    await page.getByLabel("Open picker", { exact: true }).click();
  },
  pageOptions: { reducedMotion: "reduce" },
});

const DISABLED_COLOR = "color-mix(in srgb, var(--on-surface) 38%, transparent)";
const DIAL_COLORS = `.q-time__dial {
  --primary: black;
  --surface-container-highest: black;
  --on-primary: red;
  --on-surface: lime;
}`;

async function expectColor(
  element: Locator,
  expected: string,
  property = "color",
  pseudo?: string
) {
  const actual = await element.evaluate(
    (el, { property, pseudo }) => getComputedStyle(el, pseudo).getPropertyValue(property),
    { property, pseudo }
  );

  expect
    .soft(actual, `${element} ${property}`)
    .toBe(await resolveCssColor(element.page(), expected));
}

async function expectHoverLayer(element: Locator, color: string) {
  const readOpacity = () => element.evaluate((el) => getComputedStyle(el, "::after").opacity);

  await element.hover();
  await expect.poll(readOpacity).toBe("0.08");
  await expectColor(element, color, "background-color", "::after");

  await element.page().mouse.move(0, 0);
  await expect.poll(readOpacity).toBe("0");
}

// Sum the red and green ink on each half of a two-digit label.
async function readDialDigitColors(option: Locator) {
  const png = (await option.screenshot()).toString("base64");

  return option.page().evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    const ink = [0, 0];

    for (let i = 0; i < pixels.length; i += 4) {
      const x = (i / 4) % image.width;
      const digit = x < image.width / 2 ? 0 : 1;
      ink[digit] += pixels[i] - pixels[i + 1];
    }

    return ink.map((balance) => {
      if (balance === 0) {
        return "missing";
      }

      return balance > 0 ? "on-primary" : "on-surface";
    });
  }, png);
}

it("keeps hour colors under the hand while the keyboard selection moves ahead", async ({
  page,
  openFixture,
}) => {
  await openFixture("time&value=10:00");
  // Hold the hand just past 10 while the selected hour advances to 11.
  await page.addStyleTag({
    content: `${DIAL_COLORS}
      .q-time__dial { --q-time-hand-angle: 304deg !important; }
      .q-time__dial-option { --q-time-state-layer-color: black; }`,
  });
  const ten = page.locator('[data-hour="10"]');
  const eleven = page.locator('[data-hour="11"]');
  await ten.press("ArrowRight");

  expect(await eleven.getAttribute("aria-pressed")).toBe("true");
  expect(await readDialDigitColors(ten)).toEqual(["on-primary", "on-primary"]);
  expect(await readDialDigitColors(eleven)).toEqual(["on-surface", "on-surface"]);
});

it.for([
  { minute: "02", colors: ["on-surface", "on-primary"] },
  { minute: "58", colors: ["on-primary", "on-surface"] },
  { minute: "00", colors: ["on-primary", "on-primary"] },
  { minute: "30", colors: ["on-surface", "on-surface"] },
])(
  "paints both digits of 00 relative to the minute hand at 09:$minute",
  async ({ minute, colors }, { page, openFixture }) => {
    await openFixture(`time&value=09:${minute}`);
    await page.addStyleTag({ content: DIAL_COLORS });
    await page.getByRole("radio", { name: /^Select minute/ }).click();
    const zero = page.locator('[data-minute="0"]');
    // Firefox paints no digits when the gradient is clipped directly on a native button.
    expect(await zero.evaluate((button) => getComputedStyle(button).backgroundClip)).not.toBe(
      "text"
    );
    expect(await zero.getAttribute("tabindex")).toBe(minute === "30" ? "-1" : "0");
    expect(await zero.getAttribute("aria-pressed")).toBe(String(minute === "00"));
    expect(await readDialDigitColors(zero)).toEqual(colors);
  }
);

describe.each(["light", "dark"] as const)("%s theme", (colorScheme) => {
  it.beforeEach(async ({ page }) => {
    await page.emulateMedia({ colorScheme });
  });

  it.for(["modal", "docked", "fullscreen"])(
    "dims the %s date confirmation for an incomplete range",
    async (variant, { page, openFixture }) => {
      if (variant === "fullscreen") {
        await page.setViewportSize({ width: 390, height: 844 });
      }

      await openFixture(variant);
      const confirm = page.getByRole("button", {
        name: variant === "fullscreen" ? "Save" : "OK",
        exact: true,
      });
      await expectColor(confirm, "var(--primary)");
      await page.locator('[data-date="2025-04-12"]').click();
      expect(await confirm.isDisabled()).toBe(true);
      await expectColor(confirm, DISABLED_COLOR);
    }
  );

  it.for(["modal", "docked"])(
    "dims date navigation arrows at the limits of the %s picker",
    async (variant, { page, openFixture }) => {
      await openFixture(`${variant}&bounded`);
      const arrows = page.getByRole("button", { name: /^(Previous|Next) (month|year)$/ });
      await arrows.first().waitFor();
      expect(await arrows.count()).toBe(variant === "modal" ? 2 : 4);

      for (const arrow of await arrows.all()) {
        expect(await arrow.isDisabled()).toBe(true);
        await expectColor(arrow.locator(".q-icon"), DISABLED_COLOR);
      }
    }
  );

  it.for(["month", "year"])(
    "dims the other selector when the docked %s list is open",
    async (kind, { page, openFixture }) => {
      await openFixture("docked");
      const active = page.getByRole("button", { name: new RegExp(`^Select ${kind}`) });
      await active.press("Enter");
      await page.getByRole("listbox").waitFor();
      const disabled = page.locator(".q-date__docked-navigation button:disabled");
      await expectColor(active, "var(--primary)");
      await expectColor(disabled, DISABLED_COLOR);
    }
  );

  it("paints the range hover with the foreground paired to each date's fill", async ({
    page,
    openFixture,
  }) => {
    // In this dark Fidelity palette, on-primary-container matches the range fill exactly.
    await openFixture("fidelity");
    const interior = page.locator('[data-date="2025-04-12"]');
    const band = await interior.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(band).toContain(await resolveCssColor(page, "var(--secondary-container)"));
    await expectColor(interior, "var(--on-secondary-container)");
    await expectHoverLayer(interior, "var(--on-secondary-container)");
    const start = page.locator('[data-date="2025-04-10"]');
    await expectHoverLayer(start, "var(--on-primary)");
  });

  it.for(["month", "year"])(
    "keeps the selected %s checkmark as visible as its label at minimum contrast",
    async (kind, { page, openFixture }) => {
      await openFixture("docked&low-contrast&keyboard");
      const selector = page.getByRole("button", { name: new RegExp(`^Select ${kind}`) });
      await selector.press("Enter");
      const selected = page.getByRole("option", { selected: true });
      const check = selected.locator(".q-icon");
      await expect.poll(() => selected.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
      await expectColor(check, "var(--on-surface)");
      await selector.focus();
      await expectColor(check, "var(--on-surface)");
      await selected.hover();
      await expectColor(check, "var(--on-surface)");
      await expectColor(selected, "var(--on-surface)");
    }
  );

  it("dims the time confirmation for an invalid hour", async ({ page, openFixture }) => {
    await openFixture("time&input");
    const confirm = page.getByRole("button", { name: "OK", exact: true });
    await expectColor(confirm, "var(--primary)");
    await page.getByRole("textbox", { name: "Hour", exact: true }).fill("99");
    expect(await confirm.isDisabled()).toBe(true);
    await expectColor(confirm, DISABLED_COLOR);
  });

  it("uses the highest container color for the clock face", async ({ page, openFixture }) => {
    await openFixture("time");
    await expectColor(
      page.locator(".q-time__dial"),
      "var(--surface-container-highest)",
      "background-color"
    );
  });

  it("uses the period's content color for the AM/PM hover layer", async ({ page, openFixture }) => {
    await openFixture("time");
    const selected = page.getByRole("radio", { name: "AM", exact: true });
    const unselected = page.getByRole("radio", { name: "PM", exact: true });
    await expectHoverLayer(selected, "var(--on-tertiary-container)");
    await expectHoverLayer(unselected, "var(--on-surface-variant)");
  });
});
