<script lang="ts">
  import QTheme from "#classes/QTheme.svelte.js";
  import QDrawer from "#components/drawer/QDrawer.svelte";
  import QIcon from "#components/icon/QIcon.svelte";
  import QItem from "#components/list/QItem.svelte";
  import QItemSection from "#components/list/QItemSection.svelte";
  import QList from "#components/list/QList.svelte";
  import QNavbar from "#components/navbar/QNavbar.svelte";
  import QNavItem from "#components/nav-item/QNavItem.svelte";
  import QRailbar from "#components/railbar/QRailbar.svelte";

  let { query }: { query: string } = $props();
  const params = $derived(new URLSearchParams(query));
  const expressive = $derived(params.has("expressive"));

  $effect(() => {
    if (params.has("monochrome")) {
      QTheme.setThemeVariant("monochrome");
      QTheme.setContrastLevel(1);
    } else if (params.has("contrast")) {
      QTheme.setContrastLevel(Number(params.get("contrast")));
    }
  });
</script>

{#if params.has("bar")}
  <QNavbar horizontal={params.has("horizontal")}>
    {@render inbox()}
    <QNavItem icon="edit" label="Drafts" />
    <QNavItem icon="send" label="Sent" />
  </QNavbar>
{:else if params.has("rail")}
  <QRailbar expanded={!params.has("collapsed")}>
    {@render inbox()}
  </QRailbar>
{:else}
  <QDrawer value behavior="desktop" overlay={params.has("modal")}>
    <QList {expressive}>
      {@render inbox()}
      <QNavItem icon="edit" label="Drafts">
        {#snippet badge()}{/snippet}
      </QNavItem>
      <QItem clickable active={params.has("active")} id="archive">
        <QItemSection>{#snippet headline()}Archive{/snippet}</QItemSection>
      </QItem>
      {#if expressive}
        <QItem active clickable id="favorites">
          <div><QItemSection type="icon"><QIcon name="star" /></QItemSection></div>
          <QItemSection>Favorites</QItemSection>
          <QItemSection type="trailingIcon"><QIcon name="chevron_right" /></QItemSection>
        </QItem>
      {/if}
      {#if params.has("nested")}
        <QItem active clickable>
          <QList>
            <QItem id="nested">
              <QItemSection type="icon"><QIcon name="star" /></QItemSection>
              <QItemSection>Nested row</QItemSection>
            </QItem>
          </QList>
        </QItem>
      {/if}
    </QList>
  </QDrawer>
{/if}

{#snippet inbox()}
  <QNavItem
    id="inbox"
    icon="inbox"
    label="Inbox"
    active={params.has("active")}
    noRipple={params.has("no-ripple")}
  >
    {#snippet badge()}3{/snippet}
  </QNavItem>
{/snippet}
