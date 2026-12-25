import { expect } from "vitest";
import { settleAnimations } from "../support/animations";
import { createComponentTest } from "../support/browserTest";
import { readTextContrast } from "../support/cssColor";
import type { Page } from "playwright";

const it = createComponentTest({
  component: "field/ColorFixture.svelte",
  stylesheets: [
    "base",
    "shared/field",
    "components/button",
    "components/icon",
    "components/list",
    "components/menu",
    "components/select",
  ],
  readySelector: ".q-field__input",
  pageOptions: { reducedMotion: "reduce" },
});

const THEMES = ["light", "dark"] as const;
const VARIANTS = ["filled", "outlined"];
const FIELDS = ["input", "select", "editable"];
const CASES = THEMES.flatMap((theme) =>
  VARIANTS.flatMap((variant) => FIELDS.map((field) => ({ theme, variant, field })))
);

async function readFieldColors(page: Page, scope?: string) {
  await settleAnimations(page.locator(scope ?? ".q-field"));

  return page.evaluate((scope) => {
    const root = scope ? document.querySelector(scope)! : document;
    const swatch = document.querySelector<HTMLElement>("#swatch")!;
    const roles = new Map<string, string>();
    const aliases: Record<string, string> = {
      transparent: "transparent",
      GrayText: "GrayText",
      "hovered-error": "color-mix(in srgb, var(--on-surface) 8%, var(--error))",
      "disabled-content": "color-mix(in srgb, var(--on-surface) 38%, transparent)",
      "disabled-outline": "color-mix(in srgb, var(--on-surface) 12%, transparent)",
    };

    for (const role of [
      "on-surface",
      "on-surface-variant",
      "outline",
      "primary",
      "error",
      "tertiary",
      "tertiary-container",
      "on-tertiary-container",
      "surface-container",
      "surface-container-low",
      "surface-container-highest",
      ...Object.keys(aliases),
    ]) {
      swatch.style.color = aliases[role] ?? `var(--${role})`;
      roles.set(getComputedStyle(swatch).color, role);
    }

    function readColor(selector: string, property = "color", pseudo?: string) {
      const element = root.querySelector(selector);

      if (!element) {
        return;
      }

      const style = getComputedStyle(element, pseudo);
      const value = style.getPropertyValue(property);
      let color = property === "box-shadow" ? value.split(" 0px")[0] : value;

      if (property === "color" && style.opacity !== "1") {
        swatch.style.color = `color-mix(in srgb, ${color} ${Number(style.opacity) * 100}%, transparent)`;
        color = getComputedStyle(swatch).color;
      }

      return roles.get(color) ?? color;
    }

    const selected = '[role="option"][aria-selected="true"]';
    const focused = ".q-select__option--focused";

    return {
      menu: readColor('[role="listbox"]', "background-color"),
      selectedLabel: readColor(`${selected} .q-item__section--headline`),
      selectedFill: readColor(selected, "background-color"),
      focusedFill: readColor(focused, "background-color"),
      stateLayer: readColor(focused, "background-color", "::after"),
      stateOpacity: readColor(focused, "opacity", "::after"),
      fill: readColor("label", "background-color"),
      text: readColor("input"),
      placeholder: readColor("input", "color", "::placeholder"),
      caret: readColor("input", "caret-color"),
      label: readColor(".q-field__label-text"),
      line: readColor("fieldset", "border-bottom-color") ?? readColor("label", "box-shadow"),
      leading: readColor(".q-field__snippet-prepend i"),
      before: readColor(".q-field__snippet-before i"),
      after: readColor(".q-field__snippet-after i"),
      trailing: readColor(".q-field__snippet-append i:not(.q-select__arrow-toggle)"),
      suffix: readColor(".suffix"),
      custom: readColor(".q-field__snippet-append > i:nth-child(2)"),
      buttonIcon: readColor("button i"),
      arrow: readColor(".q-select__arrow-toggle"),
      hint: readColor("[aria-live]"),
    };
  }, scope);
}

