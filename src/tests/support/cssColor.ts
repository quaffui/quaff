import { argbFromRgb, Contrast, xyzFromArgb } from "@quaffui/material-color-utilities";
import type { Locator, Page } from "playwright";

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

/** Measure text contrast over solid background colors, including translucent layers. */
export async function readTextContrast(text: Locator) {
  const [background, foreground] = await text.evaluate((element) => {
    const context = document.createElement("canvas").getContext("2d")!;
    const layers: string[] = [];

    for (let node: Element | null = element; node; node = node.parentElement) {
      layers.push(getComputedStyle(node).backgroundColor);
    }

    function paint(color: string) {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
    }

    layers.reverse().forEach(paint);
    const background = Array.from(context.getImageData(0, 0, 1, 1).data);
    paint(getComputedStyle(element).color);
    const foreground = Array.from(context.getImageData(0, 0, 1, 1).data);
    return [background, foreground];
  });

  function getLuminance([red, green, blue]: number[]) {
    return xyzFromArgb(argbFromRgb(red, green, blue))[1];
  }

  return Contrast.ratioOfYs(getLuminance(background), getLuminance(foreground));
}
