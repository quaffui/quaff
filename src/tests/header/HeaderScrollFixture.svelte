<script lang="ts">
  import QHeader from "#components/header/QHeader.svelte";
  import QLayout from "#components/layout/QLayout.svelte";
</script>

<QLayout style="height: 300px">
  {#snippet header()}
    <QHeader>Inbox</QHeader>
  {/snippet}
  <div style="height: 1200px">Messages</div>
</QLayout>
