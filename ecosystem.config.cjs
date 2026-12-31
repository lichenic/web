module.exports = {
	apps: [
		{
			name: 'lichenic-web',
			cwd: __dirname,
			script: 'caddy',
			args: 'run --config Caddyfile --adapter caddyfile',
			interpreter: 'none',
			instances: 1,
			exec_mode: 'fork',
			autorestart: true,
			watch: false,
			max_memory_restart: '512M',
			env: {
				NODE_ENV: 'production'
			}
		}
	]
};
