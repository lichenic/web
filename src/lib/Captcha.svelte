<script>
	import 'cap-widget';
	import { CAP_ENDPOINT } from '#lib/captcha.js';

	/** @type {{ action: string; token?: string }} */
	let { action, token = $bindable('') } = $props();

	/** @type {(HTMLElement & { reset: () => void }) | undefined} */
	let widget = $state();

	export function reset() {
		widget?.reset();
	}

	/** @param {Event} event */
	function clearToken(event) {
		token = '';
		Object.assign(event.target ?? {}, { elements: [] });
	}
</script>

{#if CAP_ENDPOINT}
	<cap-widget
		bind:this={widget}
		data-cap-api-endpoint={CAP_ENDPOINT}
		data-cap-action={action}
		onsolve={(/** @type {CustomEvent<{ token: string }>} */ event) => (token = event.detail.token)}
		onreset={clearToken}
	></cap-widget>
{/if}
