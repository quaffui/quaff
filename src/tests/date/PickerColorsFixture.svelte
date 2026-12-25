<script lang="ts">
  import { onMount } from "svelte";
  import Quaff from "#classes/Quaff.svelte.js";
  import QTheme from "#classes/QTheme.svelte.js";
  import QDate from "#components/date/QDate.svelte";
  import QTime from "#components/time/QTime.svelte";

  Quaff.init();
  const RANGE = { start: "2025-04-10", end: "2025-04-15" };

  let { query }: { query: string } = $props();
  const params = $derived(new URLSearchParams(query));

  onMount(() => {
    if (params.has("fidelity")) {
      QTheme.setThemeVariant("fidelity");
      QTheme.setTheme("#11dd66");
    }

    if (params.has("low-contrast")) {
      QTheme.setContrastLevel(-1);
    }
  });
</script>

<main>
  {#if params.has("time")}
    <QTime
      aria-label="Open picker"
      locale="en-US"
      value={params.get("value") ?? "09:30"}
      defaultMode={params.has("input") ? "input" : "dial"}
    />
  {:else}
    <QDate
      aria-label="Open picker"
      range
      locale="en-US"
      variant={params.has("docked") ? "docked" : "modal"}
      value={RANGE}
      min={params.has("bounded") ? "2025-04-01" : undefined}
      max={params.has("bounded") ? "2025-04-30" : undefined}
      autoApply={false}
    />
  {/if}
</main>
