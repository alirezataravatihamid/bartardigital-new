module.exports = {
  apps: [
    {
      name: "bartardigital-panel-seller",
      cwd: "/var/www/bartardigital-panel/current",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3002",
      instances: 2,
      exec_mode: "cluster",
      autorestart: true,
      max_memory_restart: "1G",
      env: { NODE_ENV: "production", PORT: "3002", NEXT_PUBLIC_PANEL_MODE: "seller" },
    },
  ],
};
