#!/bin/sh
set -e
# Render tells the app which port to listen on
sed -ri "s/^Listen 80$/Listen ${PORT:-80}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:80>/<VirtualHost *:${PORT:-80}>/" /etc/apache2/sites-available/000-default.conf

case "$APP_KEY" in base64:*) ;; *) export APP_KEY="base64:$APP_KEY" ;; esac
export APP_URL="${APP_URL:-$RENDER_EXTERNAL_URL}"

# First boot on an empty database: create it; after migrating, seed only the admin (ADMIN_EMAIL / ADMIN_PASSWORD env).
# No data dump ships with the app: the old one held real people's details.
export MYSQL_PWD="$DB_PASSWORD"
db() { mariadb -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USERNAME" --ssl-ca="$MYSQL_ATTR_SSL_CA" --ssl-verify-server-cert "$@"; }
db -e "CREATE DATABASE IF NOT EXISTS \`$DB_DATABASE\`"
FRESH=""
if [ -z "$(db -N -e "SHOW TABLES LIKE 'migrations'" "$DB_DATABASE")" ]; then FRESH=1; fi
unset MYSQL_PWD

php artisan storage:link --force
php artisan migrate --force
if [ -n "$FRESH" ]; then php artisan db:seed --class=AdminSeeder --force; fi
# as www-data so the app can still write into folders this creates
su -s /bin/sh www-data -c "php artisan uploads:restore"
# cached config, routes, events and views: faster requests (env vars are real on Render, so env() still works)
su -s /bin/sh www-data -c "php artisan optimize"

# Scheduler: an outside cron hitting /cron/{CRON_TOKEN} every minute runs it and keeps the free instance awake.
# schedule:work is the fallback while the instance is up; jobs are onOneServer, so both firing at once runs each job once.
su -s /bin/sh www-data -c "php artisan schedule:work" &

exec apache2-foreground
