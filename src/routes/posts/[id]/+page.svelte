<script>
	import Thread from '#lib/Thread.svelte';

	let { params } = $props();
</script>

{#key params.id}
	<Thread id={params.id} />
{/key}
