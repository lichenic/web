import { API_ORIGIN } from '$app/env/private';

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

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is { success: true; code: 'posts.list'; data: { id: string }[] }}
 */
function isPostListEnvelope(value) {
	return (
		isRecord(value) &&
		value.success === true &&
		value.code === 'posts.list' &&
		Array.isArray(value.data) &&
		value.data.every((post) => isRecord(post) && typeof post.id === 'string')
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

/**
 * @param {unknown} value
 * @returns {value is { success: true; code: 'posts.get'; data: Post }}
 */
function isPostDetailEnvelope(value) {
	return (
		isRecord(value) && value.success === true && value.code === 'posts.get' && isPost(value.data)
	);
}

/**
 * @param {typeof fetch} fetcher
 * @param {string} url
 */
async function requestJson(fetcher, url) {
	let response;
	try {
		response = await fetcher(url);
	} catch {
		return { status: null, body: null };
	}

	try {
		return { status: response.status, body: await response.json() };
	} catch {
		return { status: response.status, body: null };
	}
}

/** @type {import('./$types').PageServerLoad} */
export async function load({ fetch }) {
	const list = await requestJson(fetch, `${API_ORIGIN}/posts`);

	if (list.status === null) {
		return {
			posts: [],
			apiError: `Could not connect to the API at ${API_ORIGIN}, the server is most likely not running`
		};
	}
	if (list.status < 200 || list.status >= 300) {
		return { posts: [], apiError: `The API returned ${list.status} while loading posts` };
	}
	if (!isPostListEnvelope(list.body)) {
		return { posts: [], apiError: 'The API returned an invalid post list' };
	}

	const results = await Promise.all(
		list.body.data.map(async ({ id }) => ({
			id,
			result: await requestJson(fetch, `${API_ORIGIN}/posts/${encodeURIComponent(id)}`)
		}))
	);

	/** @type {Post[]} */
	const posts = [];
	for (const { id, result } of results) {
		if (result.status === null) {
			return { posts: [], apiError: `Could not connect to the API while loading post ${id}` };
		}
		if (result.status < 200 || result.status >= 300) {
			return { posts: [], apiError: `The API returned ${result.status} while loading post ${id}` };
		}
		if (!isPostDetailEnvelope(result.body)) {
			return { posts: [], apiError: `The API returned invalid data for post ${id}` };
		}
		posts.push(result.body.data);
	}

	return { posts, apiError: null };
}
