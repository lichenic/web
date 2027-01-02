<script>
	import { onMount } from 'svelte';
	import { Button, Card, Stack } from '@noisyspinach/nssui';
	import { resolve } from '$app/paths';
	import { clearSessionToken, getSessionToken, requestApi } from '#lib/api.js';
	import { fetchPosts } from '#lib/posts.js';
	import { fetchUsername } from '#lib/session.js';
	import NewPost from '#lib/NewPost.svelte';
	import PostCard from '#lib/PostCard.svelte';

	let posts = $state(/** @type {import('#lib/posts.js').Post[]} */ ([]));
	let apiError = $state('');
	let isLoading = $state(true);
	let username = $state('');
	let logoutWarning = $state(false);
	let newPostOpen = $state(false);

	onMount(() => {
		void load();
	});

	async function load() {
		username = await fetchUsername();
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
			{#each posts as post, index (post.id)}
				<PostCard bind:post={posts[index]} signedIn={Boolean(username)} />
			{/each}
		</Stack>
	{/if}
</main>
