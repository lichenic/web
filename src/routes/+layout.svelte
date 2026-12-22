<script>
	import { onMount } from 'svelte';
	import '../app.css';

	let { children } = $props();

	onMount(() => {
		const q = matchMedia('(prefers-color-scheme: dark)');
		const apply = () => document.body.classList.toggle('dark', q.matches);
		apply();
		q.addEventListener('change', apply);
		return () => q.removeEventListener('change', apply);
	});
</script>

{@render children()}
