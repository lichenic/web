<script>
	import { Button, Card, Input, Stack } from '@noisyspinach/nssui';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { ApiError, requestApi, setSessionToken } from '#lib/api.js';
	import Captcha from '#lib/Captcha.svelte';
	import { CAP_ENDPOINT } from '#lib/captcha.js';

	let username = $state('');
	let email = $state('');
	let password = $state('');
	let message = $state('');
	let submitting = $state(false);
	let capToken = $state('');
	/** @type {Captcha | undefined} */
	let captcha = $state();
	let errors = $state({ username: '', email: '', password: '' });
	let passwordWarning = $derived(
		password.length >= 8 && password.length < 12
			? 'For stronger security, consider using at least 12 characters'
			: undefined
	);

	/** @param {SubmitEvent} event */
	async function submit(event) {
		event.preventDefault();
		message = '';
		errors = { username: '', email: '', password: '' };

		if (!/^[a-z0-9_]{3,24}$/i.test(username.trim())) {
			errors.username = 'Use 3-24 letters, numbers, or underscores.';
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
			errors.email = 'Enter a valid email address.';
		}
		if (password.length < 8 || password.length > 128) {
			errors.password = 'Use 8-128 characters.';
		}
		if (errors.username || errors.email || errors.password) return;

		if (CAP_ENDPOINT && !capToken) {
			message = 'Complete the captcha.';
			return;
		}

		submitting = true;
		try {
			const result = await requestApi('/auth/register', {
				method: 'POST',
				body: {
					username: username.trim(),
					email: email.trim(),
					password,
					capToken: capToken || undefined
				}
			});
			if (
				typeof result !== 'object' ||
				result === null ||
				!('token' in result) ||
				typeof result.token !== 'string'
			) {
				throw new Error('The API returned an invalid signup response.');
			}
			setSessionToken(result.token);
			await goto(resolve('/'));
		} catch (error) {
			// tokens only work once
			captcha?.reset();
			if (error instanceof ApiError && error.code === 'auth.identifier_taken') {
				errors.username = 'Username or email is already in use.';
				errors.email = 'Username or email is already in use.';
			} else {
				message = error instanceof Error ? error.message : 'Signup failed.';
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
				<h1>Create your account</h1>
				<p>Join the conversation on Lichenic.</p>
			</header>

			{#if message}
				<p class="auth-error" role="alert">{message}</p>
			{/if}

			<form onsubmit={submit} novalidate>
				<Input
					id="username"
					name="username"
					type="text"
					label="Username"
					autocomplete="username"
					minlength={3}
					maxlength={24}
					pattern="[A-Za-z0-9_]+"
					required
					bind:value={username}
					error={errors.username}
				/>

				<Input
					id="email"
					name="email"
					type="email"
					label="Email"
					autocomplete="email"
					required
					bind:value={email}
					error={errors.email}
				/>

				<Input
					id="password"
					name="password"
					type="password"
					label="Password"
					autocomplete="new-password"
					minlength={8}
					maxlength={128}
					required
					bind:value={password}
					error={errors.password}
					warn={passwordWarning}
				/>

				<Captcha bind:this={captcha} bind:token={capToken} action="signup" />

				<Button type="submit" disabled={submitting}>
					{submitting ? 'Signing up...' : 'Sign up'}
				</Button>
			</form>

			<p class="auth-switch">
				Already have an account? <a href={resolve('/login')}>Log in</a>
			</p>
		</Stack>
	</Card>
</main>
