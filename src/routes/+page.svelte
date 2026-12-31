<script>
	import { onMount } from 'svelte';
	import { Button, Card, Row, Stack } from '@noisyspinach/nssui';
	import { Heart, MessageCircle, Repeat2 } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { ApiError, clearSessionToken, getSessionToken, requestApi } from '#lib/api.js';

	/**
	 * @typedef {{
	 *   id: string;
	 *   title: string;
	 *   createdAt: string;
	 *   author: string;
	 *   counts: { likes: number; reposts: number; replies: number };
	 *   blocks: { type: 'text'; content: { text: string } }[];
	 * }} Post
	 */

	let posts = $state(/** @type {Post[]} */ ([]));
	let apiError = $state('');
	let isLoading = $state(true);
	let username = $state('');
	let logoutWarning = $state(false);

	/**
	 * @param {unknown} value
	 * @returns {value is Record<string, unknown>}
	 */
	function isRecord(value) {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	/**
	 * @param {unknown} value
	 * @returns {value is { id: string }[]}
	 */
	function isPostList(value) {
		return (
			Array.isArray(value) && value.every((post) => isRecord(post) && typeof post.id === 'string')
		);
	}

	/**
	 * @param {unknown} value
	 * @returns {value is Post}
	 */
	function isPost(value) {
		return (
			isRecord(value) &&
			typeof value.id === 'string' &&
			typeof value.title === 'string' &&
			typeof value.createdAt === 'string' &&
			typeof value.author === 'string' &&
			isRecord(value.counts) &&
			typeof value.counts.likes === 'number' &&
			typeof value.counts.reposts === 'number' &&
			typeof value.counts.replies === 'number' &&
			Array.isArray(value.blocks) &&
			value.blocks.every(
				(block) =>
					isRecord(block) &&
					block.type === 'text' &&
					isRecord(block.content) &&
					typeof block.content.text === 'string'
			)
		);
	}

	onMount(() => {
		void load();
	});

	async function load() {
		const token = getSessionToken();
		if (token) {
			try {
				const user = await requestApi('/auth/me', { token });
				if (isRecord(user) && typeof user.username === 'string') {
					username = user.username;
				} else {
					clearSessionToken();
				}
			} catch (error) {
				if (
					error instanceof ApiError &&
					['auth.unauthenticated', 'auth.session_expired'].includes(error.code ?? '')
				) {
					clearSessionToken();
				}
			}
		}

		try {
			const list = await requestApi('/posts');
			if (!isPostList(list)) {
				throw new Error('The API returned an invalid post list.');
			}

			posts = await Promise.all(
				list.map(async ({ id }) => {
					const post = await requestApi(`/posts/${encodeURIComponent(id)}`);
					if (!isPost(post)) {
						throw new Error(`The API returned invalid data for post ${id}.`);
					}
					return post;
				})
			);
			apiError = '';
		} catch (error) {
			apiError = error instanceof Error ? error.message : 'Could not load posts.';
		} finally {
			isLoading = false;
		}
	}

	async function logout() {
		const token = getSessionToken();
		try {
			if (token) await requestApi('/auth/logout', { method: 'POST', token });
		} catch {
			logoutWarning = true;
		} finally {
			clearSessionToken();
			username = '';
		}
	}

	/** @param {string} date */
	const formatDate = (date) =>
		new Intl.DateTimeFormat('en-GB', {
			day: '2-digit',
			month: '2-digit',
			year: '2-digit'
		}).format(new Date(date));
</script>

<main class="feed">
	<header class="feed-header">
		<h1>Latest posts</h1>
		<nav aria-label="Account">
			{#if username}
				<span>Signed in as {username}</span>
				<button type="button" onclick={logout}>Log out</button>
			{:else}
				<a href={resolve('/login')}>Log in</a>
				<a href={resolve('/signup')}>Sign up</a>
			{/if}
		</nav>
	</header>

	{#if logoutWarning}
		<p class="auth-error" role="status">
			You are logged out here, but the API could not revoke the session
		</p>
	{/if}

	{#if isLoading}
		<Card>
			<Stack class="post-layout">
				<p class="status-message">Loading posts...</p>
			</Stack>
		</Card>
	{:else if apiError}
		<Card>
			<Stack class="post-layout">
				<h2>Posts are unavailable</h2>
				<p class="status-message">{apiError}</p>
			</Stack>
		</Card>
	{:else if posts.length === 0}
		<Card>
			<Stack class="post-layout">
				<h2>No posts yet</h2>
				<p class="status-message">When someone posts, it will show up here.</p>
			</Stack>
		</Card>
	{:else}
		<Stack class="post-list">
			{#each posts as post (post.id)}
				<article>
					<Card>
						<Stack class="post-layout">
							<Row class="post-meta">
								<strong>{post.author}</strong>
								<span aria-hidden="true">|</span>
								<time datetime={post.createdAt}>{formatDate(post.createdAt)}</time>
							</Row>

							<Stack class="post-content">
								<h2>{post.title}</h2>
								{#each post.blocks as block, index (index)}
									<p>{block.content.text}</p>
								{/each}
							</Stack>

							<footer class="post-actions">
								<Row>
									<Button
										variant="ghost"
										type="button"
										aria-label={`Like post, ${post.counts.likes} likes`}
									>
										<Heart size={16} aria-hidden="true" />
										<span>{post.counts.likes}</span>
									</Button>
									<Button
										variant="ghost"
										type="button"
										aria-label={`Repost, ${post.counts.reposts} reposts`}
									>
										<Repeat2 size={16} aria-hidden="true" />
										<span>{post.counts.reposts}</span>
									</Button>
									<Button
										variant="ghost"
										type="button"
										aria-label={`View ${post.counts.replies} replies`}
									>
										<MessageCircle size={16} aria-hidden="true" />
										<span>{post.counts.replies}</span>
									</Button>
								</Row>
							</footer>
						</Stack>
					</Card>
				</article>
			{/each}
		</Stack>
	{/if}
</main>
