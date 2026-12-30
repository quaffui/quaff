<script lang="ts">
  import QBtn from "#components/button/QBtn.svelte";
  import QCodeBlock from "#components/codeBlock/QCodeBlock.svelte";
  import QExpansionItem from "#components/expansion-item/QExpansionItem.svelte";
  import QList from "#components/list/QList.svelte";
  import QSnackbar from "#components/snackbar/QSnackbar.svelte";
  import QTable from "#components/table/QTable.svelte";

  const rows = Array.from({ length: 11 }, (_, index) => ({ id: index + 1 }));
  let submissions = $state(0);

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    submissions++;
  }
</script>

<form onsubmit={handleSubmit}>
  <input aria-label="Title" />
  <QList>
    <QExpansionItem label="Details" expandIconToggle>More details</QExpansionItem>
  </QList>
  <QTable columns={[{ name: "id", label: "ID", field: "id" }]} {rows} />
  <QSnackbar value message="Saved" action={{ label: "Undo" }} dismissible />
  <QCodeBlock language="js" code="42" copiable />
  <QBtn type="submit" label="Save" />
  <output>{submissions}</output>
</form>
