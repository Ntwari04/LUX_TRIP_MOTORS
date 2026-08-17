// PM2 process definitions for production. Paths are resolved relative to
// this file so `pm2 startOrReload ecosystem.config.js` works regardless of
// the shell's current directory on the server.
const path = require('path');

module.exports = {
  apps: [
    {
      name: 'lux-backend',
      cwd: path.join(__dirname, 'apps/backend'),
      script: 'dist/main.js',
      env: { NODE_ENV: 'production' },
    },
    {
      name: 'lux-frontend',
      cwd: path.join(__dirname, 'apps/frontend'),
      script: 'node_modules/.bin/next',
      args: 'start -p 3000',
      env: { NODE_ENV: 'production' },
    },
    {
      name: 'lux-admin',
      cwd: path.join(__dirname, 'apps/admin'),
      script: 'node_modules/.bin/next',
      args: 'start -p 3001',
      env: { NODE_ENV: 'production' },
    },
  ],
};
