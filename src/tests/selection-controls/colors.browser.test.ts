import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest";
import { resolveCssColor } from "../support/cssColor";

const it = createComponentTest({
  component: "selection-controls/ColorsFixture.svelte",
  stylesheets: ["base", "components/checkbox", "components/switch", "components/icon"],
  readySelector: ".q-switch",
});

for (const colorScheme of ["light", "dark"] as const) {
  it(`uses primary for the checked switch icon in ${colorScheme} mode`, async ({
    page,
    openFixture,
  }) => {
    await page.emulateMedia({ colorScheme });
    await openFixture();
    const control = page.getByRole("switch", { name: "Notifications" });
    const iconColor = await control.locator(".q-switch__icon--checked").evaluate((icon) => {
      return getComputedStyle(icon).color;
    });

    expect(iconColor).toBe(await resolveCssColor(page, "var(--primary)"));
  });

  it.for(["hover", "keyboard focus", "press"])(
    `pairs the checked switch icon with its handle on %s at maximum contrast in ${colorScheme} mode`,
    async (state, { page, openFixture }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await openFixture();
      await page.getByRole("button", { name: "Maximum contrast" }).click();
      const control = page.getByRole("switch", { name: "Notifications", checked: true });

      if (state === "keyboard focus") {
        await page.keyboard.press("Tab");
        expect(await control.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
      } else {
        await control.hover();

        if (state === "press") {
          await page.mouse.down();
          expect(await control.evaluate((element) => element.matches(":active"))).toBe(true);
        }
      }

      const handleColor = await control.locator(".q-switch__handle").evaluate((handle) => {
        return getComputedStyle(handle).backgroundColor;
      });
      const iconColor = await control.locator(".q-switch__icon--checked").evaluate((icon) => {
        return getComputedStyle(icon).color;
      });

      expect(handleColor).toBe(await resolveCssColor(page, "var(--primary-container)"));
      expect(iconColor).toBe(await resolveCssColor(page, "var(--on-primary-container)"));
    }
  );
}

for (const label of ["Archive", "Favorites"]) {
  it(`paints the pressed ${label} checkbox ripple at 10% opacity`, async ({
    page,
    openFixture,
  }) => {
    await openFixture();
    const checkbox = page.getByRole("checkbox", { name: label });
    await checkbox.hover();
    await page.mouse.down();
    const ripple = page.locator(".q-checkbox:active .q-ripple");
    expect(await ripple.evaluate((element) => getComputedStyle(element).opacity)).toBe("0.1");
    await page.mouse.up();
  });
}
