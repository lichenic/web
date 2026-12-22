<script>
	import { Button, Card, Input, Stack } from '@noisyspinach/nssui';
	import { resolve } from '$app/paths';

	/** @type {{ form: { message?: string; values?: { username?: string; email?: string }; errors?: { username?: string; email?: string; password?: string } } }} */
	let { form } = $props();
	let password = $state('');
	let passwordWarning = $derived(
		password.length >= 8 && password.length < 12
			? 'For stronger security, consider using at least 12 characters'
			: undefined
	);
</script>

<main class="auth-page">
	<Card>
		<Stack class="auth-card">
			<header>
				<h1>Create your account</h1>
				<p>Join the conversation on Lichenic.</p>
			</header>

			{#if form?.message && !form?.errors}
				<p class="auth-error" role="alert">{form.message}</p>
			{/if}

			<form method="POST" novalidate>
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
					value={form?.values?.username ?? ''}
					error={form?.errors?.username}
				/>

				<Input
					id="email"
					name="email"
					type="email"
					label="Email"
					autocomplete="email"
					required
					value={form?.values?.email ?? ''}
					error={form?.errors?.email}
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
					error={form?.errors?.password}
					warn={passwordWarning}
				/>

				<Button type="submit">Sign up</Button>
			</form>

			<p class="auth-switch">
				Already have an account? <a href={resolve('/login')}>Log in</a>
			</p>
		</Stack>
	</Card>
</main>
