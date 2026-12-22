import { fail } from '@sveltejs/kit';
import { submitAuth } from '#lib/server/auth.js';

/** @type {import('./$types').Actions} */
export const actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const identifier = String(form.get('identifier') ?? '').trim();
		const password = String(form.get('password') ?? '');
		const values = { identifier };

		if (!identifier || !password) {
			return fail(400, {
				message: 'Enter your username or email and password.',
				values,
				errors: {
					...(!identifier && { identifier: 'Enter your username or email' }),
					...(!password && { password: 'Enter your password' })
				}
			});
		}

		return submitAuth(event, 'login', { identifier, password }, 'auth.login', values);
	}
};
