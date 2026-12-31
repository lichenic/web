<script module>
	/** @type {Record<string, string>} */
	const drafts = {};
</script>

<script>
	import { onMount, untrack } from 'svelte';
	import { Button, Card, Dialog, Row, Stack, Textarea } from '@noisyspinach/nssui';
	import { resolve } from '$app/paths';
	import { ApiError, getSessionToken, requestApi } from '#lib/api.js';
	import { fetchPosts, formatDate } from '#lib/posts.js';

	/**
	 * @type {{
	 *   post: import('#lib/posts.js').Post;
	 *   signedIn: boolean;
	 *   onreplied: () => void;
	 *   onclose: () => void;
	 * }}
	 */
	let { post, signedIn, onreplied, onclose } = $props();

	const path = untrack(() => `/posts/${encodeURIComponent(post.id)}/replies`);

	let open = $state(true);
	let replies = $state(/** @type {import('#lib/posts.js').Post[]} */ ([]));
	let isLoading = $state(true);
	let loadError = $state('');
	let text = $state(untrack(() => drafts[post.id] ?? ''));
	let textError = $state('');
	let message = $state('');
	let submitting = $state(false);

	onMount(() => {
		void load();
	});

	async function load() {
		try {
			replies = await fetchPosts(path, getSessionToken());
			loadError = '';
		} catch (error) {
			loadError = error instanceof Error ? error.message : 'Could not load replies.';
		} finally {
			isLoading = false;
		}
	}

	/** @param {SubmitEvent} event */
	async function submit(event) {
		event.preventDefault();
		if (submitting) return;
		message = '';
		textError = text.trim() ? '' : 'Write something to reply.';
		if (textError) return;

		submitting = true;
		try {
			await requestApi(path, {
				method: 'POST',
				token: getSessionToken(),
				body: { blocks: [{ type: 'text', text: text.trim() }] }
			});
			text = '';
			onreplied();
			await load();
		} catch (error) {
			if (
				error instanceof ApiError &&
				['auth.unauthenticated', 'auth.session_expired'].includes(error.code ?? '')
			) {
				message = 'Your session has expired. Log in again to reply.';
			} else {
				message = error instanceof Error ? error.message : 'Could not send the reply.';
			}
		} finally {
			submitting = false;
		}
	}

	function close() {
		drafts[post.id] = text;
		onclose();
	}
</script>

<Dialog bind:open title="Replies" dismissible={!submitting} onclose={close}>
	<Stack>
		{#if isLoading}
			<p class="status-message">Loading replies...</p>
		{:else if loadError}
			<p class="auth-error" role="alert">{loadError}</p>
		{:else if replies.length === 0}
			<p class="status-message">No replies yet</p>
		{:else}
			{#each replies as reply (reply.id)}
				<article>
					<Card>
						<Row class="post-meta">
							<strong>{reply.author}</strong>
							<span aria-hidden="true">|</span>
							<time datetime={reply.createdAt}>{formatDate(reply.createdAt)}</time>
						</Row>
						<Stack class="post-content">
							{#if reply.title}
								<h2>{reply.title}</h2>
							{/if}
							{#each reply.blocks as block, index (index)}
								<p>{block.content.text}</p>
							{/each}
						</Stack>
					</Card>
				</article>
			{/each}
			{#if post.counts.replies > replies.length}
				<p class="status-message">Showing the first {replies.length} replies</p>
			{/if}
		{/if}

		{#if signedIn}
			<form id="new-reply" onsubmit={submit} novalidate>
				<Stack>
					{#if message}
						<p class="auth-error" role="alert">{message}</p>
					{/if}
					<Textarea
						name="reply"
						label="Your reply"
						maxlength={20000}
						required
						bind:value={text}
						error={textError}
					/>
				</Stack>
			</form>
		{:else}
			<p class="status-message"><a href={resolve('/login')}>Log in</a> to reply</p>
		{/if}
	</Stack>

	{#snippet footer()}
		<Button type="button" disabled={submitting} onclick={() => (open = false)}>Close</Button>
		{#if signedIn}
			<Button variant="primary" type="submit" form="new-reply" disabled={submitting}>
				{submitting ? 'Replying...' : 'Reply'}
			</Button>
		{/if}
	{/snippet}
</Dialog>
