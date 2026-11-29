import QScrollObserver from "#classes/QScrollObserver.svelte.js";

/** Observes the header or footer's layout scroll area while the bar is provided. */
export function useRevealScrollObserver(getBar: () => HTMLElement | undefined) {
  let scroll = $state<QScrollObserver | undefined>();

  $effect(() => {
    const bar = getBar();

    if (!bar) {
      scroll = undefined;
      return;
    }

    const content = bar.parentElement?.querySelector<HTMLElement>(":scope > .q-layout__content");
    const observer = new QScrollObserver(content);
    scroll = observer;

    return () => {
      observer.destroy();
      scroll = undefined;
    };
  });

  return {
    get scroll() {
      return scroll;
    },
  };
}