it.for(CASES)(
  "uses theme roles for the $theme $variant $field",
  async ({ theme, variant, field }, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    const query = `${field}&${variant}`;
    const isInput = field === "input";
    const selectOnly = field === "select";
    const filled = variant === "filled";
    const muted = "on-surface-variant";
    const input = page.locator("input");
    const wrapper = page.locator(".q-field__wrapper");
    await openFixture(query);
    const hasAppend = isInput || !filled;
    const trailingIcon = isInput ? "trailing" : "arrow";
    const custom = hasAppend ? "tertiary" : undefined;
    const suffix = hasAppend ? muted : undefined;
    const resting = {
      text: "on-surface",
      before: "on-surface",
      after: "on-surface",
      placeholder: muted,
      label: muted,
      line: filled ? muted : "outline",
      hint: muted,
      leading: muted,
      [trailingIcon]: muted,
      buttonIcon: hasAppend ? "primary" : undefined,
      custom,
      suffix,
    };
    expect.soft(await readFieldColors(page)).toMatchObject(resting);

    await wrapper.hover();
    const mutedHover = field === "editable" || (isInput && filled);
    expect.soft(await readFieldColors(page)).toMatchObject({
      ...resting,
      label: mutedHover ? muted : "on-surface",
      line: "on-surface",
    });

    await input.focus();
    expect.soft(await readFieldColors(page)).toMatchObject({
      ...resting,
      label: "primary",
      line: "primary",
      caret: selectOnly ? "transparent" : "primary",
      [trailingIcon]: selectOnly ? "primary" : muted,
    });

    await page.mouse.move(0, 0);
    await openFixture(`${query}&error`);
    const hintId = await input.getAttribute("aria-describedby");
    expect(await page.locator(`[id="${hintId}"][aria-live="polite"]`).textContent()).toBe(
      "Choose an address"
    );
    const error = {
      ...resting,
      label: "error",
      line: "error",
      hint: "error",
      [trailingIcon]: "error",
    };
    expect.soft(await readFieldColors(page)).toMatchObject(error);
    await wrapper.hover();
    expect.soft(await readFieldColors(page)).toMatchObject({
      ...error,
      label: "hovered-error",
      line: "hovered-error",
      [trailingIcon]: "hovered-error",
    });
    await input.focus();
    expect.soft(await readFieldColors(page)).toMatchObject({
      ...error,
      caret: selectOnly ? "transparent" : "error",
    });

    await openFixture(`${query}&error&disabled`);
    await wrapper.hover();
    const disabled = "disabled-content";
    expect.soft(await readFieldColors(page)).toMatchObject({
      text: disabled,
      before: disabled,
      after: disabled,
      label: disabled,
      hint: disabled,
      leading: disabled,
      line: filled ? disabled : "disabled-outline",
      [trailingIcon]: disabled,
    });
  }
);

it.for(CASES)(
  "keeps hovered error labels readable on the $theme $variant $field",
  async ({ theme, variant, field }, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    const root = page.locator(".q-field");
    const label = page.locator(".q-field__label-text");

    for (const contrast of [0, 0.5, 1]) {
      await openFixture(`${field}&${variant}&error&contrast=${contrast}`);
      await page.locator(".q-field__wrapper").hover();
      await settleAnimations(root);
      expect
        .soft(await readTextContrast(label), `hover at ${contrast}`)
        .toBeGreaterThanOrEqual(4.5);

      await page.locator("input").focus();
      await settleAnimations(root);
      expect
        .soft(await readTextContrast(label), `focused hover at ${contrast}`)
        .toBeGreaterThanOrEqual(4.5);
    }
  }
);

async function expectPaintedColor(
  page: Page,
  expected: string,
  offsetY: number | "center" = 6,
  selector = ".q-field__wrapper"
) {
  const bounds = (await page.locator(selector).boundingBox())!;
  const swatch = page.locator("#swatch");
  await swatch.evaluate((element, color) => {
    element.style.backgroundColor = color;
  }, expected);
  const sample = (await swatch.boundingBox())!;
  const png = (await page.screenshot()).toString("base64");
  const difference = await page.evaluate(
    async ({ png, bounds, sample, offsetY }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const offset = offsetY === "center" ? bounds.height / 2 : offsetY;
      const y = bounds.y + offset + (offset < 0 ? bounds.height : 0);
      const painted = context.getImageData(bounds.x + bounds.width / 2, y, 1, 1).data;
      const reference = context.getImageData(sample.x + 2, sample.y + 2, 1, 1).data;
      return Math.max(...painted.map((value, index) => Math.abs(value - reference[index])));
    },
    { png, bounds, sample, offsetY }
  );
  expect.soft(difference, selector).toBeLessThanOrEqual(1);
}

it.for(VARIANTS)(
  "dims colored graphics in a disabled %s field",
  async (variant, { page, openFixture }) => {
    for (const disabled of [false, true]) {
      await openFixture(`graphics&${variant}${disabled ? "&disabled" : ""}`, {
        readySelector: 'input[aria-label="Color"]',
      });
      // Sample every red graphic over white, so a single 38% opacity layer gives #ff9e9e.
      await page.addStyleTag({
        content: "main, .q-field__wrapper { background: white !important }",
      });
      const color = disabled ? "#ff9e9e" : "red";

      const inherited = '[aria-label="Inherited status"]';

      for (const selector of ['input[aria-label="Color"]', ".q-icon", inherited, "img"]) {
        await expectPaintedColor(page, color, "center", selector);
      }

      await page
        .locator(inherited)
        .evaluate((el) => (el.parentElement!.style.color = "transparent"));
      await expectPaintedColor(page, "white", "center", inherited);
      await expectPaintedColor(page, "red", "center", '[aria-label="Nested color"]');
    }
  }
);

it("dims a disabled image button once, inside and outside a disabled field", async ({
  page,
  openFixture,
}) => {
  await openFixture("image-buttons");
  const dimmed = "color-mix(in srgb, red 38%, var(--secondary-container))";

  for (const parent of [".q-field__snippet-after", "main"]) {
    await expectPaintedColor(page, "red", "center", `${parent} > button:enabled img`);
    await expectPaintedColor(page, dimmed, "center", `${parent} > button:disabled img`);
  }
});

