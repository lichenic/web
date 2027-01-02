<script>
	import { Button, Card, MdCard, Row, Stack } from '@noisyspinach/nssui';
	import { Heart, MessageCircle, Repeat2 } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { getSessionToken, requestApi } from '#lib/api.js';
	import { formatDate, isRecord } from '#lib/posts.js';
	import { isSessionError } from '#lib/session.js';

	/**
	 * @type {{
	 *   post: import('#lib/posts.js').Post;
	 *   signedIn: boolean;
	 *   onreply?: () => void;
	 * }}
	 */
	let { post = $bindable(), signedIn, onreply } = $props();

	let message = $state('');
	let busy = $state(false);

	/** @param {'like' | 'repost'} action */
	async function toggle(action) {
		if (!signedIn) {
			await goto(resolve('/login'));
			return;
		}
		if (busy) return;

		const viewer = post.viewer ?? { liked: false, reposted: false };
		const active = action === 'like' ? viewer.liked : viewer.reposted;
		busy = true;
		message = '';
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
			if (isSessionError(error)) {
				message = `Your session has expired. Log in again to ${action}.`;
			} else {
				message = error instanceof Error ? error.message : 'Something went wrong.';
			}
		} finally {
			busy = false;
		}
	}

	function reply() {
		if (onreply) onreply();
		else void goto(resolve('/posts/[id]', { id: post.id }));
	}
</script>

<article>
	<Card>
		<Stack class="post-layout">
			<Row class="post-meta">
				<strong>{post.author}</strong>
				<span aria-hidden="true">|</span>
				<a href={resolve('/posts/[id]', { id: post.id })}>
					<time datetime={post.createdAt}>{formatDate(post.createdAt)}</time>
				</a>
			</Row>

			<Stack class="post-content">
				{#if post.title}
					<h2>{post.title}</h2>
				{/if}
				{#each post.blocks as block, index (index)}
					<MdCard source={block.content.text} surface={false} />
				{/each}
			</Stack>

			<footer class="post-actions">
				<Row>
					<Button
						variant="ghost"
						type="button"
						aria-label={`Like post, ${post.counts.likes} likes`}
						aria-pressed={post.viewer?.liked ?? false}
						onclick={() => toggle('like')}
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
						onclick={() => toggle('repost')}
					>
						<Repeat2 size={16} aria-hidden="true" />
						<span>{post.counts.reposts}</span>
					</Button>
					<Button
						variant="ghost"
						type="button"
						aria-label={`View ${post.counts.replies} replies`}
						onclick={reply}
					>
						<MessageCircle size={16} aria-hidden="true" />
						<span>{post.counts.replies}</span>
					</Button>
				</Row>
				{#if message}
					<p class="auth-error" role="alert">{message}</p>
				{/if}
			</footer>
		</Stack>
	</Card>
</article>
