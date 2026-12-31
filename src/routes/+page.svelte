<script>
	import { onMount } from 'svelte';
	import { Button, Card, Row, Stack } from '@noisyspinach/nssui';
	import { Heart, MessageCircle, Repeat2 } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ApiError, clearSessionToken, getSessionToken, requestApi } from '#lib/api.js';
	import { fetchPosts, formatDate, isRecord } from '#lib/posts.js';
	import NewPost from '#lib/NewPost.svelte';
	import Replies from '#lib/Replies.svelte';

	let posts = $state(/** @type {import('#lib/posts.js').Post[]} */ ([]));
	let apiError = $state('');
	let isLoading = $state(true);
	let username = $state('');
	let logoutWarning = $state(false);
	let newPostOpen = $state(false);
	let repliesPost = $state(/** @type {import('#lib/posts.js').Post | null} */ (null));
	let busy = $state(false);
	let actionError = $state({ id: '', message: '' });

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

		await loadPosts();
	}

	async function loadPosts() {
		try {
			posts = await fetchPosts('/posts', getSessionToken());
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
		await loadPosts();
	}

	/**
	 * @param {import('#lib/posts.js').Post} post
	 * @param {'like' | 'repost'} action
	 */
	async function toggle(post, action) {
		if (!username) {
			await goto(resolve('/login'));
			return;
		}
		if (busy) return;

		const viewer = post.viewer ?? { liked: false, reposted: false };
		const active = action === 'like' ? viewer.liked : viewer.reposted;
		busy = true;
		actionError = { id: '', message: '' };
		try {
			const result = await requestApi(`/posts/${encodeURIComponent(post.id)}/${action}`, {
				method: active ? 'DELETE' : 'POST',
				token: getSessionToken()
			});
			const count = isRecord(result) ? result[`${action}Count`] : undefined;
			if (typeof count !== 'number') throw new Error('The API returned an invalid response.');

			if (action === 'like') {
				post.counts.likes = count;
				post.viewer = { ...viewer, liked: !active };
			} else {
				post.counts.reposts = count;
				post.viewer = { ...viewer, reposted: !active };
			}
		} catch (error) {
			let message = error instanceof Error ? error.message : 'Something went wrong.';
			if (
				error instanceof ApiError &&
				['auth.unauthenticated', 'auth.session_expired'].includes(error.code ?? '')
			) {
				message = `Your session has expired. Log in again to ${action}.`;
			}
			actionError = { id: post.id, message };
		} finally {
			busy = false;
		}
	}
</script>

<main class="feed">
	<header class="feed-header">
		<h1>Latest posts</h1>
		<nav aria-label="Account">
			{#if username}
				<span>Signed in as {username}</span>
				<Button variant="ghost" type="button" onclick={logout}>Log out</Button>
				<Button variant="primary" type="button" onclick={() => (newPostOpen = true)}>
					New post
				</Button>
			{:else}
				<a href={resolve('/login')}>Log in</a>
				<a href={resolve('/signup')}>Sign up</a>
			{/if}
		</nav>
	</header>

	{#if username}
		<NewPost bind:open={newPostOpen} onposted={loadPosts} />
	{/if}

	{#if repliesPost}
		<Replies
			post={repliesPost}
			signedIn={Boolean(username)}
			onreplied={() => {
				if (repliesPost) repliesPost.counts.replies += 1;
			}}
			onclose={() => (repliesPost = null)}
		/>
	{/if}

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
								{#if post.title}
									<h2>{post.title}</h2>
								{/if}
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
										aria-pressed={post.viewer?.liked ?? false}
										onclick={() => toggle(post, 'like')}
									>
										<Heart
											size={16}
											fill={post.viewer?.liked ? 'currentColor' : 'none'}
											aria-hidden="true"
										/>
										<span>{post.counts.likes}</span>
									</Button>
									<Button
										variant="ghost"
										type="button"
										aria-label={`Repost, ${post.counts.reposts} reposts`}
										aria-pressed={post.viewer?.reposted ?? false}
										onclick={() => toggle(post, 'repost')}
									>
										<Repeat2 size={16} aria-hidden="true" />
										<span>{post.counts.reposts}</span>
									</Button>
									<Button
										variant="ghost"
										type="button"
										aria-label={`View ${post.counts.replies} replies`}
										onclick={() => (repliesPost = post)}
									>
										<MessageCircle size={16} aria-hidden="true" />
										<span>{post.counts.replies}</span>
									</Button>
								</Row>
								{#if actionError.id === post.id}
									<p class="auth-error" role="alert">{actionError.message}</p>
								{/if}
							</footer>
						</Stack>
					</Card>
				</article>
			{/each}
		</Stack>
	{/if}
</main>
