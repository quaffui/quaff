<script lang="ts">
  import QSelect from "#components/select/QSelect.svelte";

  let { query = "" }: { query?: string } = $props();
</script>

<QSelect
  multiple
  useInput={new URLSearchParams(query).has("editable")}
  filterable
  options={["Home", "Office", "School"]}
  value={["Home", "School"]}
  label="Places"
/>
