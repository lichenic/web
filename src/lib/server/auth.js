import { fail, redirect } from '@sveltejs/kit';
import { API_ORIGIN } from '$app/env/private';

/**
 * @param {import('@sveltejs/kit').RequestEvent} event
 * @param {'login' | 'register'} action
 * @param {Record<string, string>} payload
 * @param {string} expectedCode
 * @param {Record<string, string>} values
 */
export async function submitAuth(event, action, payload, expectedCode, values) {
	let response;
	try {
		response = await event.fetch(`${API_ORIGIN}/auth/${action}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(payload)
		});
	} catch {
		return fail(502, {
			message: 'Could not connect to the authentication service. Please try again.',
			values
		});
	}

	/** @type {unknown} */
	let result;
	try {
		result = await response.json();
	} catch {
		return fail(502, {
			message: 'The authentication service returned an invalid response.',
			values
		});
	}

	if (
		!response.ok ||
		typeof result !== 'object' ||
		result === null ||
		!('success' in result) ||
		result.success !== true
	) {
		const code =
			typeof result === 'object' && result !== null && 'code' in result ? result.code : null;
		const message =
			code === 'auth.identifier_taken'
				? 'That username or email is already in use.'
				: code === 'auth.invalid_credentials'
					? 'Incorrect username/email or password.'
					: code === 'auth.invalid_input'
						? 'Please check your information and try again.'
						: response.status >= 500
							? 'The authentication service is unavailable. Please try again.'
							: 'Authentication failed. Please check your information and try again.';
		const status = response.status >= 400 && response.status < 500 ? response.status : 502;
		const errors =
			code === 'auth.invalid_credentials'
				? {
						identifier: 'Check your username/email and password.',
						password: 'Check your username/email and password.'
					}
				: code === 'auth.identifier_taken'
					? {
							username: 'Username or email is already in use.',
							email: 'Username or email is already in use.'
						}
					: undefined;
		return fail(status, { message, values, ...(errors && { errors }) });
	}

	if (
		!('code' in result) ||
		result.code !== expectedCode ||
		!('data' in result) ||
		typeof result.data !== 'object' ||
		result.data === null ||
		!('token' in result.data) ||
		typeof result.data.token !== 'string'
	) {
		return fail(502, {
			message: 'The authentication service returned an invalid response.',
			values
		});
	}

	event.cookies.set('session', result.data.token, {
		httpOnly: true,
		secure: event.url.protocol === 'https:',
		sameSite: 'lax',
		path: '/',
		maxAge: 7 * 24 * 60 * 60
	});

	throw redirect(303, '/');
}
