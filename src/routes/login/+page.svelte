<script>
	import { Button, Card, Input, Stack } from '@noisyspinach/nssui';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { ApiError, requestApi, setSessionToken } from '#lib/api.js';
	import Captcha from '#lib/Captcha.svelte';
	import { CAP_ENDPOINT } from '#lib/captcha.js';

	let identifier = $state('');
	let password = $state('');
	let message = $state('');
	let submitting = $state(false);
	let capToken = $state('');
	/** @type {Captcha | undefined} */
	let captcha = $state();
	let errors = $state({ identifier: '', password: '' });

	/** @param {SubmitEvent} event */
	async function submit(event) {
		event.preventDefault();
		message = '';
		errors = { identifier: '', password: '' };
		if (!identifier.trim() || !password) {
			errors = {
				identifier: identifier.trim() ? '' : 'Enter your username or email.',
				password: password ? '' : 'Enter your password.'
			};
			return;
		}

		if (CAP_ENDPOINT && !capToken) {
			message = 'Complete the captcha.';
			return;
		}

		submitting = true;
		try {
			const result = await requestApi('/auth/login', {
				method: 'POST',
				body: { identifier: identifier.trim(), password, capToken: capToken || undefined }
			});
			if (
				typeof result !== 'object' ||
				result === null ||
				!('token' in result) ||
				typeof result.token !== 'string'
			) {
				throw new Error('The API returned an invalid login response.');
			}
			setSessionToken(result.token);
			await goto(resolve('/'));
		} catch (error) {
			// tokens only work once
			captcha?.reset();
			if (error instanceof ApiError && error.code === 'auth.invalid_credentials') {
				errors = {
					identifier: 'Check your username/email and password.',
					password: 'Check your username/email and password.'
				};
			} else {
				message = error instanceof Error ? error.message : 'Login failed.';
			}
		} finally {
			submitting = false;
		}
	}
</script>

<main class="auth-page">
	<Card>
		<Stack class="auth-card">
			<header>
				<h1>Log in</h1>
				<p>Welcome back to Lichenic.</p>
			</header>

			{#if message}
				<p class="auth-error" role="alert">{message}</p>
			{/if}

			<form onsubmit={submit} novalidate>
				<Input
					id="identifier"
					name="identifier"
					type="text"
					label="Username or email"
					autocomplete="username"
					required
					bind:value={identifier}
					error={errors.identifier}
				/>

				<Input
					id="password"
					name="password"
					type="password"
					label="Password"
					autocomplete="current-password"
					required
					bind:value={password}
					error={errors.password}
				/>

				<Captcha bind:this={captcha} bind:token={capToken} action="login" />

				<Button type="submit" disabled={submitting}>
					{submitting ? 'Logging in...' : 'Log in'}
				</Button>
			</form>

			<p class="auth-switch">
				Don't have an account? <a href={resolve('/signup')}>Create an account</a>
			</p>
		</Stack>
	</Card>
</main>
