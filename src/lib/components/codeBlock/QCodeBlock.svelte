<script lang="ts">
  import Quaff from "#classes/Quaff.svelte.js";
  import QBtn from "#components/button/QBtn.svelte";
  import { copy, escape } from "#utils";
  import {
    getQuaffHighlighter,
    quaffShikiDarkTheme,
    quaffShikiLightTheme,
  } from "#internal/shikiTheme.js";
  import type { BundledTheme, ThemeRegistration } from "shiki";
  import type { QCodeBlockProps } from "./props";

  // #region:    --- Props
  let {
    language,
    theme = "quaff",
    code = "/* No code found */",
    title,
    copiable,
    ...props
  }: QCodeBlockProps = $props();
  // #endregion: --- Props

  const copyButtonStates = {
    base: { content: "Copy", color: "primary" },
    error: { content: "Error while copying...", color: "error" },
    success: { content: "Copied!", color: "green" },
  } as const;

  // #region:    --- Reactive variables
  let copyStatus = $state<keyof typeof copyButtonStates>("base");
  let html = $state("");
  let preAttributes = $state<{ class?: string; style?: string }>({});

  const copyButton = $derived(copyButtonStates[copyStatus]);
  // #endregion: --- Reactive variables

  // #region:    --- Derived values
  const resolvedTheme = $derived.by(() => {
    if (typeof theme === "string" && theme !== "quaff") {
      return theme;
    }

    const suffix = Quaff.darkMode.isActive ? "dark" : "light";

    if (theme === "quaff") {
      return suffix === "dark" ? quaffShikiDarkTheme : quaffShikiLightTheme;
    }

    return theme[suffix];
  });
  // #endregion: --- Derived values

  // #region:    --- Effects
  $effect(() => {
    void updateHtml(code, language, resolvedTheme);
  });
  // #endregion: --- Effects

  // #region:    --- Functions
  async function copyCode() {
    try {
      await copy(code);
      copyStatus = "success";
    } catch {
      copyStatus = "error";
    }

    setTimeout(() => {
      copyStatus = "base";
    }, 3000);
  }

  async function updateHtml(
    source: string,
    language: QCodeBlockProps["language"],
    resolvedTheme: BundledTheme | ThemeRegistration
  ) {
    try {
      const highlighter = await getQuaffHighlighter(language, resolvedTheme);
      html = highlighter.codeToHtml(source, {
        lang: language,
        theme: resolvedTheme,
        tabindex: false,
        transformers: [
          {
            root(node) {
              preAttributes = {
                class: String(this.pre.properties.class ?? ""),
                style: String(this.pre.properties.style ?? ""),
              };
              // Update only the highlighted spans so the code pane keeps keyboard focus.
              node.children = this.code.children;
            },
          },
        ],
      });
    } catch (error) {
      console.error("Error while highlighting code with Shiki", error);
      preAttributes = {};
      html = escape(source);
    }
  }
  // #endregion: --- Functions
</script>

<div {...props} class="q-code-block" data-quaff>
  {#if copiable}
    <div
      class="q-code-block__title-section q-pb-sm"
      class:items-center={title}
      class:justify-between={title}
      class:justify-end={!title}
    >
      {#if title}
        <h4 class="q-ma-none">{title}</h4>
      {/if}
      <QBtn
        type="button"
        class="border-{copyButton.color} text-{copyButton.color}"
        style="flex-shrink: 0"
        size="sm"
        icon="content_copy"
        variant="outlined"
        onclick={copyCode}
      >
        {copyButton.content}
      </QBtn>
    </div>
  {:else if title}
    <h4>{title}</h4>
  {/if}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (The scrollable code pane needs keyboard focus.) -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- Shiki output; fallback source is escaped. -->
  <pre {...preAttributes}><code tabindex="0">{@html html || escape(code)}</code></pre>
</div>

<style lang="scss">
  @use "$css/mixins";

  .q-code-block {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-radius: inherit;

    :global(pre) {
      display: flex;
      flex-direction: column;
      min-height: 0;
      text-align: left;
      padding: 16px;
      overflow: hidden;
      background-color: var(--surface-container);
      color: var(--on-surface);
    }

    :global(pre > code) {
      display: block;
      min-height: 0;
      padding-inline-end: 16px;
      padding-block-end: 16px;
      overflow: auto;
      border-radius: 0;
    }
  }

  .q-code-block__title-section {
    display: flex;
    flex-shrink: 0;
    flex-wrap: wrap;
    gap: 8px;
  }

  @include mixins.up-to-sm {
    :global(.q-dialog:has(.q-code-block__title-section)) {
      min-width: auto;
    }

    .q-code-block__title-section {
      flex-direction: column;
    }
  }
</style>
