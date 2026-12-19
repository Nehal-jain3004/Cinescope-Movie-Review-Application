FROM php:8.2-apache

RUN docker-php-ext-install pdo_mysql \
 && a2enmod rewrite headers

# Let .htaccess files work (they protect includes/, database/ and cache/)
RUN printf '<Directory /var/www/html>\n    AllowOverride All\n    Require all granted\n</Directory>\n' \
    > /etc/apache2/conf-available/cinescope.conf \
 && a2enconf cinescope

COPY . /var/www/html/
RUN mkdir -p /var/www/html/cache \
 && chown -R www-data:www-data /var/www/html/cache

# Render sets $PORT (default 10000); make Apache listen on it
CMD ["/bin/sh", "-c", "PORT=${PORT:-10000}; sed -i \"s/Listen 80/Listen ${PORT}/\" /etc/apache2/ports.conf; sed -i \"s/:80>/:${PORT}>/\" /etc/apache2/sites-available/000-default.conf; echo \"ServerName localhost\" > /etc/apache2/conf-available/servername.conf; a2enconf servername >/dev/null; exec apache2-foreground"]
