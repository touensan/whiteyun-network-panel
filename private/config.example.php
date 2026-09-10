<?php
declare(strict_types=1);

if (!defined('NET_PANEL_INTERNAL')) {
    http_response_code(404);
    exit;
}

// Copy to config.php, then replace the placeholders. Never commit config.php.
return [
    // Compatible aggregate QQ login service; this is not a direct QQ OAuth SDK.
    'api_base' => 'https://your-login-provider.example.com',
    'appid' => 'YOUR_APPLICATION_ID',
    // Required even without QQ login: used to hash device/user identifiers.
    // Without a provider, generate once: php -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'
    // Do not rotate on a populated installation without an identity migration.
    'appkey' => 'REPLACE_WITH_YOUR_PERSISTENT_RANDOM_SECRET_OR_PROVIDER_APPKEY',
    'callback' => 'https://your-domain.example.com/auth.php',
    'database' => __DIR__ . '/ranking.sqlite',

    // Optional administration backend. Create an empty database and a dedicated
    // local MySQL user with privileges limited to that database before use.
    'admin_mysql' => [
        'dsn' => 'mysql:host=127.0.0.1;port=3306;dbname=network_panel_admin;charset=utf8mb4',
        'username' => 'network_panel_admin',
        'password' => 'REPLACE_WITH_YOUR_MYSQL_PASSWORD',
    ],
];
