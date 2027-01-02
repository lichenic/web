import { ApiError, clearSessionToken, getSessionToken, requestApi } from '#lib/api.js';
import { isRecord } from '#lib/posts.js';

/** @param {unknown} error */
export function isSessionError(error) {
	return (
		error instanceof ApiError &&
		['auth.unauthenticated', 'auth.session_expired'].includes(error.code ?? '')
	);
}

/** @returns {Promise<string>} empty when signed out */
export async function fetchUsername() {
	const token = getSessionToken();
	if (!token) return '';

	try {
		const user = await requestApi('/auth/me', { token });
		if (isRecord(user) && typeof user.username === 'string') return user.username;
		clearSessionToken();
	} catch (error) {
		if (isSessionError(error)) clearSessionToken();
	}
	return '';
}