it.for(THEMES)(
  "paints the field container over a colored surface in %s mode",
  async (theme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openFixture("input&filled&error");
    const surface = "var(--surface-container-highest)";
    const hovered = `color-mix(in srgb, var(--on-surface) 8%, ${surface})`;
    await expectPaintedColor(page, surface);
    await page.locator(".q-field__wrapper").hover();
    await expectPaintedColor(page, hovered);
    await page.locator("input").focus();
    await expectPaintedColor(page, surface);
    await page.locator("input").blur();
    await expectPaintedColor(page, hovered);

    await openFixture("select&filled&disabled");
    await page.locator(".q-field__wrapper").hover();
    await expectPaintedColor(page, "color-mix(in srgb, var(--on-surface) 4%, transparent)");

    for (const field of FIELDS) {
      await openFixture(`${field}&outlined`);
      await page.locator(".q-field__wrapper").hover();
      const hover =
        field === "input" ? "transparent" : "color-mix(in srgb, var(--on-surface) 8%, transparent)";
      await expectPaintedColor(page, hover);
    }
  }
);

it.for(THEMES)(
  "paints one state layer on dropdown options in %s mode",
  async (theme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openFixture("select&filled");
    const input = page.getByRole("combobox");
    await input.press("Enter");
    const options = page.getByRole("listbox");
    await settleAnimations(options);
    const menu = {
      menu: "surface-container",
      selectedFill: "surface-container-highest",
      selectedLabel: "on-surface",
      stateLayer: "on-surface",
    };
    expect
      .soft(await readFieldColors(page))
      .toMatchObject({ ...menu, focusedFill: menu.selectedFill, stateOpacity: "0.1" });

    await input.press("ArrowDown");
    expect
      .soft(await readFieldColors(page))
      .toMatchObject({ ...menu, focusedFill: "transparent", stateOpacity: "0.1" });
    await options.getByRole("option", { name: "Home" }).hover();
    expect
      .soft(await readFieldColors(page))
      .toMatchObject({ ...menu, focusedFill: menu.selectedFill, stateOpacity: "0.08" });

    await openFixture("editable&outlined");
    await input.fill("Off");
    expect(await options.getByRole("option").count()).toBe(1);
    expect(await options.getByRole("option", { name: "Office" }).isVisible()).toBe(true);
    await input.press("Enter");
    expect(await input.inputValue()).toBe("Office");
  }
);

it.for(THEMES)(
  "uses expressive menu colors for selected options in %s mode",
  async (theme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openFixture("select&expressive");
    const input = page.getByRole("combobox");
    await input.press("Enter");
    await settleAnimations(page.getByRole("listbox"));

    const menu = {
      menu: "surface-container-low",
      selectedFill: "tertiary-container",
      selectedLabel: "on-tertiary-container",
      stateOpacity: "0.1",
    };
    expect(await readFieldColors(page)).toMatchObject({
      ...menu,
      focusedFill: menu.selectedFill,
      stateLayer: menu.selectedLabel,
    });

    await input.press("ArrowDown");
    expect(await readFieldColors(page)).toMatchObject({
      ...menu,
      focusedFill: "transparent",
      stateLayer: "on-surface",
    });
  }
);

it("keeps an outlined input independent in a filled select’s after snippet", async ({
  page,
  openFixture,
}) => {
  const inner = ".q-field__snippet-after .q-input";
  await openFixture("select&filled&nested", { readySelector: inner });
  await page.locator(inner).getByRole("textbox").hover();
  expect.soft(await readFieldColors(page, inner)).toMatchObject({
    label: "on-surface",
    line: "on-surface",
    fill: "transparent",
  });
  await page.locator(inner).getByRole("textbox").focus();
  expect.soft(await readFieldColors(page, inner)).toMatchObject({
    label: "primary",
    line: "primary",
    caret: "primary",
    fill: "transparent",
  });
});

it.for(["input&filled", "input&outlined", "select&filled", "select&outlined"])(
  "visibly distinguishes the disabled %s in forced colors",
  async (query, { page, openFixture }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await openFixture(query);
    const field = page.locator(".q-field");
    const enabled = await field.screenshot();
    await openFixture(`${query}&disabled`);
    const disabled = await field.screenshot();
    expect(disabled.equals(enabled)).toBe(false);
    expect(await readFieldColors(page)).toMatchObject({ before: "GrayText", after: "GrayText" });
  }
);

it("paints the underline of an empty filled input in forced colors", async ({
  page,
  openFixture,
}) => {
  await openFixture("empty");
  const wrapper = page.locator(".q-field__wrapper");
  const bounds = await wrapper.boundingBox();
  await page.emulateMedia({ forcedColors: "active" });
  await expectPaintedColor(page, "CanvasText", -1);
  await expectPaintedColor(page, "Canvas", -2);
  await page.keyboard.press("Tab");
  await expectPaintedColor(page, "CanvasText", -3);
  await expectPaintedColor(page, "Canvas", -4);
  expect(await wrapper.boundingBox()).toEqual(bounds);

  await openFixture("empty&disabled");
  await expectPaintedColor(page, "GrayText", -1);
  expect(await wrapper.boundingBox()).toEqual(bounds);
});
