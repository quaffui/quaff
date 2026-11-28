<script lang="ts">
  import { untrack } from "svelte";
  import QIcon from "#components/icon/QIcon.svelte";
  import QInput from "#components/input/QInput.svelte";
  import QSelect from "#components/select/QSelect.svelte";

  let { query = "" }: { query?: string } = $props();
  const params = new URLSearchParams(untrack(() => query));
  const fieldProps = {
    label: "Address",
    hint: "Choose an address",
    value: "Home",
    filled: params.has("filled"),
    outlined: params.has("outlined"),
    error: params.has("error"),
    disabled: params.has("disabled"),
  };
</script>

{#snippet prepend()}
  <QIcon name="home" />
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

<main style="background: var(--secondary-container); padding: 32px; width: 400px;">
  {#if params.has("empty")}
    <QInput filled aria-label="Address" disabled={fieldProps.disabled} />
  {:else if params.has("input")}
    <QInput {...fieldProps} {prepend} {append} />
  {:else}
    <QSelect
      {...fieldProps}
      options={["Home", "Office"]}
      useInput={params.has("editable")}
      filterable
      {prepend}
      append={params.has("outlined") ? append : undefined}
      after={params.has("nested") ? after : undefined}
    />
  {/if}
  <div id="swatch" style="width: 8px; height: 8px;"></div>
</main>
