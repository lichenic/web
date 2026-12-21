import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	API_ORIGIN: {
		schema: (value) => (value ?? 'http://127.0.0.1:3011').replace(/\/+$/, '')
	}
});
