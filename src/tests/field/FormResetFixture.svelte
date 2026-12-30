<script lang="ts">
  import { untrack } from "svelte";
  import QColorPicker from "#components/color-picker/QColorPicker.svelte";
  import QDate from "#components/date/QDate.svelte";
  import QInput from "#components/input/QInput.svelte";
  import QSelect from "#components/select/QSelect.svelte";
  import QRange from "#components/slider/QRange.svelte";
  import QSlider from "#components/slider/QSlider.svelte";
  import QTime from "#components/time/QTime.svelte";

  let { query = "" }: { query?: string } = $props();
  const params = new URLSearchParams(untrack(() => query));
  const defaults = params.has("defaults");
  let volume = $state(25);
  let price = $state<[number, number]>([20, 80]);
  let title = $state("Hello");
  let count = $state(2);
  let code = $state("1234");
  let city = $state("Paris");
  let date = $state("2026-03-10");
  let time = $state("15:30");
  let color = $state("#123456");
  let use24Hours = $state(false);

  function editPickers() {
    city = "Rome";
    date = "2026-04-15";
    time = "16:45";
    color = "#abcdef";
  }
</script>

<form id="settings">
  <QSlider name="volume" aria-label="Volume" bind:value={volume} />
  <QRange
    name="price"
    minAriaLabel="Minimum"
    maxAriaLabel="Maximum"
    defaultValue={defaults ? [10, 90] : undefined}
    bind:value={price}
  />
  <QInput name="title" bind:value={title} />
  <QInput
    name="code"
    mask="##-##"
    unmaskedValue
    defaultValue={defaults ? "42-26" : undefined}
    bind:value={code}
  />
  <QSelect options={["Paris", "Rome"]} useInput bind:value={city} />
  <QDate id="date" locale={use24Hours ? "de-DE" : "en-US"} bind:value={date} />
  <QTime id="time" format24h={use24Hours} bind:value={time} />
  <QColorPicker name="color" inline={params.has("inline")} bind:value={color} />
  <button type="button" onclick={editPickers}>Edit pickers</button>
  <button type="button" onclick={() => (use24Hours = true)}>Change format</button>
  <button type="reset">Reset</button>
</form>

<QInput
  form="settings"
  name="count"
  type="number"
  defaultValue={defaults ? "3" : undefined}
  bind:value={count}
/>
<output>{JSON.stringify({ volume, price, title, code, count, city, date, time, color })}</output>
