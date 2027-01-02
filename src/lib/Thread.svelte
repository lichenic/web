<script>
	import { onMount } from 'svelte';
	import { Button, Card, Stack, Textarea } from '@noisyspinach/nssui';
	import { resolve } from '$app/paths';
	import { ApiError, getSessionToken, requestApi } from '#lib/api.js';
	import { fetchPost, fetchPosts, isRecord } from '#lib/posts.js';
	import { fetchUsername, isSessionError } from '#lib/session.js';
	import PostCard from '#lib/PostCard.svelte';

	/** @type {{ id: string }} */
	let { id } = $props();

	let post = $state(/** @type {import('#lib/posts.js').Post | null} */ (null));
	let replies = $state(/** @type {import('#lib/posts.js').Post[]} */ ([]));
	let username = $state('');
	let loadError = $state('');
	let text = $state('');
	let textError = $state('');
	let message = $state('');
	let submitting = $state(false);

	let path = $derived(`/posts/${encodeURIComponent(id)}/replies`);

	onMount(() => {
		void load();
	});

	async function load() {
		username = await fetchUsername();
		try {
			const token = getSessionToken();
			[post, replies] = await Promise.all([fetchPost(id, token), fetchPosts(path, token)]);
		} catch (error) {
			if (error instanceof ApiError && error.code === 'posts.not_found') {
				loadError = 'This post does not exist.';
			} else {
				loadError = error instanceof Error ? error.message : 'Could not load the post.';
			}
		}
	}

	/** @param {SubmitEvent} event */
	async function submit(event) {
		event.preventDefault();
		if (submitting || !post) return;
		message = '';
		textError = text.trim() ? '' : 'Write something to reply.';
		if (textError) return;

		submitting = true;
		try {
			const token = getSessionToken();
			const reply = await requestApi(path, {
				method: 'POST',
				token,
				body: { blocks: [{ type: 'text', text: text.trim() }] }
			});
			text = '';
			post.counts.replies += 1;
			if (!isRecord(reply) || typeof reply.id !== 'string') {
				throw new Error('The API returned an invalid response.');
			}
			replies.push(await fetchPost(reply.id, token));
		} catch (error) {
			if (isSessionError(error)) {
				message = 'Your session has expired. Log in again to reply.';
			} else {
				message = error instanceof Error ? error.message : 'Could not send the reply.';
			}
		} finally {
			submitting = false;
		}
	}
</script>

<main class="feed">
	<header class="feed-header">
		<h1>Post</h1>
		<nav aria-label="Posts">
			{#if post?.replyToId}
				<a href={resolve('/posts/[id]', { id: post.replyToId })}>View original post</a>
			{/if}
			<a href={resolve('/')}>Latest posts</a>
		</nav>
	</header>

	{#if loadError}
		<Card>
			<Stack class="post-layout">
				<h2>Post is unavailable</h2>
				<p class="status-message">{loadError}</p>
			</Stack>
		</Card>
	{:else if !post}
		<Card>
			<Stack class="post-layout">
				<p class="status-message">Loading post...</p>
			</Stack>
		</Card>
	{:else}
		<Stack class="post-list">
			<PostCard
				bind:post
				signedIn={Boolean(username)}
				onreply={() => document.getElementById('reply')?.focus()}
			/>

			{#if username}
				<form onsubmit={submit} novalidate>
					<Stack>
						{#if message}
							<p class="auth-error" role="alert">{message}</p>
						{/if}
						<Textarea
							id="reply"
							name="reply"
							label="Your reply"
							autosize
							maxlength={20000}
							required
							bind:value={text}
							error={textError}
						/>
						<Button variant="primary" type="submit" disabled={submitting}>
							{submitting ? 'Replying...' : 'Reply'}
						</Button>
					</Stack>
				</form>
			{:else}
				<p class="status-message"><a id="reply" href={resolve('/login')}>Log in</a> to reply</p>
			{/if}

			<h2 class="replies-title">Replies</h2>
			{#each replies as reply, index (reply.id)}
				<PostCard bind:post={replies[index]} signedIn={Boolean(username)} />
			{:else}
				<p class="status-message">No replies yet</p>
			{/each}
			{#if post.counts.replies > replies.length}
				<p class="status-message">Showing {replies.length} of {post.counts.replies} replies</p>
			{/if}
		</Stack>
	{/if}
</main>
