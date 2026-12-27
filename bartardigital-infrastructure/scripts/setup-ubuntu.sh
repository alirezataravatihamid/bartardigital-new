#!/usr/bin/env bash
set -euo pipefail
sudo apt update
sudo apt install -y nginx mysql-server redis-server git unzip curl supervisor software-properties-common
sudo add-apt-repository ppa:ondrej/php -y
sudo apt update
sudo apt install -y php8.2-fpm php8.2-cli php8.2-mysql php8.2-curl php8.2-mbstring php8.2-intl php8.2-xml php8.2-zip php8.2-bcmath php8.2-redis php8.2-gd
curl -fsSL https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo corepack enable
sudo corepack prepare pnpm@10.15.0 --activate
sudo npm install -g pm2
sudo systemctl enable --now nginx mysql redis-server php8.2-fpm supervisor
