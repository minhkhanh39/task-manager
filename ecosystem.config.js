// PM2 Ecosystem File
// Sử dụng: pm2 start ecosystem.config.js --env production

module.exports = {
  apps: [
    {
      name: 'task-manager',
      script: 'src/app.js',
      cwd: '/var/www/task-manager',

      // Cluster mode tận dụng đa nhân CPU
      instances: 'max',
      exec_mode: 'cluster',

      // Tự khởi động lại khi crash
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',

      // Biến môi trường
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },

      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/var/log/pm2/task-manager-error.log',
      out_file: '/var/log/pm2/task-manager-out.log',
      merge_logs: true,

      // Graceful restart
      kill_timeout: 5000,
      listen_timeout: 8000,
    },
  ],
};
