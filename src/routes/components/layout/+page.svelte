<script lang="ts">
  import { onMount } from "svelte";
  import { QLayoutDocs } from "#components/layout/docs.js";
  import {
    QBtn,
    QCard,
    QDrawer,
    QFooter,
    QHeader,
    QHeaderTitle,
    QIcon,
    QItem,
    QItemSection,
    QLayout,
    QList,
    QNavItem,
    QRadio,
    QRailbar,
    QSwitch,
    Quaff,
  } from "#lib";
  import { QDocs, QDocsSection } from "#docs";
  import type { QLayoutProps } from "#components/layout/props.js";
  import { docsCtx } from "#docs/QDocs.svelte";
  import { useMeta } from "#lib/meta.js";
  import { pageMeta } from "#docs/metadata.js";
  import { snippet } from "./docs.snippets";

  useMeta(
    pageMeta(
      "QLayout — App Layout for Svelte",
      "Structure your Svelte app with QLayout. Try combinations of headers, footers, drawers, navigation bars, and rails, and configure how they fit together."
    )
  );

  let displayLeftDrawerElement = $state<ReturnType<typeof QDrawer>>();
  let displayLeftDrawer = $state(true);
  let viewArr = $state([
    ["h", "h", "h"],
    ["l", "p", "r"],
    ["f", "f", "f"],
  ]);
  const view = $derived(viewArr.map((v) => v.join("")).join(" ") as QLayoutProps["view"]);

  let showHeader = $state(true);
  let showFooter = $state(true);
  let leftRailbar = $state(true);
  let leftDrawer = $state(true);
  let rightRailbar = $state(false);
  let rightDrawer = $state(false);

  docsCtx.set({
    snippets: () =>
      snippet(view, [showHeader, showFooter, leftRailbar, leftDrawer, rightRailbar, rightDrawer]),
    componentDocs: QLayoutDocs,
  });

  let leftDrawerElement = $state<ReturnType<typeof QDrawer>>();
  let leftDrawerShown = $state(false);

  let rightDrawerElement = $state<ReturnType<typeof QDrawer>>();
  let rightDrawerShown = $state(false);

  onMount(() => {
    leftDrawerShown = leftDrawer && Quaff.screen.gt.sm;
    rightDrawerShown = rightDrawer && Quaff.screen.gt.sm;
  });

  $effect(() => {
    if (!leftDrawer) {
      leftDrawerShown = false;
    } else if (!rightDrawer) {
      rightDrawerShown = false;
    }
  });
</script>

