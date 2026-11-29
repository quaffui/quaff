import { expect } from "vitest";
import { createComponentTest } from "../support/browserTest";

const it = createComponentTest({
  component: "header/HeaderScrollFixture.svelte",
  stylesheets: ["base", "components/layout", "components/header"],
  readySelector: ".q-header",
  pageOptions: { reducedMotion: "reduce" },
});

it("tracks layout scrolling after hydration with a namespaced ID prefix", async ({
  page,
  pageErrors,
  openFixture,
}) => {
  await openFixture({ ssr: "1", idPrefix: "app:orders" });
  await page.evaluate(() => window.hydrateFixture());
  expect(pageErrors).toEqual([]);
  await page.locator(".q-layout__content").evaluate((el) => el.scrollTo(0, 150));
  await page.locator(".q-header--scrolled").waitFor();
});

it("skips measuring the scroll range when a static header scrolls upwards", async ({
  page,
  openFixture,
}) => {
  await openFixture();
  const content = page.locator(".q-layout__content");
  await content.evaluate((el) => el.scrollTo(0, 300));
  await page.locator(".q-header--scrolled").waitFor();

  const rangeReads = await content.evaluate(async (el) => {
    const readHeight = Object.getOwnPropertyDescriptor(Element.prototype, "scrollHeight")!.get!;
    let reads = 0;
    Object.defineProperty(el, "scrollHeight", {
      get() {
        reads++;
        return readHeight.call(el);
      },
    });
    el.scrollTo(0, 150);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return reads;
  });

  expect(rangeReads).toBe(0);
});
