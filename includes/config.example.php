<?php
// Copy this file to includes/config.php and fill in your values.
// config.php is git-ignored and blocked from the web by includes/.htaccess.
return [
    'DB_HOST' => 'localhost',
    'DB_PORT' => 3306,
    'DB_NAME' => 'cinescope',
    'DB_USER' => 'root',          // XAMPP default; use your host's DB user in production
    'DB_PASS' => '',

    // TMDB v3 API key OR the v4 "API Read Access Token"
    'TMDB_API_KEY' => '',

    // The account that registers/logs in with this email becomes an admin
    'ADMIN_EMAIL' => 'you@example.com',

    // Set to false in production so errors are logged, never shown
    'DEBUG' => false,
];
