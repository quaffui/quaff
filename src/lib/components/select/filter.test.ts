import { expect, it, vi } from "vitest";
import { createFilterRunner } from "./filter.js";

it("ignores an older response after a newer search has updated the options", async () => {
  const applyOptions = vi.fn();
  const runner = createFilterRunner({ onAbort: vi.fn(), onDone: vi.fn() });

  runner.schedule("P", async (_, update) => {
    const cities = await Promise.resolve(["Paris"]);
    update(() => applyOptions(cities));
  });
  runner.schedule("Po", (_, update) => update(() => applyOptions(["Porto"])));
  await Promise.resolve();

  expect(applyOptions).toHaveBeenCalledExactlyOnceWith(["Porto"]);
});

it("ignores updates after a filter is aborted", () => {
  const onAbort = vi.fn();
  const applyOptions = vi.fn();
  const runner = createFilterRunner({ onAbort, onDone: vi.fn() });

  runner.schedule("P", (_, update, abort) => {
    abort();
    update(applyOptions);
  });

  expect(onAbort).toHaveBeenCalledOnce();
  expect(applyOptions).not.toHaveBeenCalled();
});
