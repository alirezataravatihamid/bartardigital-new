# BartarDigital Infrastructure — no Docker

Ubuntu deployment assets for Nginx, PHP-FPM, Supervisor, PM2, MySQL, Redis and release-based deployments.

- `scripts/setup-ubuntu.sh`: installs runtime dependencies.
- `scripts/deploy-api.sh`: zero-downtime Laravel release deployment.
- `scripts/deploy-next.sh`: deploys a Next.js repository under PM2.
- `nginx/`: reverse proxy and PHP-FPM virtual hosts.
- `supervisor/`: queue worker configuration.
- `pm2/`: Node process definitions.

پنل مدیریت و فروشندگان یک Repository و یک کدبیس هستند. دو process در PM2 فقط برای انتشار دو حالت build اجرا می‌شود: `panel-main` روی پورت 3001 و `panel-seller` روی پورت 3002. هر دو به همان API Laravel متصل‌اند.
