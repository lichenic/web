const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || 'http://127.0.0.1:3011').replace(/\/+$/, '');
const SESSION_KEY = 'lichenic.session';

/**
 * @param {string} message
 * @param {string | null} code
 */
export class ApiError extends Error {
	/**
	 * @param {string} message
	 * @param {string | null} code
	 */
	constructor(message, code) {
		super(message);
		this.name = 'ApiError';
		this.code = code;
	}
}

/**
 * @param {string} path
 * @param {{ method?: string; body?: unknown; token?: string | null }} [options]
 * @returns {Promise<unknown>}
 */
export async function requestApi(path, { method = 'GET', body, token } = {}) {
	const headers = new Headers();
	if (body !== undefined) headers.set('content-type', 'application/json');
	if (token) headers.set('authorization', `Bearer ${token}`);

	/** @type {Response} */
	let response;
	try {
		response = await fetch(`${API_ORIGIN}${path}`, {
			method,
			headers,
			body: body === undefined ? undefined : JSON.stringify(body)
		});
	} catch {
		throw new ApiError(`Could not connect to the API at ${API_ORIGIN}.`, null);
	}

	/** @type {unknown} */
	let result;
	try {
		result = await response.json();
	} catch {
		throw new ApiError('The API returned an invalid response.', null);
	}

	if (
		!response.ok ||
		typeof result !== 'object' ||
		result === null ||
		!('success' in result) ||
		result.success !== true ||
		!('data' in result)
	) {
		const code =
			typeof result === 'object' &&
			result !== null &&
			'code' in result &&
			typeof result.code === 'string'
				? result.code
				: null;
		const message =
			typeof result === 'object' &&
			result !== null &&
			'error' in result &&
			typeof result.error === 'object' &&
			result.error !== null &&
			'message' in result.error &&
			typeof result.error.message === 'string'
				? result.error.message
				: `The API returned ${response.status}.`;

		throw new ApiError(message, code);
	}

	return result.data;
}

export function getSessionToken() {
	return localStorage.getItem(SESSION_KEY);
}

/** @param {string} token */
export function setSessionToken(token) {
	localStorage.setItem(SESSION_KEY, token);
}

export function clearSessionToken() {
	localStorage.removeItem(SESSION_KEY);
}
