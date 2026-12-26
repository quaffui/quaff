import { expect } from "vitest";
import { settleAnimations } from "../support/animations";
import { createComponentTest } from "../support/browserTest";
import { resolveCssColor } from "../support/cssColor";
import type { Locator, Page } from "playwright";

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

async function readBaselineMenuColors(page: Page) {
  const icon = await resolveCssColor(page, "var(--on-surface-variant)");
  const label = await resolveCssColor(page, "var(--on-surface)");
  return [icon, label, icon];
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
  "uses baseline menu selection colors for enabled and disabled items in %s mode",
  async (theme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openFixture("standard");
    await page.getByText("Open menu").click();

    const enabled = page.locator("#menu-enabled");
    const disabled = page.locator("#menu-selected");
    const unselected = page.locator("#menu-unselected");
    const fill = await resolveCssColor(page, "var(--surface-container-highest)");
    const disabledFill = await resolveCssColor(
      page,
      "color-mix(in srgb, var(--surface-container-highest) 38%, transparent)"
    );
    const disabledText = await resolveCssColor(
      page,
      "color-mix(in srgb, var(--on-surface) 38%, transparent)"
    );

    const colors = await readBaselineMenuColors(page);
    expect.soft(await readBackground(enabled)).toBe(fill);

    for (const row of [
      enabled,
      page.locator("#menu-wrapped"),
      page.locator("#menu-actions"),
      page.locator("#menu-wrapped-actions"),
    ]) {
      expect.soft(await readForegrounds(row)).toEqual(colors);
    }

    const side = page.locator("#menu-side");
    expect.soft(await readForegrounds(side)).toEqual([colors[0]]);
    expect.soft(await side.evaluate((row) => getComputedStyle(row).color)).toBe(colors[1]);

    expect.soft(await readBackground(disabled)).toBe(disabledFill);

    for (const row of [disabled, page.locator("#menu-nested-disabled")]) {
      expect.soft(await readForegrounds(row)).toEqual(Array(3).fill(disabledText));
    }

    expect(await readBackground(unselected)).toBe(await resolveCssColor(page, "transparent"));
  }
);

