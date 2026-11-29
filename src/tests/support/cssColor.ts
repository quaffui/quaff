import type { Page } from "playwright";

/** Resolve a theme token or color mix in the fixture's current color scheme. */
export function resolveCssColor(page: Page, color: string) {
  return page.evaluate((value) => {
    const swatch = document.createElement("span");
    swatch.style.color = value;
    document.body.append(swatch);
    const resolved = getComputedStyle(swatch).color;
    swatch.remove();

    return resolved;
  }, color);
}
