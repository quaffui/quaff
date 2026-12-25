<script lang="ts">
  import { onMount, untrack } from "svelte";
  import QTheme from "#classes/QTheme.svelte.js";
  import Quaff from "#classes/Quaff.svelte.js";
  import QIconBtn from "#components/button/QIconBtn.svelte";
  import QIcon from "#components/icon/QIcon.svelte";
  import QInput from "#components/input/QInput.svelte";
  import QSelect from "#components/select/QSelect.svelte";

  let { query = "" }: { query?: string } = $props();
  const params = new URLSearchParams(untrack(() => query));
  const contrast = params.get("contrast");
  const RED_IMAGE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Cpath fill='red' d='M0 0h1v1H0z'/%3E%3C/svg%3E";
  const fieldProps = {
    label: "Address",
    hint: "Choose an address",
    value: "Home",
    filled: params.has("filled"),
    outlined: params.has("outlined"),
    error: params.has("error"),
    disabled: params.has("disabled"),
  };

  if (params.has("expressive")) {
    Quaff.init({ expressive: true });
  }

  onMount(() => {
    if (contrast !== null) {
      QTheme.setContrastLevel(Number(contrast));
    }
  });
</script>

{#snippet prepend()}
  <QIcon name="home" />
{/snippet}

{#snippet outsideIcon()}
  <span><QIcon name="info" /></span>
{/snippet}

{#snippet append()}
  <span><QIcon name="info" /></span>
  <QIcon name="star" color="tertiary" />
  <span class="suffix">km</span>
  <button type="button" aria-label="Help" style="color: var(--primary)">
    <QIcon name="help" />
  </button>
{/snippet}

{#snippet after()}
  <QInput outlined label="Extra address" />
{/snippet}

<main
  style="padding: 32px; width: 400px;"
  style:background={contrast === null
    ? "var(--secondary-container)"
    : "var(--surface-container-lowest)"}
>
  {#if params.has("empty")}
    <QInput filled aria-label="Address" disabled={fieldProps.disabled} />
  {:else if params.has("image-buttons")}
    {#snippet imageButtons()}
      <QIconBtn flat icon={`img:${RED_IMAGE}`} aria-label="Enabled action" />
      <QIconBtn flat icon={`img:${RED_IMAGE}`} aria-label="Disabled action" disabled />
    {/snippet}
    <QInput outlined disabled label="Address" after={imageButtons} />
    {@render imageButtons()}
  {:else if params.has("graphics")}
    <QInput {...fieldProps} label="" type="color" value="#ff0000" aria-label="Color">
      {#snippet before()}
        <QIcon color="#ff0000" aria-label="Status">
          <svg viewBox="0 0 1 1"><path d="M0 0h1v1H0z" /></svg>
        </QIcon>
      {/snippet}
      {#snippet prepend()}
        <span style="color: red">
          <svg aria-label="Inherited status" width="16" height="16" fill="currentColor">
            <rect width="16" height="16" />
          </svg>
        </span>
      {/snippet}
      {#snippet append()}
        <img src={RED_IMAGE} alt="Status" width="24" height="24" />
      {/snippet}
      {#snippet after()}
        <QInput type="color" value="#ff0000" aria-label="Nested color" style="width: 72px" />
      {/snippet}
    </QInput>
  {:else if params.has("input")}
    <QInput {...fieldProps} {prepend} {append} before={outsideIcon} after={outsideIcon} />
  {:else}
    <QSelect
      {...fieldProps}
      options={["Home", "Office"]}
      useInput={params.has("editable")}
      filterable
      {prepend}
      before={outsideIcon}
      append={params.has("outlined") ? append : undefined}
      after={params.has("nested") ? after : outsideIcon}
    />
  {/if}
  <div id="swatch" style="width: 8px; height: 8px;"></div>
</main>

<style>
  :global(input[type="color"]) {
    height: 64px;
  }
</style>