it("preserves currentColor and nested control colors in a selected menu row", async ({
  page,
  openFixture,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await openFixture("standard");
  await page.getByText("Open menu").click();
  const label = await resolveCssColor(page, "var(--on-surface)");
  const avatar = await resolveCssColor(page, "var(--on-primary-container)");
  const chip = await resolveCssColor(page, "var(--primary)");
  const error = await resolveCssColor(page, "var(--error)");
  const plain = page.locator("#menu-plain");

  expect
    .soft(await readForegrounds(page.locator("#menu-components")))
    .toEqual([avatar, label, chip, error]);
  expect.soft(await readForegrounds(page.locator("#menu-colors"))).toEqual(Array(4).fill(error));
  expect.soft(await readForegrounds(plain)).toEqual([label]);
  expect.soft(await plain.evaluate((el) => getComputedStyle(el).borderLeftColor)).toBe(label);
  expect
    .soft(await plain.locator(":scope > svg").evaluate((el) => getComputedStyle(el).fill))
    .toBe(label);
  const sideText = page.locator("#menu-side-text");
  expect(await sideText.evaluate((el) => getComputedStyle(el).color)).toBe(label);
});

it.for(["light", "dark"] as const)(
  "uses expressive menu selection colors for enabled and disabled items in %s mode",
  async (theme, { page, openFixture }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openFixture();
    await page.getByText("Open menu").click();

    const enabledColors = Array(3).fill(
      await resolveCssColor(page, "var(--on-tertiary-container)")
    );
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

    expect.soft(await readForegrounds(page.locator("#menu-enabled"))).toEqual(enabledColors);
    expect.soft(await readForegrounds(page.locator("#menu-actions"))).toEqual(enabledColors);
    expect.soft(await readBackground(selected)).toBe(selectedFill);
    expect.soft(await readForegrounds(selected)).toEqual(Array(3).fill(selectedText));
    expect(await readForegrounds(page.locator("#menu-unselected"))).toEqual(
      Array(3).fill(disabledText)
    );
  }
);

it.for([
  {
    prop: "activeStyle",
    value: "background-color: var(--on-surface-variant); /* contrast */ color: white",
    expected: "white",
  },
  { prop: "activeStyle", value: "color: rgb(40 60 80 / 50%)", expected: "rgb(40 60 80 / 50%)" },
  { prop: "activeStyle", value: "color: var(--q-item-color, white)", expected: "white" },
  { prop: "activeStyle", value: "--q-item-color: white", expected: "white" },
  // CSS sees the same declaration boundary inside a quoted value. Keep the row color.
  { prop: "activeStyle", value: `--note: "; color: white"`, expected: "var(--on-surface)" },
  { prop: "activeClass", value: "text-error", expected: "var(--error)" },
  { prop: "activeClass", value: "text-bold text-error", expected: "var(--error)" },
  { prop: "activeClass", value: "text-bold text-error text-italic", expected: "var(--error)" },
  { prop: "activeClass", value: "text-red-5", expected: "var(--color-red-5)" },
  { prop: "activeClass", value: "text-surface-dim", expected: "var(--surface-dim)" },
  { prop: "activeClass", value: "custom-selection", expected: "white" },
  { prop: "activeClass", value: "custom-selection text-bold", expected: "white" },
  { prop: "activeClass", value: "text-bold custom-selection", expected: "white" },
  { prop: "activeClass", value: "text-bold custom-selection text-italic", expected: "white" },
])(
  "inherits the baseline menu row foreground for $prop=$value",
  async ({ prop, value, expected }, { page, openFixture }) => {
    await openFixture({ standard: "", [prop]: value });
    await page.addStyleTag({
      content: ".custom-selection { background-color: var(--on-surface-variant); color: white }",
    });
    await page.getByText("Open menu").click();

    const color = await resolveCssColor(page, expected);

    for (const id of ["menu-enabled", "menu-actions", "menu-wrapped-actions"]) {
      expect.soft(await readForegrounds(page.locator(`#${id}`))).toEqual(Array(3).fill(color));
    }

    expect.soft(await readForegrounds(page.locator("#menu-side"))).toEqual([color]);
    expect.soft(await readForegrounds(page.locator("#menu-plain"))).toEqual([color]);
    expect(await readForegrounds(page.locator("#menu-nested-enabled"))).toEqual(
      await readBaselineMenuColors(page)
    );
  }
);

it("uses --q-menu-selected-color to style selected labels and icons together", async ({
  page,
  openFixture,
}) => {
  await openFixture({ standard: "", rowClass: "custom-contrast", link: "" });
  await page.addStyleTag({
    content: `
      .q-item.custom-contrast {
        background: var(--on-surface-variant);
        --q-menu-selected-color: white;
      }
      #menu-wrapped-actions { color: white }
    `,
  });
  await page.getByText("Open menu").click();

  const white = await resolveCssColor(page, "white");
  const icon = await resolveCssColor(page, "var(--on-surface-variant)");
  expect(await readForegrounds(page.locator("#menu-wrapped-actions"))).toEqual([icon, white, icon]);

  for (const row of [page.locator("a#menu-enabled"), page.locator("#menu-actions")]) {
    expect.soft(await readForegrounds(row)).toEqual(Array(3).fill(white));
  }

  expect(await readForegrounds(page.locator("#menu-side"))).toEqual([white]);
});

it.for([
  { rowClass: "interactive", selector: ".interactive", duration: "0s" },
  { rowClass: "", selector: ".q-menu .q-item--active", duration: "80ms" },
])(
  "follows hover and keyboard focus colors for $selector with a $duration transition",
  async ({ rowClass, selector, duration }, { page, openFixture }) => {
    await openFixture({ standard: "", rowClass });
    await page.addStyleTag({
      content: `
        ${selector} { transition: color ${duration} }
        ${selector}:hover, ${selector}:focus-visible {
          background: var(--on-surface-variant);
          --q-menu-selected-color: white;
        }
      `,
    });
    const trigger = page.getByText("Open menu");
    await trigger.click();
    const row = page.locator("#menu-enabled");
    const baseline = await readBaselineMenuColors(page);
    const white = Array(3).fill(await resolveCssColor(page, "white"));

    await row.hover();
    await expect.poll(() => readForegrounds(row)).toEqual(white);
    await trigger.hover();
    await expect.poll(() => readForegrounds(row)).toEqual(baseline);

    await page.keyboard.press("Tab");
    expect(await row.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
    await expect.poll(() => readForegrounds(row)).toEqual(white);
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => readForegrounds(row)).toEqual(baseline);
  }
);

it("restores icon colors on release outside the menu and follows keyboard focus in place", async ({
  page,
  openFixture,
}) => {
  await openFixture({ standard: "", rowClass: "interactive" });
  await page.addStyleTag({
    content: `
      .interactive:active, .interactive:focus-visible {
        background: var(--on-surface-variant);
        --q-menu-selected-color: white;
      }
    `,
  });
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-enabled");
  const white = Array(3).fill(await resolveCssColor(page, "white"));

  await row.hover();
  await page.mouse.down();
  expect(await readForegrounds(row)).toEqual(white);
  await page.mouse.move(1, 1);
  await page.mouse.up();
  expect(await readForegrounds(row)).toEqual(await readBaselineMenuColors(page));

  await page.keyboard.press("k");
  expect(await row.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
  expect(await readForegrounds(row)).toEqual(white);
});

it("does not start a label transition when hovering a layout-only row", async ({
  page,
  openFixture,
}) => {
  await openFixture({ standard: "", rowClass: "layout" });
  await page.addStyleTag({
    content: ".layout .q-item__section--headline { transition: color 100ms }",
  });
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-enabled");
  const transitions = await row.evaluateHandle((element) => {
    const properties: string[] = [];
    element.addEventListener("transitionrun", (event) => {
      properties.push((event as TransitionEvent).propertyName);
    });

    return properties;
  });

  await row.hover();
  await settleAnimations(row);
  expect(await transitions.jsonValue()).toEqual([]);
});

it("distinguishes a layout class from an explicit foreground matching the list", async ({
  page,
  openFixture,
}) => {
  await openFixture({ standard: "", rowClass: "layout", toggleClass: "layout contrast" });
  await page.addStyleTag({
    content: `
      .layout { padding-inline: 8px; transition: color 100ms, background-color 10s }
      .contrast { background: var(--on-surface-variant); --q-menu-selected-color: var(--on-surface) }
    `,
  });
  await page.getByText("Open menu").click();

  const row = page.locator("#menu-enabled");
  const colors = await readBaselineMenuColors(page);
  expect(await readForegrounds(row)).toEqual(colors);
  await row.click();
  expect(await readForegrounds(row)).toEqual(Array(3).fill(colors[1]));
  const transitions = await row.evaluate((el) =>
    el
      .getAnimations()
      .filter((anim) => anim instanceof CSSTransition)
      .map((anim) => anim.transitionProperty)
  );
  expect(transitions).toContain("background-color");
  await row.click();
  expect(await readForegrounds(row)).toEqual(colors);
});

it.for(["standard", "expressive"])(
  "keeps disabled %s menu icons dimmed with a text-error activeClass",
  async (variant, { page, openFixture }) => {
    await openFixture({ [variant]: "", activeClass: "text-error", disabledActions: "" });
    await page.getByText("Open menu").click();

    const token = variant === "standard" ? "--on-surface" : "--error";
    const dimmed = await resolveCssColor(
      page,
      `color-mix(in srgb, var(${token}) 38%, transparent)`
    );
    const error = await resolveCssColor(page, "var(--error)");
    expect.soft(await readForegrounds(page.locator("#menu-enabled"))).toEqual(Array(3).fill(error));

    for (const id of ["menu-actions", "menu-selected"]) {
      expect.soft(await readForegrounds(page.locator(`#${id}`))).toEqual(Array(3).fill(dimmed));
    }
  }
);

it.for(["text-bold", "text-body2", "text-center", "text-bold text-italic"])(
  "keeps the baseline icon color when activeClass only sets typography (%s)",
  async (activeClass, { page, openFixture }) => {
    await openFixture({ standard: "", activeClass });
    await page.getByText("Open menu").click();
    const colors = await readBaselineMenuColors(page);

    for (const id of ["menu-enabled", "menu-actions", "menu-wrapped-actions"]) {
      expect.soft(await readForegrounds(page.locator(`#${id}`))).toEqual(colors);
    }

    expect(await readForegrounds(page.locator("#menu-side"))).toEqual([colors[0]]);
  }
);

it("inherits custom wrapper colors around menu sections and action icons", async ({
  page,
  openFixture,
}) => {
  await openFixture("standard");
  await page.addStyleTag({
    content: ".custom-ink { background-color: var(--on-surface-variant); color: white }",
  });
  await page.getByText("Open menu").click();

  const sections = page.locator("#menu-wrapped");
  const actions = page.locator("#menu-wrapped-actions");
  const wrappers = actions.locator(
    ".q-item__section--action-leading > span, .q-item__section--side > span.row"
  );
  await sections.evaluate((el) => el.classList.add("custom-ink"));
  await wrappers.evaluateAll((els) => els.forEach((el) => el.classList.add("custom-ink")));

  const white = await resolveCssColor(page, "white");
  const label = await resolveCssColor(page, "var(--on-surface)");
  expect.soft(await readForegrounds(sections)).toEqual([white, white, white]);
  expect(await readForegrounds(actions)).toEqual([white, label, white]);
});

it("distinguishes typography and color utilities on rows and icon wrappers", async ({
  page,
  openFixture,
}) => {
  await openFixture("standard");
  await page.getByText("Open menu").click();
  const wrapper = page.locator("#menu-wrapped-actions .q-item__section--side span.row");
  const baseline = await resolveCssColor(page, "var(--on-surface-variant)");
  const error = await resolveCssColor(page, "var(--error)");

  await wrapper.evaluate((el) => el.classList.add("text-bold", "text-italic"));
  expect.soft(await readForegrounds(wrapper)).toEqual([baseline]);

  await wrapper.evaluate((el) => el.classList.add("text-error"));
  expect.soft(await readForegrounds(wrapper)).toEqual([error]);

  const row = page.locator("#menu-enabled");
  await row.evaluate((el) => el.classList.add("text-error"));
  expect(await readForegrounds(row)).toEqual([error, error, error]);
});

it("preserves translucent menu tokens and currentColor", async ({ page, openFixture }) => {
  await openFixture("standard");
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-enabled");
  await page.locator(".q-menu").evaluate((menu) => {
    menu.style.color = "#204060";
    menu.style.setProperty("--on-surface", "currentColor");
    menu.style.setProperty("--on-surface-variant", "rgb(10 20 30 / 50%)");
  });
  const icon = await resolveCssColor(page, "rgb(10 20 30 / 50%)");
  expect(await readForegrounds(row)).toEqual([icon, "rgb(32, 64, 96)", icon]);
});

it("updates the icons when activeStyle switches between a border and a foreground", async ({
  page,
  openFixture,
}) => {
  await openFixture({ standard: "", rowClass: "text-bold", activeStyle: "border-color: white" });
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-enabled");
  const colors = await readBaselineMenuColors(page);
  expect(await readForegrounds(row)).toEqual(colors);
  await row.click();
  expect(await readForegrounds(row)).toEqual(Array(3).fill("rgb(255, 255, 255)"));
  await row.click();
  expect(await readForegrounds(row)).toEqual(colors);
});

it("uses baseline menu colors over an expressive list's selection colors", async ({
  page,
  openFixture,
}) => {
  await openFixture("standard&expressiveList");
  await page.getByText("Open menu").click();
  const row = page.locator("#menu-enabled");
  const colors = await readBaselineMenuColors(page);
  expect(await readForegrounds(row)).toEqual(colors);

  await row.evaluate((el) => el.style.setProperty("--q-menu-selected-color", "#204060"));
  expect(await readForegrounds(row)).toEqual(Array(3).fill("rgb(32, 64, 96)"));
});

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