<QDocs>
  {#snippet display()}
    <QLayout view="lhh lpr lfr">
      {#snippet header()}
        <QHeader elevated height={48}>
          <QBtn icon="menu" variant="flat" onclick={displayLeftDrawerElement?.toggle} />
          <QHeaderTitle>Header</QHeaderTitle>
        </QHeader>
      {/snippet}
      {#snippet drawerLeft()}
        <QDrawer
          bind:value={displayLeftDrawer}
          bordered
          style="border-radius: 0"
          bind:this={displayLeftDrawerElement}
          width={150}
          persistent
          behavior="desktop"
        >
          <QList dense>
            <QItem to="#">
              <QIcon name="home" />
              <QItemSection>Home</QItemSection>
            </QItem>
            <QItem to="#">
              <QIcon name="help" />
              <QItemSection>About</QItemSection>
            </QItem>
            <QItem to="#">
              <QIcon name="shopping_cart" />
              <QItemSection>Store</QItemSection>
            </QItem>
            <QItem to="#">
              <QIcon name="mail" />
              <QItemSection>Contact</QItemSection>
            </QItem>
          </QList>
        </QDrawer>
      {/snippet}
      {#snippet railbarRight()}
        <QRailbar side="right" bordered>
          <QNavItem icon="home" label="Home" to="#" />
          <QNavItem icon="help" label="About" to="#" />
        </QRailbar>
      {/snippet}
      {#snippet footer()}
        <QFooter class="flex flex-center" height={48}>
          <h3 class="small">Footer</h3>
        </QFooter>
      {/snippet}
    </QLayout>
  {/snippet}

  {#snippet usage()}
    <div>
      <QDocsSection title="Trying different layouts">
        {#snippet sectionDescription()}
          <p>
            The QLayout component is a powerful tool for creating responsive layouts in your
            application. It allows you to easily create complex layouts with minimal effort.
          </p>
          <p>
            To handle the layout of your application, Quaff provides a <code>view</code> prop that
            allows you to quickly configure one. Use lowercase letters for the four corners.
            Supported uppercase flags, as in <code>hHh LpR fFf</code>, currently behave the same as
            lowercase.
          </p>
          <p>
            For RTL layouts, use <code>drawerStart</code>/<code>drawerEnd</code> and
            <code>railbarStart</code>/<code>railbarEnd</code> snippets with matching
            <code>side="start"</code> (the default) or <code>side="end"</code>. They follow the
            component's inherited <code>dir</code>. The existing left/right snippets and explicit
            <code>side="left"</code>/<code>side="right"</code> remain available for fixed placement.
          </p>
          <p>
            The <code>view</code> columns always describe physical left and right, including in RTL.
            The component's <code>side</code> controls its placement; the snippet name does not.
          </p>
          <p>
            Basically, the <code>view</code> prop can be split in 3 parts of 3 letters:
          </p>
          <ul class="q-pl-md">
            <li>
              The first part defines the header layout. The first letter defines wether the header
              <code>h</code>
              or the railbar and drawer <code>l</code> should extend to the top left corner. The
              second letter is always a <code>h</code>. The third letter defines wether the header
              <code>h</code>
              or the railbar and drawer <code>r</code> should extend to the top right corner.
            </li>
            <li>
              Right now, the second part doesn't have any impact on the layout so using
              <code>lpr</code> by default works well. Note that it might change in the future.
            </li>
            <li>
              Finally, the third part defines the footer layout in the same way the first group
              defines the header layout. The only difference is the <code>h</code> (for header) is
              replaced by
              <code>f</code> (for footer).
            </li>
          </ul>
          <p>
            As the <code>view</code> prop can be a bit tricky to understand at first, here's a sandbox
            where you can try different layout configurations and see how they look in real-time. When
            you find a layout you like, you can copy the code for it and use it in your own application.
          </p>
        {/snippet}

        <QCard bordered class="q-pa-none">
          <QLayout
            {view}
            header={showHeader ? header : undefined}
            railbarLeft={leftRailbar ? railbarLeft : undefined}
            drawerLeft={leftDrawer ? drawerLeft : undefined}
            railbarRight={rightRailbar ? railbarRight : undefined}
            drawerRight={rightDrawer ? drawerRight : undefined}
            footer={showFooter ? footer : undefined}
          >
            {#snippet content()}
              <div class="flex items-center q-mx-auto" style="height: 60vh; max-width: 12rem">
                <QList style="text-align: center;">
                  <QItem>
                    <QItemSection type="toggle">
                      <QSwitch bind:value={showHeader} aria-label="Header" />
                    </QItemSection>
                    <QItemSection>Header</QItemSection>
                  </QItem>
                  <QItem>
                    <QItemSection type="toggle">
                      <QSwitch bind:value={leftRailbar} aria-label="Left Railbar" />
                    </QItemSection>
                    <QItemSection>Left Railbar</QItemSection>
                  </QItem>
                  <QItem>
                    <QItemSection type="toggle">
                      <QSwitch bind:value={rightRailbar} aria-label="Right Railbar" />
                    </QItemSection>
                    <QItemSection>Right Railbar</QItemSection>
                  </QItem>
                  <QItem>
                    <QItemSection type="toggle">
                      <QSwitch bind:value={leftDrawer} aria-label="Left Drawer" />
                    </QItemSection>
                    <QItemSection>Left Drawer</QItemSection>
                  </QItem>
                  <QItem>
                    <QItemSection type="toggle">
                      <QSwitch bind:value={rightDrawer} aria-label="Right Drawer" />
                    </QItemSection>
                    <QItemSection>Right Drawer</QItemSection>
                  </QItem>
                  <QItem>
                    <QItemSection type="toggle">
                      <QSwitch bind:value={showFooter} aria-label="Footer" />
                    </QItemSection>
                    <QItemSection>Footer</QItemSection>
                  </QItem>
                </QList>
              </div>
            {/snippet}
          </QLayout>
        </QCard>
      </QDocsSection>
    </div>
  {/snippet}
</QDocs>

{#snippet header()}
  <QHeader elevated>
    {#if leftDrawer}
      <QBtn
        icon="menu"
        variant="flat"
        onclick={leftDrawerElement?.toggle}
        aria-label="Toggle left drawer"
      />
    {/if}
    <div class="flex column">
      <QRadio bind:selected={viewArr[0][0]} value="h" label="h" />
      <QRadio style="margin: 0" bind:selected={viewArr[0][0]} value="l" label="l" />
    </div>
    <div class="flex column items-center" style="flex-grow: 1">
      <QRadio style="width: fit-content" bind:selected={viewArr[0][1]} value="h" label="h" />
      <QRadio
        style="width: fit-content; margin: 0"
        bind:selected={viewArr[0][1]}
        value="H"
        label="H"
      />
    </div>
    <div class="flex column">
      <QRadio bind:selected={viewArr[0][2]} value="h" label="h" />
      <QRadio style="margin: 0" bind:selected={viewArr[0][2]} value="r" label="r" />
    </div>
    {#if rightDrawer}
      <QBtn
        icon="menu"
        variant="flat"
        onclick={rightDrawerElement?.toggle}
        aria-label="Toggle right drawer"
      />
    {/if}
  </QHeader>
{/snippet}

{#snippet railbarLeft()}
  <QRailbar bordered>
    <QNavItem icon="home" label="Home" to="#" noRipple />
    <QNavItem icon="help" label="About" to="#" noRipple />
    <QNavItem icon="shopping_cart" label="Store" to="#" noRipple />
    <QNavItem icon="mail" label="Contact" to="#" noRipple />
  </QRailbar>
{/snippet}

{#snippet railbarRight()}
  <QRailbar side="right" bordered>
    <QNavItem icon="home" label="Home" to="#" noRipple />
    <QNavItem icon="help" label="About" to="#" noRipple />
    <QNavItem icon="shopping_cart" label="Store" to="#" noRipple />
    <QNavItem icon="mail" label="Contact" to="#" noRipple />
  </QRailbar>
{/snippet}

{#snippet drawerLeft()}
  <QDrawer
    bordered
    width={160}
    persistent={Quaff.screen.gt.sm}
    bind:value={leftDrawerShown}
    bind:this={leftDrawerElement}
    aria-label="Primary navigation"
  >
    <QList>
      <QItem to="#">
        <QIcon name="home" />
        <QItemSection>Home</QItemSection>
      </QItem>
      <QItem to="#">
        <QIcon name="help" />
        <QItemSection>About</QItemSection>
      </QItem>
      <QItem to="#">
        <QIcon name="shopping_cart" />
        <QItemSection>Store</QItemSection>
      </QItem>
      <QItem to="#">
        <QIcon name="mail" />
        <QItemSection>Contact</QItemSection>
      </QItem>
    </QList>
  </QDrawer>
{/snippet}

{#snippet drawerRight()}
  <QDrawer
    side="right"
    bordered
    persistent={Quaff.screen.gt.sm}
    width={160}
    bind:value={rightDrawerShown}
    bind:this={rightDrawerElement}
    aria-label="Secondary navigation"
  >
    <QList>
      <QItem to="#">
        <QIcon name="home" />
        <QItemSection>Home</QItemSection>
      </QItem>
      <QItem to="#">
        <QIcon name="help" />
        <QItemSection>About</QItemSection>
      </QItem>
      <QItem to="#">
        <QIcon name="shopping_cart" />
        <QItemSection>Store</QItemSection>
      </QItem>
      <QItem to="#">
        <QIcon name="mail" />
        <QItemSection>Contact</QItemSection>
      </QItem>
    </QList>
  </QDrawer>
{/snippet}

{#snippet footer()}
  <QFooter bordered>
    {#if leftDrawer}
      <QBtn
        icon="menu"
        variant="flat"
        onclick={leftDrawerElement?.toggle}
        aria-label="Toggle left drawer"
      />
    {/if}
    <div class="flex column">
      <QRadio bind:selected={viewArr[2][0]} value="f" label="f" />
      <QRadio style="margin: 0" bind:selected={viewArr[2][0]} value="l" label="l" />
    </div>
    <div class="flex column items-center" style="flex-grow: 1">
      <QRadio style="width: fit-content" bind:selected={viewArr[2][1]} value="f" label="f" />
      <QRadio
        style="width: fit-content; margin: 0"
        bind:selected={viewArr[2][1]}
        value="F"
        label="F"
      />
    </div>
    <div class="flex column">
      <QRadio bind:selected={viewArr[2][2]} value="f" label="f" />
      <QRadio style="margin: 0" bind:selected={viewArr[2][2]} value="r" label="r" />
    </div>
    {#if rightDrawer}
      <QBtn
        icon="menu"
        variant="flat"
        onclick={rightDrawerElement?.toggle}
        aria-label="Toggle right drawer"
      />
    {/if}
  </QFooter>
{/snippet}

<style lang="scss">
  :global(.q-layout__content > .q-list) {
    max-width: fit-content;
    margin-inline: auto;
  }

  :global(.q-footer > nav) {
    justify-content: center;
  }
</style>
