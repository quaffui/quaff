<script lang="ts">
  import QDate from "#components/date/QDate.svelte";
  import QInput from "#components/input/QInput.svelte";
  import QTime from "#components/time/QTime.svelte";
</script>

<main>
  {#each [QDate, QTime] as Picker (Picker)}
    {#snippet docked(disabled: boolean)}
      <Picker variant="docked" {disabled} />
    {/snippet}
    {#each [false, true] as disabled (disabled)}
      <Picker variant="modal" filled {disabled} />
      <Picker variant="modal" outlined {disabled} />
      <QInput outlined {disabled}>
        {#snippet append()}{@render docked(disabled)}{/snippet}
      </QInput>
    {/each}
    <QInput filled>
      {#snippet append()}<Picker variant="adaptive" disabled />{/snippet}
    </QInput>
    {@render docked(true)}
    <div class="legacy">
      <Picker variant="modal" rounded disabled />
      <QInput disabled>
        {#snippet append()}{@render docked(true)}{/snippet}
      </QInput>
    </div>
  {/each}
</main>
