import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest";

const it = createComponentTest({
  component: "field/PickerFieldFixture.svelte",
  stylesheets: [
    "base",
    "shared/field",
    "components/button",
    "components/date",
    "components/time",
    "components/icon",
  ],
  readySelector: "main",
});

it.for(["light", "dark", "forced"] as const)(
  "uses the appropriate color for enabled and disabled picker icons in %s mode",
  async (mode, { openFixture, page }) => {
    await page.emulateMedia(mode === "forced" ? { forcedColors: "active" } : { colorScheme: mode });
    await openFixture();
    const colors = await page.evaluate((forced) => {
      const swatch = document.createElement("span");
      document.body.append(swatch);
      swatch.style.color = "var(--on-surface-variant)";
      const enabledColor = getComputedStyle(swatch).color;
      swatch.style.color = forced
        ? "GrayText"
        : "color-mix(in srgb, var(--on-surface) 38%, transparent)";
      const disabledColor = getComputedStyle(swatch).color;
      swatch.remove();

      const selector = forced
        ? "main .q-field--disabled:is(.q-field--filled, .q-field--outlined) button:disabled"
        : ".q-date__field-icon, .q-date__trigger-button, .q-time__field-icon, .q-time__trigger-button";
      return Array.from(document.querySelectorAll<HTMLButtonElement>(selector), (button) => ({
        actual: getComputedStyle(button.querySelector(".q-icon")!).color,
        expected: button.disabled && !button.closest(".legacy") ? disabledColor : enabledColor,
        button: button.className,
      }));
    }, mode === "forced");

    expect(colors).toHaveLength(mode === "forced" ? 6 : 20);

    for (const { actual, expected, button } of colors) {
      expect.soft(actual, button).toBe(expected);
    }
  }
);
