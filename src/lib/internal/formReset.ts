import { on } from "svelte/events";

export function onFormReset<T extends HTMLElement>(
  reset: (field: T) => void,
  formId?: string | null
) {
  return (field: T) => {
    const form =
      formId == null ? field.closest("form") : field.ownerDocument.getElementById(formId);

    if (!(form instanceof HTMLFormElement)) {
      return;
    }

    return on(form, "reset", (event) => {
      function restore() {
        if (!event.defaultPrevented && field.isConnected) {
          reset(field);
        }
      }

      // A button click can run microtasks before later listeners cancel the reset.
      queueMicrotask(() => (event.eventPhase === Event.NONE ? restore() : setTimeout(restore)));
    });
  };
}
