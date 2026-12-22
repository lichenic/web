<script>
	import { Button, Card, Input, Stack } from '@noisyspinach/nssui';
	import { resolve } from '$app/paths';

	/** @type {{ form: import('./$types').ActionData }} */
	let { form } = $props();
</script>

<main class="auth-page">
	<Card>
		<Stack class="auth-card">
			<header>
				<h1>Log in</h1>
				<p>Welcome back to Lichenic.</p>
			</header>

			{#if form?.message && !form?.errors}
				<p class="auth-error" role="alert">{form.message}</p>
			{/if}

			<form method="POST">
				<Input
					id="identifier"
					name="identifier"
					type="text"
					label="Username or email"
					autocomplete="username"
					required
					value={form?.values?.identifier ?? ''}
					error={form?.errors?.identifier}
				/>

				<Input
					id="password"
					name="password"
					type="password"
					label="Password"
					autocomplete="current-password"
					required
					error={form?.errors?.password}
				/>

				<Button type="submit">Log in</Button>
			</form>

			<p class="auth-switch">
				Don't have an account? <a href={resolve('/signup')}>Create an account</a>
			</p>
		</Stack>
	</Card>
</main>
