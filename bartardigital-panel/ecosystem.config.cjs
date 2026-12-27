module.exports = {
  apps: [
    {
      name: "bartardigital-panel-main",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3001",
      instances: 2,
      exec_mode: "cluster",
      autorestart: true,
      max_memory_restart: "1G",
      env: { NODE_ENV: "production", PORT: "3001", HOSTNAME: "127.0.0.1", NEXT_PUBLIC_PANEL_MODE: "main" },
    },
    {
      name: "bartardigital-panel-seller",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3002",
      instances: 2,
      exec_mode: "cluster",
      autorestart: true,
      max_memory_restart: "1G",
      env: { NODE_ENV: "production", PORT: "3002", HOSTNAME: "127.0.0.1", NEXT_PUBLIC_PANEL_MODE: "seller" },
    },
  ],
};
