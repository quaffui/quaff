<script lang="ts">
  import QTheme from "#classes/QTheme.svelte.js";
  import QCheckbox from "#components/checkbox/QCheckbox.svelte";
  import QSwitch from "#components/switch/QSwitch.svelte";
</script>

<button onclick={() => QTheme.setContrastLevel(1)}>Maximum contrast</button>
<QSwitch label="Notifications" value icons />
<QCheckbox label="Archive" />
<QCheckbox label="Favorites" value />
