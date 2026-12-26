<script lang="ts">
  import { onMount, untrack } from "svelte";
  import QTheme from "#classes/QTheme.svelte.js";
  import QAvatar from "#components/avatar/QAvatar.svelte";
  import QChip from "#components/chip/QChip.svelte";
  import QIcon from "#components/icon/QIcon.svelte";
  import QItem from "#components/list/QItem.svelte";
  import QItemSection from "#components/list/QItemSection.svelte";
  import QList from "#components/list/QList.svelte";
  import QMenu from "#components/menu/QMenu.svelte";

  let { query = "" }: { query?: string } = $props();
  const params = new URLSearchParams(untrack(() => query));
  const expressive = !params.has("standard");
  let overrideColor = $state(false);
  const toggleClass = params.get("toggleClass");
  const rowClass = $derived(overrideColor && toggleClass ? toggleClass : params.get("rowClass"));
  const activeStyle = $derived(
    overrideColor && !toggleClass ? "color: white" : (params.get("activeStyle") ?? undefined)
  );
  const IMAGE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Cpath fill='red' d='M0 0h1v1H0z'/%3E%3C/svg%3E";
  let target = $state<HTMLButtonElement>();
  let open = $state(false);

  onMount(() => {
    if (params.has("high-contrast")) {
      QTheme.setContrastLevel(1);
    }
  });
</script>

{#snippet sections(image = false)}
  {@const icon = image ? { img: IMAGE } : { name: "home" as const }}
  <QItemSection type="icon"><QIcon {...icon} /></QItemSection>
  <QItemSection>Saved</QItemSection>
  <QItemSection type="trailingIcon"><QIcon {...icon} /></QItemSection>
{/snippet}

<QList {expressive}>
  <QItem
    clickable
    active
    id="selected"
    activeStyle={params.has("custom")
      ? "background-color: #1b1b1f; --q-item-color: white"
      : undefined}>{@render sections()}</QItem
  >
  <QItem active draggable id="passive">{@render sections()}</QItem>
  <QItem active clickable dragged id="dragged">{@render sections()}</QItem>
  {#each [false, true] as disabled (disabled)}
    <QItem {disabled} data-list-images={disabled}>{@render sections(true)}</QItem>
  {/each}
  <QItem disabled id="avatar">
    <QItemSection type="icon"><QAvatar><QIcon img={IMAGE} /></QAvatar></QItemSection>
  </QItem>
</QList>

{#each ["filter", "input"] as const as kind (kind)}
  {#each [false, true] as disabled (disabled)}
    <QChip {kind} {disabled} icon={`img:${IMAGE}`} trailingIcon={`img:${IMAGE}`} label="Saved" />
  {/each}
{/each}

<button type="button" bind:this={target} onclick={() => (open = true)}>Open menu</button>
<QMenu
  {target}
  bind:value={open}
  autoClose={false}
  {expressive}
  style={params.has("currentColor")
    ? "color: #204060; --on-tertiary-container: currentColor"
    : undefined}
>
  <QList
    expressive={params.has("expressiveList")}
    activeClass={params.get("activeClass") ?? undefined}
  >
    <QItem
      active
      clickable
      id="menu-enabled"
      class={rowClass}
      href={params.has("link") ? "#saved" : undefined}
      {activeStyle}
      onclick={() => (overrideColor = !overrideColor)}
    >
      {@render sections()}
    </QItem>
    <QItem active {activeStyle}>
      <div id="menu-wrapped" style="display: contents">{@render sections()}</div>
      <QItemSection type="side">
        <span id="menu-side-text">More</span>
        <QList>
          <QItem id="menu-nested-enabled">{@render sections()}</QItem>
          <QItem disabled id="menu-nested-disabled">{@render sections()}</QItem>
        </QList>
      </QItemSection>
    </QItem>
    <QItem
      active
      id="menu-actions"
      class={rowClass}
      {activeStyle}
      disabled={params.has("disabledActions")}
    >
      <QItemSection action>
        {#snippet leading()}<QIcon name="home" />{/snippet}
        Saved
      </QItemSection>
      <QItemSection type="side" action aria-label="Settings">
        <QIcon name="settings" />
      </QItemSection>
    </QItem>
    <QItem active id="menu-side" class={rowClass} {activeStyle}>
      Saved
      <QItemSection type="side" action aria-label="Settings">
        <QIcon name="settings" />
      </QItemSection>
    </QItem>
    <QItem
      active
      id="menu-wrapped-actions"
      class="context-menu-item"
      activeStyle={activeStyle ?? "background-color: transparent"}
    >
      <QItemSection action>
        {#snippet leading()}<span><QIcon name="home" /></span>{/snippet}
        Saved
      </QItemSection>
      <QItemSection type="side" action aria-label="Settings">
        <span class="row"><QIcon name="settings" /></span>
      </QItemSection>
    </QItem>
    <QItem active id="menu-components">
      <QItemSection action>
        {#snippet leading()}<QAvatar><QIcon name="home" /></QAvatar>{/snippet}
        Profile
      </QItemSection>
      <QItemSection type="side">
        <QChip label="Share" icon="share" />
        <button type="button" aria-label="Edit" style="color: var(--error)">
          <QIcon name="edit" />
        </button>
      </QItemSection>
    </QItem>
    <QItem active id="menu-colors">
      <div style="color: var(--error)">{@render sections()}</div>
      <QItemSection type="side" class="text-error"><QIcon name="edit" /></QItemSection>
    </QItem>
    <QItem active id="menu-plain" {activeStyle} style="border-left: 2px solid currentColor">
      <svg fill="currentColor" width="10" height="10"><circle cx="5" cy="5" r="4" /></svg>
      <QIcon><svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" /></svg></QIcon>
      Saved
    </QItem>
    <QItem
      active
      disabled
      id="menu-selected"
      activeStyle={params.has("custom")
        ? "--q-item-color: #5d4789; background-color: white"
        : undefined}
    >
      {@render sections()}
      {#if params.has("nested")}
        <QList>
          <QItem id="menu-nested">{@render sections()}</QItem>
        </QList>
      {/if}
    </QItem>
    <QItem active disabled id="menu-error">
      <div class="text-error">{@render sections()}</div>
    </QItem>
    <QItem disabled id="menu-unselected">{@render sections()}</QItem>
  </QList>
</QMenu>
