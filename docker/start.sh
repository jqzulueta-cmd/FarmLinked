#!/bin/sh
set -e
# Render tells the app which port to listen on
sed -ri "s/^Listen 80$/Listen ${PORT:-80}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:80>/<VirtualHost *:${PORT:-80}>/" /etc/apache2/sites-available/000-default.conf

case "$APP_KEY" in base64:*) ;; *) export APP_KEY="base64:$APP_KEY" ;; esac
export APP_URL="${APP_URL:-$RENDER_EXTERNAL_URL}"

php artisan storage:link --force
php artisan migrate --force

# shortcut: scheduler pauses while Render's free instance sleeps, orders:expire catches up on wake; use a paid Render cron job if it must run on time
su -s /bin/sh www-data -c "php artisan schedule:work" &

exec apache2-foreground
