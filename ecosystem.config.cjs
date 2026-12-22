const path = require('node:path');

module.exports = {
	apps: [
		{
			name: 'lichenic-web',
			cwd: __dirname,
			script: path.join(__dirname, 'build/index.js'),
			interpreter: 'node',
			instances: 1,
			exec_mode: 'fork',
			autorestart: true,
			watch: false,
			max_memory_restart: '512M',
			env: {
				NODE_ENV: 'production',
				HOST: '0.0.0.0',
				PORT: '5174',
				ORIGIN: 'http://localhost:5174',
				API_ORIGIN: process.env.API_ORIGIN || 'http://127.0.0.1:3011'
			}
		}
	]
};
