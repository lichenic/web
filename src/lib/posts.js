import { requestApi } from '#lib/api.js';

/**
 * @typedef {{
 *   id: string;
 *   title: string;
 *   createdAt: string;
 *   author: string;
 *   replyToId: string | null;
 *   counts: { likes: number; reposts: number; replies: number };
 *   viewer: { liked: boolean; reposted: boolean } | null;
 *   blocks: { type: 'text'; content: { text: string } }[];
 * }} Post
 */

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isRecord(value) {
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
		(value.replyToId === null || typeof value.replyToId === 'string') &&
		isRecord(value.counts) &&
		typeof value.counts.likes === 'number' &&
		typeof value.counts.reposts === 'number' &&
		typeof value.counts.replies === 'number' &&
		(value.viewer === null ||
			(isRecord(value.viewer) &&
				typeof value.viewer.liked === 'boolean' &&
				typeof value.viewer.reposted === 'boolean')) &&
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

/**
 * @param {string} id
 * @param {string | null} token
 * @returns {Promise<Post>}
 */
export async function fetchPost(id, token) {
	const post = await requestApi(`/posts/${encodeURIComponent(id)}`, { token });
	if (!isPost(post)) {
		throw new Error(`The API returned invalid data for post ${id}.`);
	}
	return post;
}

/**
 * @param {string} path
 * @param {string | null} token
 * @returns {Promise<Post[]>}
 */
export async function fetchPosts(path, token) {
	const list = await requestApi(path, { token });
	if (!isPostList(list)) {
		throw new Error('The API returned an invalid post list.');
	}

	return Promise.all(list.map(({ id }) => fetchPost(id, token)));
}

/** @param {string} date */
export const formatDate = (date) =>
	new Intl.DateTimeFormat('en-GB', {
		day: '2-digit',
		month: '2-digit',
		year: '2-digit'
	}).format(new Date(date));
