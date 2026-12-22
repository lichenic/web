<script>
	import { Button, Card, Row, Stack } from '@noisyspinach/nssui';
	import { Heart, MessageCircle, Repeat2 } from '@lucide/svelte';
	import { resolve } from '$app/paths';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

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
			{#if data.username}
				<span>Signed in as {data.username}</span>
				<form method="POST" action="?/logout">
					<button type="submit">Log out</button>
				</form>
			{:else}
				<a href={resolve('/login')}>Log in</a>
				<a href={resolve('/signup')}>Sign up</a>
			{/if}
		</nav>
	</header>

	{#if data.logoutWarning}
		<p class="auth-error" role="status">
			You are logged out here, but the API could not revoke the session
		</p>
	{/if}

	{#if data.apiError}
		<Card>
			<Stack class="post-layout">
				<h2>Posts are unavailable</h2>
				<p class="status-message">{data.apiError}</p>
			</Stack>
		</Card>
	{:else if data.posts.length === 0}
		<Card>
			<Stack class="post-layout">
				<h2>No posts yet</h2>
				<p class="status-message">When someone posts, it will show up here.</p>
			</Stack>
		</Card>
	{:else}
		<Stack class="post-list">
			{#each data.posts as post (post.id)}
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
