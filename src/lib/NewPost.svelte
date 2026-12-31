<script>
	import { Button, Dialog, Input, Stack, Textarea } from '@noisyspinach/nssui';
	import { ApiError, getSessionToken, requestApi } from '#lib/api.js';

	/** @type {{ open?: boolean; onposted: () => void }} */
	let { open = $bindable(false), onposted } = $props();

	let title = $state('');
	let text = $state('');
	let message = $state('');
	let submitting = $state(false);
	let textError = $state('');

	/** @param {SubmitEvent} event */
	async function submit(event) {
		event.preventDefault();
		if (submitting) return;
		message = '';
		textError = text.trim() ? '' : 'Write something to post.';
		if (textError) return;

		submitting = true;
		try {
			await requestApi('/posts', {
				method: 'POST',
				token: getSessionToken(),
				body: { title: title.trim(), blocks: [{ type: 'text', text: text.trim() }] }
			});
			title = '';
			text = '';
			open = false;
			onposted();
		} catch (error) {
			if (
				error instanceof ApiError &&
				['auth.unauthenticated', 'auth.session_expired'].includes(error.code ?? '')
			) {
				message = 'Your session has expired. Log in again to post.';
			} else {
				message = error instanceof Error ? error.message : 'Could not create the post.';
			}
		} finally {
			submitting = false;
		}
	}
</script>

<Dialog bind:open title="New post" dismissible={!submitting}>
	<form id="new-post" onsubmit={submit} novalidate>
		<Stack>
			{#if message}
				<p class="auth-error" role="alert">{message}</p>
			{/if}

			<Input name="title" type="text" label="Title (optional)" maxlength={200} bind:value={title} />

			<Textarea
				name="text"
				label="Text"
				rows={6}
				maxlength={20000}
				required
				bind:value={text}
				error={textError}
			/>
		</Stack>
	</form>

	{#snippet footer()}
		<Button type="button" disabled={submitting} onclick={() => (open = false)}>Cancel</Button>
		<Button variant="primary" type="submit" form="new-post" disabled={submitting}>
			{submitting ? 'Posting...' : 'Post'}
		</Button>
	{/snippet}
</Dialog>
