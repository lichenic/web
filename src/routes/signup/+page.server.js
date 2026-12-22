import { fail } from '@sveltejs/kit';
import { submitAuth } from '#lib/server/auth.js';

/** @type {import('./$types').Actions} */
export const actions = {
	default: async (
		/** @type {import("@sveltejs/kit").RequestEvent<Record<string, never>, "/" | "/login" | "/signup" | null>} */ event
	) => {
		const form = await event.request.formData();
		const username = String(form.get('username') ?? '').trim();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');
		const values = { username, email };

		if (!/^[a-z0-9_]{3,24}$/i.test(username)) {
			return fail(400, {
				message: 'Username must be 3-24 characters and use only letters, numbers, or underscores',
				values,
				errors: {
					username: 'Use 3-24 letters, numbers, or underscores',
					email: undefined,
					password: undefined
				}
			});
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			return fail(400, {
				message: 'Enter a valid email address.',
				values,
				errors: {
					username: undefined,
					email: 'Enter a valid email address.',
					password: undefined
				}
			});
		}
		if (password.length < 8 || password.length > 128) {
			return fail(400, {
				message: 'Password must be between 8 and 128 characters',
				values,
				errors: {
					username: undefined,
					email: undefined,
					password: 'Use 8-128 characters.'
				}
			});
		}

		return submitAuth(event, 'register', { username, email, password }, 'auth.register', values);
	}
};
