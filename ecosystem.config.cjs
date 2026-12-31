const path = require('node:path');

module.exports = {
	apps: [
		{
			name: 'lichenic-web',
			cwd: __dirname,
			script: 'serve',
			instances: 1,
			exec_mode: 'fork',
			autorestart: true,
			watch: false,
			max_memory_restart: '512M',
			env: {
				NODE_ENV: 'production',
				PM2_SERVE_PATH: path.join(__dirname, 'build'),
				PM2_SERVE_PORT: '5174',
				PM2_SERVE_SPA: 'true'
			}
		}
	]
};
