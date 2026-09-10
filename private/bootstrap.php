<?php
declare(strict_types=1);

if (!defined('NET_PANEL_INTERNAL')) {
    http_response_code(404);
    exit;
}

function net_panel_config(): array
{
    static $config;
    if (!is_array($config)) {
        $config = require __DIR__ . DIRECTORY_SEPARATOR . 'config.php';
        if (defined('NET_PANEL_TEST_DATABASE')) {
            $config['database'] = NET_PANEL_TEST_DATABASE;
        }
    }
    return $config;
}

function net_panel_json(int $status, array $payload)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, private');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function net_panel_session_name(): string
{
    return 'NETPANELSESSID';
}

function net_panel_start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_secure', '1');
    session_name(net_panel_session_name());
    if (PHP_VERSION_ID >= 70300) {
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'domain' => '',
            'secure' => true,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    } else {
        session_set_cookie_params(0, '/; SameSite=Lax', '', true, true);
    }
    session_start();
}

function net_panel_csrf_token(): string
{
    net_panel_start_session();
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    }
    return $_SESSION['csrf_token'];
}

function net_panel_clean_text($value, int $maximum = 80): string
{
    $text = trim(strip_tags((string)$value));
    if ($text === '' || !mb_check_encoding($text, 'UTF-8')) {
        return '';
    }
    $text = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $text);
    $text = preg_replace('/\s+/u', ' ', (string)$text);
    return mb_substr(trim((string)$text), 0, $maximum, 'UTF-8');
}

function net_panel_safe_avatar($value): string
{
    $url = trim((string)$value);
    if ($url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
        return '';
    }
    $parts = parse_url($url);
    $scheme = strtolower((string)($parts['scheme'] ?? ''));
    $host = strtolower((string)($parts['host'] ?? ''));
    if ($scheme !== 'https' || !preg_match('/(^|\.)(qlogo\.cn|qpic\.cn)$/', $host)) {
        return '';
    }
    return $url;
}

function net_panel_mask_name(string $name): string
{
    $name = net_panel_clean_text($name, 32);
    if ($name === '') {
        return 'QQ用户';
    }
    $length = mb_strlen($name, 'UTF-8');
    if ($length === 1) {
        return $name . '*';
    }
    if ($length === 2) {
        return mb_substr($name, 0, 1, 'UTF-8') . '*';
    }
    return mb_substr($name, 0, 1, 'UTF-8')
        . str_repeat('*', min(4, $length - 2))
        . mb_substr($name, -1, 1, 'UTF-8');
}

function net_panel_ensure_table_columns(PDO $database, string $table, array $columns): void
{
    if (!preg_match('/^[a-z_]+$/', $table)) {
        throw new InvalidArgumentException('Invalid table name');
    }
    $existing = [];
    foreach ($database->query('PRAGMA table_info(' . $table . ')')->fetchAll() as $column) {
        $existing[(string)$column['name']] = true;
    }
    foreach ($columns as $name => $definition) {
        if (isset($existing[$name])) {
            continue;
        }
        $database->exec('ALTER TABLE ' . $table . ' ADD COLUMN ' . $name . ' ' . $definition);
    }
}

function net_panel_db(): PDO
{
    static $database;
    if ($database instanceof PDO) {
        return $database;
    }
    $config = net_panel_config();
    $database = new PDO('sqlite:' . $config['database']);
    $database->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $database->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $database->exec('PRAGMA foreign_keys = ON');
    $database->exec('PRAGMA busy_timeout = 5000');
    $database->exec('PRAGMA journal_mode = WAL');
    $database->exec(
        'CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            provider TEXT NOT NULL,
            social_key TEXT NOT NULL,
            nickname TEXT NOT NULL,
            avatar_url TEXT NOT NULL DEFAULT \'\',
            gender TEXT NOT NULL DEFAULT \'\',
            provider_location TEXT NOT NULL DEFAULT \'\',
            rank_enabled INTEGER NOT NULL DEFAULT 1,
            created_at INTEGER NOT NULL,
            last_login_at INTEGER NOT NULL,
            UNIQUE(provider, social_key)
        )'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS usage_devices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            client_id_hash TEXT NOT NULL,
            total_bytes REAL NOT NULL DEFAULT 0,
            online_seconds REAL NOT NULL DEFAULT 0,
            average_mbps REAL NOT NULL DEFAULT 0,
            bandwidth_mbps REAL NOT NULL DEFAULT 0,
            operator TEXT NOT NULL DEFAULT \'\',
            location TEXT NOT NULL DEFAULT \'\',
            last_seen INTEGER NOT NULL,
            UNIQUE(user_id, client_id_hash),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )'
    );
    net_panel_ensure_table_columns($database, 'usage_devices', [
        'node_id' => 'TEXT NOT NULL DEFAULT \'\'',
        'threads' => 'INTEGER NOT NULL DEFAULT 0',
        'speed_limit_mbps' => 'REAL NOT NULL DEFAULT 0',
    ]);
    $database->exec(
        'CREATE TABLE IF NOT EXISTS usage_hourly (
            user_id INTEGER NOT NULL,
            bucket_start INTEGER NOT NULL,
            bytes_delta REAL NOT NULL DEFAULT 0,
            online_seconds_delta REAL NOT NULL DEFAULT 0,
            speed_weight REAL NOT NULL DEFAULT 0,
            speed_seconds REAL NOT NULL DEFAULT 0,
            updated_at INTEGER NOT NULL,
            PRIMARY KEY(user_id, bucket_start),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS node_usage_hourly (
            bucket_start INTEGER NOT NULL,
            node_id TEXT NOT NULL,
            region_bucket TEXT NOT NULL,
            operator_bucket TEXT NOT NULL,
            bytes_delta REAL NOT NULL DEFAULT 0,
            online_seconds_delta REAL NOT NULL DEFAULT 0,
            speed_weight REAL NOT NULL DEFAULT 0,
            speed_seconds REAL NOT NULL DEFAULT 0,
            failure_count INTEGER NOT NULL DEFAULT 0,
            updated_at INTEGER NOT NULL,
            PRIMARY KEY(bucket_start, node_id, region_bucket, operator_bucket)
        )'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS internal_secrets (
            name TEXT PRIMARY KEY,
            secret_hex TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS qr_login_tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            public_hash TEXT NOT NULL UNIQUE,
            claim_hash TEXT NOT NULL,
            creator_binding_hash TEXT NOT NULL,
            mobile_binding_hash TEXT NOT NULL DEFAULT \'\',
            provider_state_hash TEXT UNIQUE,
            confirm_hash TEXT UNIQUE,
            display_code TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN (
                \'issued\', \'opened\', \'authorizing\', \'exchanging\',
                \'awaiting_confirm\', \'authorized\', \'claimed\',
                \'cancelled\', \'expired\', \'failed\'
            )),
            user_id INTEGER,
            version INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL,
            expires_at INTEGER NOT NULL,
            opened_at INTEGER,
            auth_started_at INTEGER,
            callback_at INTEGER,
            confirmed_at INTEGER,
            claimed_at INTEGER,
            updated_at INTEGER NOT NULL,
            failure_code TEXT NOT NULL DEFAULT \'\',
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
        )'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS auth_remember_tokens (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            created_at INTEGER NOT NULL,
            last_used_at INTEGER NOT NULL,
            expires_at INTEGER NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )'
    );
    $database->exec('CREATE INDEX IF NOT EXISTS idx_usage_hourly_bucket ON usage_hourly(bucket_start)');
    $database->exec('CREATE INDEX IF NOT EXISTS idx_usage_devices_seen ON usage_devices(user_id, last_seen)');
    $database->exec('CREATE INDEX IF NOT EXISTS idx_node_usage_hourly_node ON node_usage_hourly(node_id, bucket_start)');
    $database->exec('CREATE INDEX IF NOT EXISTS idx_node_usage_hourly_region ON node_usage_hourly(region_bucket, bucket_start)');
    $database->exec('CREATE INDEX IF NOT EXISTS idx_qr_ticket_expiry ON qr_login_tickets(status, expires_at)');
    $database->exec('CREATE INDEX IF NOT EXISTS idx_qr_ticket_creator ON qr_login_tickets(creator_binding_hash, created_at)');
    $database->exec('CREATE INDEX IF NOT EXISTS idx_auth_remember_user ON auth_remember_tokens(user_id, expires_at)');
    $database->exec('CREATE INDEX IF NOT EXISTS idx_auth_remember_expiry ON auth_remember_tokens(expires_at)');
    return $database;
}

function net_panel_security_key(): string
{
    static $key;
    if (is_string($key) && strlen($key) === 32) {
        return $key;
    }
    $database = net_panel_db();
    $select = $database->prepare('SELECT secret_hex FROM internal_secrets WHERE name = :name LIMIT 1');
    $select->execute([':name' => 'qr_login_hmac_v1']);
    $secretHex = (string)($select->fetchColumn() ?: '');
    if (!preg_match('/^[a-f0-9]{64}$/', $secretHex)) {
        $secretHex = bin2hex(random_bytes(32));
        $insert = $database->prepare(
            'INSERT OR IGNORE INTO internal_secrets (name, secret_hex, created_at) VALUES (:name, :secret, :created_at)'
        );
        $insert->execute([':name' => 'qr_login_hmac_v1', ':secret' => $secretHex, ':created_at' => time()]);
        $select->execute([':name' => 'qr_login_hmac_v1']);
        $secretHex = (string)($select->fetchColumn() ?: '');
    }
    $decoded = preg_match('/^[a-f0-9]{64}$/', $secretHex) ? hex2bin($secretHex) : false;
    if (!is_string($decoded) || strlen($decoded) !== 32) {
        throw new RuntimeException('Unable to initialize QR login security key');
    }
    $key = $decoded;
    return $key;
}

function net_panel_token_hash(string $token): string
{
    return hash_hmac('sha256', $token, net_panel_security_key());
}

function net_panel_remember_cookie_name(): string
{
    return 'NETPANELREMEMBER';
}

function net_panel_remember_lifetime(): int
{
    return 30 * 86400;
}

function net_panel_set_remember_cookie(string $token, int $expiresAt): void
{
    if (PHP_VERSION_ID >= 70300) {
        setcookie(net_panel_remember_cookie_name(), $token, [
            'expires' => $expiresAt,
            'path' => '/',
            'domain' => '',
            'secure' => true,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    } else {
        setcookie(net_panel_remember_cookie_name(), $token, $expiresAt, '/; SameSite=Lax', '', true, true);
    }
    $_COOKIE[net_panel_remember_cookie_name()] = $token;
}

function net_panel_clear_remember_cookie(): void
{
    net_panel_set_remember_cookie('', time() - 42000);
    unset($_COOKIE[net_panel_remember_cookie_name()]);
}

function net_panel_remember_cookie_token(): string
{
    $token = (string)($_COOKIE[net_panel_remember_cookie_name()] ?? '');
    return preg_match('/^[a-f0-9]{64}$/', $token) ? $token : '';
}

function net_panel_issue_remember_login(int $userId): void
{
    if ($userId <= 0) {
        return;
    }
    $database = net_panel_db();
    $now = time();
    $oldToken = net_panel_remember_cookie_token();
    if ($oldToken !== '') {
        $database->prepare('DELETE FROM auth_remember_tokens WHERE token_hash = :token_hash')
            ->execute([':token_hash' => net_panel_token_hash($oldToken)]);
    }
    $database->prepare('DELETE FROM auth_remember_tokens WHERE expires_at <= :now')
        ->execute([':now' => $now]);
    $token = bin2hex(random_bytes(32));
    $expiresAt = $now + net_panel_remember_lifetime();
    $database->prepare(
        'INSERT INTO auth_remember_tokens (token_hash, user_id, created_at, last_used_at, expires_at)
         VALUES (:token_hash, :user_id, :created_at, :last_used_at, :expires_at)'
    )->execute([
        ':token_hash' => net_panel_token_hash($token),
        ':user_id' => $userId,
        ':created_at' => $now,
        ':last_used_at' => $now,
        ':expires_at' => $expiresAt,
    ]);
    net_panel_set_remember_cookie($token, $expiresAt);
}

function net_panel_ensure_remember_login(int $userId): void
{
    if ($userId <= 0) {
        return;
    }
    $token = net_panel_remember_cookie_token();
    if ($token === '') {
        net_panel_issue_remember_login($userId);
        return;
    }
    $database = net_panel_db();
    $tokenHash = net_panel_token_hash($token);
    $statement = $database->prepare(
        'SELECT user_id, expires_at FROM auth_remember_tokens WHERE token_hash = :token_hash LIMIT 1'
    );
    $statement->execute([':token_hash' => $tokenHash]);
    $record = $statement->fetch();
    $now = time();
    if (!is_array($record) || (int)$record['user_id'] !== $userId || (int)$record['expires_at'] <= $now) {
        $database->prepare('DELETE FROM auth_remember_tokens WHERE token_hash = :token_hash')
            ->execute([':token_hash' => $tokenHash]);
        net_panel_issue_remember_login($userId);
        return;
    }
    $expiresAt = $now + net_panel_remember_lifetime();
    $database->prepare(
        'UPDATE auth_remember_tokens SET last_used_at = :last_used_at, expires_at = :expires_at
         WHERE token_hash = :token_hash'
    )->execute([':last_used_at' => $now, ':expires_at' => $expiresAt, ':token_hash' => $tokenHash]);
    net_panel_set_remember_cookie($token, $expiresAt);
}

function net_panel_restore_remembered_user(): int
{
    $token = net_panel_remember_cookie_token();
    if ($token === '') {
        return 0;
    }
    $database = net_panel_db();
    $tokenHash = net_panel_token_hash($token);
    $statement = $database->prepare(
        'SELECT t.user_id, t.expires_at FROM auth_remember_tokens t
         INNER JOIN users u ON u.id = t.user_id AND u.provider = :provider
         WHERE t.token_hash = :token_hash LIMIT 1'
    );
    $statement->execute([':provider' => 'qq', ':token_hash' => $tokenHash]);
    $record = $statement->fetch();
    $now = time();
    if (!is_array($record) || (int)$record['expires_at'] <= $now) {
        $database->prepare('DELETE FROM auth_remember_tokens WHERE token_hash = :token_hash')
            ->execute([':token_hash' => $tokenHash]);
        net_panel_clear_remember_cookie();
        return 0;
    }
    $userId = (int)$record['user_id'];
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    $expiresAt = $now + net_panel_remember_lifetime();
    $database->prepare(
        'UPDATE auth_remember_tokens SET last_used_at = :last_used_at, expires_at = :expires_at
         WHERE token_hash = :token_hash'
    )->execute([':last_used_at' => $now, ':expires_at' => $expiresAt, ':token_hash' => $tokenHash]);
    net_panel_set_remember_cookie($token, $expiresAt);
    return $userId;
}

function net_panel_session_binding(string $name): string
{
    net_panel_start_session();
    if (empty($_SESSION[$name]) || !is_string($_SESSION[$name]) || strlen($_SESSION[$name]) !== 64) {
        $_SESSION[$name] = bin2hex(random_bytes(32));
    }
    return $_SESSION[$name];
}

function net_panel_provider_request(array $parameters): array
{
    $config = net_panel_config();
    $url = rtrim((string)$config['api_base'], '/') . '/connect.php?' . http_build_query($parameters, '', '&', PHP_QUERY_RFC3986);
    $body = false;
    $status = 0;
    $transportError = false;
    $retryableStatuses = [500, 502, 503, 504, 525];
    for ($attempt = 0; $attempt < 2; $attempt++) {
        $curl = curl_init($url);
        if ($curl === false) {
            throw new RuntimeException('Unable to initialize login provider request');
        }
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 12,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_USERAGENT => 'NetworkPanel OAuth/1.0',
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
        ]);
        if (defined('CURLOPT_PROTOCOLS') && defined('CURLPROTO_HTTPS')) {
            curl_setopt($curl, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS);
        }
        $body = curl_exec($curl);
        $status = (int)curl_getinfo($curl, CURLINFO_HTTP_CODE);
        $transportError = curl_errno($curl) !== 0;
        curl_close($curl);
        if (is_string($body) && $body !== '' && $status >= 200 && $status < 300) {
            break;
        }
        if ($attempt === 0 && ($transportError || in_array($status, $retryableStatuses, true))) {
            usleep(250000);
            continue;
        }
        break;
    }
    if (!is_string($body) || $body === '' || $status < 200 || $status >= 300) {
        throw new RuntimeException('Login provider request failed' . ($transportError ? ': transport error' : ''));
    }
    $data = json_decode($body, true);
    if (!is_array($data) || !array_key_exists('code', $data)) {
        throw new RuntimeException('Login provider returned an invalid response');
    }
    return $data;
}

function net_panel_valid_login_url($value): string
{
    $url = trim((string)$value);
    if ($url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
        throw new RuntimeException('Login provider did not return an authorization URL');
    }
    $parts = parse_url($url);
    $scheme = strtolower((string)($parts['scheme'] ?? ''));
    $host = strtolower((string)($parts['host'] ?? ''));
    if ($scheme !== 'https' || !preg_match('/(^|\.)qq\.com$/', $host)) {
        throw new RuntimeException('Login provider returned an unexpected authorization host');
    }
    return $url;
}

function net_panel_upsert_user(array $providerUser): int
{
    $socialUid = net_panel_clean_text($providerUser['social_uid'] ?? '', 128);
    if ($socialUid === '') {
        throw new RuntimeException('Login provider did not return a user identifier');
    }
    $config = net_panel_config();
    $socialKey = hash_hmac('sha256', $socialUid, (string)$config['appkey']);
    $nickname = net_panel_clean_text($providerUser['nickname'] ?? '', 64);
    if ($nickname === '') {
        $nickname = 'QQ用户';
    }
    $avatar = net_panel_safe_avatar($providerUser['faceimg'] ?? '');
    $gender = net_panel_clean_text($providerUser['gender'] ?? '', 12);
    $location = net_panel_clean_text($providerUser['location'] ?? '', 80);
    $now = time();
    $database = net_panel_db();
    $database->beginTransaction();
    try {
        $select = $database->prepare('SELECT id FROM users WHERE provider = :provider AND social_key = :social_key LIMIT 1');
        $select->execute([':provider' => 'qq', ':social_key' => $socialKey]);
        $existing = $select->fetch();
        if (is_array($existing)) {
            $userId = (int)$existing['id'];
            $update = $database->prepare(
                'UPDATE users SET nickname = :nickname, avatar_url = :avatar, gender = :gender,
                    provider_location = :location, last_login_at = :last_login_at WHERE id = :id'
            );
            $update->execute([
                ':nickname' => $nickname,
                ':avatar' => $avatar,
                ':gender' => $gender,
                ':location' => $location,
                ':last_login_at' => $now,
                ':id' => $userId,
            ]);
        } else {
            $insert = $database->prepare(
                'INSERT INTO users (provider, social_key, nickname, avatar_url, gender, provider_location, created_at, last_login_at)
                 VALUES (:provider, :social_key, :nickname, :avatar, :gender, :location, :created_at, :last_login_at)'
            );
            $insert->execute([
                ':provider' => 'qq',
                ':social_key' => $socialKey,
                ':nickname' => $nickname,
                ':avatar' => $avatar,
                ':gender' => $gender,
                ':location' => $location,
                ':created_at' => $now,
                ':last_login_at' => $now,
            ]);
            $userId = (int)$database->lastInsertId();
        }
        $database->commit();
        return $userId;
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->rollBack();
        }
        throw $error;
    }
}

function net_panel_current_user_id(bool $startWhenMissing = false): int
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        if (!$startWhenMissing
            && empty($_COOKIE[net_panel_session_name()])
            && empty($_COOKIE[net_panel_remember_cookie_name()])) {
            return 0;
        }
        net_panel_start_session();
    }
    $userId = max(0, (int)($_SESSION['user_id'] ?? 0));
    return $userId > 0 ? $userId : net_panel_restore_remembered_user();
}

function net_panel_user(int $userId): ?array
{
    if ($userId <= 0) {
        return null;
    }
    $statement = net_panel_db()->prepare(
        'SELECT id, nickname, avatar_url, gender, provider_location, rank_enabled, created_at, last_login_at
         FROM users WHERE id = :id LIMIT 1'
    );
    $statement->execute([':id' => $userId]);
    $user = $statement->fetch();
    return is_array($user) ? $user : null;
}

function net_panel_hour_start(int $timestamp): int
{
    $date = (new DateTimeImmutable('@' . $timestamp))->setTimezone(new DateTimeZone('Asia/Shanghai'));
    return $date->setTime((int)$date->format('H'), 0, 0)->getTimestamp();
}

function net_panel_guest_social_key(string $clientId): string
{
    return net_panel_token_hash('guest-client:' . $clientId);
}

function net_panel_usage_owner_id(int $userId, string $clientId): int
{
    if (!preg_match('/^[a-zA-Z0-9-]{8,80}$/', $clientId)) {
        return 0;
    }
    $database = net_panel_db();
    $guestKey = net_panel_guest_social_key($clientId);
    $now = time();
    if ($userId <= 0) {
        $database->exec('BEGIN IMMEDIATE');
        try {
            $insert = $database->prepare(
                'INSERT OR IGNORE INTO users
                    (provider, social_key, nickname, avatar_url, gender, provider_location,
                     rank_enabled, created_at, last_login_at)
                 VALUES (:provider, :social_key, :nickname, \'\', \'\', \'\', 1, :created_at, :last_seen)'
            );
            $insert->execute([
                ':provider' => 'guest',
                ':social_key' => $guestKey,
                ':nickname' => '游客·' . strtoupper(substr($guestKey, 0, 4)),
                ':created_at' => $now,
                ':last_seen' => $now,
            ]);
            $select = $database->prepare(
                'SELECT id FROM users WHERE provider = :provider AND social_key = :social_key LIMIT 1'
            );
            $select->execute([':provider' => 'guest', ':social_key' => $guestKey]);
            $guestId = (int)$select->fetchColumn();
            $database->exec('COMMIT');
            return $guestId;
        } catch (Throwable $error) {
            if ($database->inTransaction()) {
                $database->exec('ROLLBACK');
            }
            throw $error;
        }
    }

    $database->exec('BEGIN IMMEDIATE');
    try {
        $select = $database->prepare(
            'SELECT id FROM users WHERE provider = :provider AND social_key = :social_key LIMIT 1'
        );
        $select->execute([':provider' => 'guest', ':social_key' => $guestKey]);
        $guestId = (int)$select->fetchColumn();
        if ($guestId > 0 && $guestId !== $userId) {
            $hourly = $database->prepare(
                'SELECT bucket_start, bytes_delta, online_seconds_delta, speed_weight, speed_seconds, updated_at
                 FROM usage_hourly WHERE user_id = :guest_id'
            );
            $hourly->execute([':guest_id' => $guestId]);
            $guestBuckets = $hourly->fetchAll();
            foreach ($guestBuckets as $bucket) {
                $database->prepare(
                    'INSERT OR IGNORE INTO usage_hourly
                        (user_id, bucket_start, bytes_delta, online_seconds_delta, speed_weight, speed_seconds, updated_at)
                     VALUES (:user_id, :bucket_start, 0, 0, 0, 0, :updated_at)'
                )->execute([
                    ':user_id' => $userId,
                    ':bucket_start' => (int)$bucket['bucket_start'],
                    ':updated_at' => (int)$bucket['updated_at'],
                ]);
                $database->prepare(
                    'UPDATE usage_hourly SET bytes_delta = bytes_delta + :bytes_delta,
                        online_seconds_delta = online_seconds_delta + :online_seconds_delta,
                        speed_weight = speed_weight + :speed_weight,
                        speed_seconds = speed_seconds + :speed_seconds,
                        updated_at = MAX(updated_at, :updated_at)
                     WHERE user_id = :user_id AND bucket_start = :bucket_start'
                )->execute([
                    ':bytes_delta' => max(0.0, (float)$bucket['bytes_delta']),
                    ':online_seconds_delta' => max(0.0, (float)$bucket['online_seconds_delta']),
                    ':speed_weight' => max(0.0, (float)$bucket['speed_weight']),
                    ':speed_seconds' => max(0.0, (float)$bucket['speed_seconds']),
                    ':updated_at' => (int)$bucket['updated_at'],
                    ':user_id' => $userId,
                    ':bucket_start' => (int)$bucket['bucket_start'],
                ]);
            }

            $config = net_panel_config();
            $clientIdHash = hash_hmac('sha256', $clientId, (string)$config['appkey']);
            $guestDevice = $database->prepare(
                'SELECT * FROM usage_devices
                 WHERE user_id = :guest_id AND client_id_hash = :client_id_hash LIMIT 1'
            );
            $guestDevice->execute([':guest_id' => $guestId, ':client_id_hash' => $clientIdHash]);
            $sourceDevice = $guestDevice->fetch();
            if (is_array($sourceDevice)) {
                $accountDevice = $database->prepare(
                    'SELECT id FROM usage_devices
                     WHERE user_id = :user_id AND client_id_hash = :client_id_hash LIMIT 1'
                );
                $accountDevice->execute([':user_id' => $userId, ':client_id_hash' => $clientIdHash]);
                $accountDeviceId = (int)$accountDevice->fetchColumn();
                if ($accountDeviceId > 0) {
                    $database->prepare(
                        'UPDATE usage_devices SET
                            total_bytes = MAX(total_bytes, :total_bytes),
                            online_seconds = MAX(online_seconds, :online_seconds),
                            average_mbps = :average_mbps, bandwidth_mbps = :bandwidth_mbps,
                            operator = CASE WHEN :operator <> \'\' THEN :operator ELSE operator END,
                            location = CASE WHEN :location <> \'\' THEN :location ELSE location END,
                            node_id = CASE WHEN :node_id <> \'\' THEN :node_id ELSE node_id END,
                            threads = CASE WHEN :threads > 0 THEN :threads ELSE threads END,
                            speed_limit_mbps = :speed_limit_mbps,
                            last_seen = MAX(last_seen, :last_seen)
                         WHERE id = :id'
                    )->execute([
                        ':total_bytes' => (float)$sourceDevice['total_bytes'],
                        ':online_seconds' => (float)$sourceDevice['online_seconds'],
                        ':average_mbps' => (float)$sourceDevice['average_mbps'],
                        ':bandwidth_mbps' => (float)$sourceDevice['bandwidth_mbps'],
                        ':operator' => (string)$sourceDevice['operator'],
                        ':location' => (string)$sourceDevice['location'],
                        ':node_id' => (string)$sourceDevice['node_id'],
                        ':threads' => (int)$sourceDevice['threads'],
                        ':speed_limit_mbps' => (float)$sourceDevice['speed_limit_mbps'],
                        ':last_seen' => (int)$sourceDevice['last_seen'],
                        ':id' => $accountDeviceId,
                    ]);
                } else {
                    $database->prepare(
                        'UPDATE usage_devices SET user_id = :user_id WHERE id = :id'
                    )->execute([':user_id' => $userId, ':id' => (int)$sourceDevice['id']]);
                }
            }
            $database->prepare('DELETE FROM users WHERE id = :guest_id AND provider = :provider')
                ->execute([':guest_id' => $guestId, ':provider' => 'guest']);
        }
        $database->exec('COMMIT');
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->exec('ROLLBACK');
        }
        throw $error;
    }
    return $userId;
}

function net_panel_node_id($value): string
{
    $nodeId = strtolower(trim((string)$value));
    return preg_match('/^[a-z0-9-]{1,64}$/', $nodeId) ? $nodeId : '';
}

function net_panel_region_bucket($countryCode): string
{
    $code = strtoupper(trim((string)$countryCode));
    if ($code === 'CN') {
        return 'China mainland';
    }
    if (in_array($code, ['AU', 'NZ', 'FJ', 'PG'], true)) {
        return 'Oceania';
    }
    if (in_array($code, ['US', 'CA', 'MX'], true)) {
        return 'North America';
    }
    if (in_array($code, ['BR', 'AR', 'CL', 'CO', 'PE', 'EC', 'UY', 'PY', 'BO', 'VE', 'GY', 'SR', 'GF'], true)) {
        return 'Latin America';
    }
    if (in_array($code, ['TR', 'IL', 'AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'JO', 'LB', 'IQ', 'IR', 'YE', 'EG', 'ZA', 'NG', 'KE', 'MA', 'DZ', 'TN', 'GH', 'ET', 'TZ', 'UG'], true)) {
        return 'Middle East/Africa';
    }
    if (in_array($code, ['AT', 'BE', 'BG', 'CH', 'CZ', 'DE', 'DK', 'ES', 'EE', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LT', 'LU', 'LV', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'UA'], true)) {
        return 'Europe';
    }
    if (in_array($code, ['HK', 'MO', 'TW', 'JP', 'KR', 'KP', 'SG', 'MY', 'TH', 'VN', 'PH', 'ID', 'IN', 'PK', 'BD', 'LK', 'NP', 'MN', 'KH', 'LA', 'MM', 'BN'], true)) {
        return 'Asia-Pacific';
    }
    return 'Unknown';
}

function net_panel_operator_bucket($value): string
{
    $operator = strtolower(net_panel_clean_text($value, 80));
    if (preg_match('/\x{79fb}\x{52a8}|china mobile|\bcmi\b/u', $operator)) {
        return 'Mobile';
    }
    if (preg_match('/\x{8054}\x{901a}|unicom/u', $operator)) {
        return 'Unicom';
    }
    if (preg_match('/\x{7535}\x{4fe1}|telecom|chinanet/u', $operator)) {
        return 'Telecom';
    }
    return $operator === '' ? 'Unknown' : 'Other';
}

function net_panel_record_usage(int $userId, string $clientId, array $payload): void
{
    if ($userId <= 0 || !preg_match('/^[a-zA-Z0-9-]{8,80}$/', $clientId)) {
        return;
    }
    $config = net_panel_config();
    $clientIdHash = hash_hmac('sha256', $clientId, (string)$config['appkey']);
    $totalBytes = max(0.0, min(1.0e18, (float)($payload['totalBytes'] ?? 0)));
    $onlineSeconds = max(0.0, min(315360000.0, (float)($payload['onlineSeconds'] ?? 0)));
    $averageMbps = max(0.0, min(1000000.0, (float)($payload['avgSpeedMbps'] ?? 0)));
    $bandwidthMbps = max(0.0, min(1000000.0, (float)($payload['bandwidth'] ?? 0)));
    $operator = net_panel_clean_text($payload['operator'] ?? '', 80);
    $location = net_panel_clean_text($payload['location'] ?? '', 80);
    $nodeId = net_panel_node_id($payload['nodeId'] ?? '');
    $threads = max(0, min(64, (int)($payload['threads'] ?? 0)));
    $speedLimitMbps = max(0.0, min(1000000.0, (float)($payload['speedLimit'] ?? 0)));
    $downloadFailures = max(0, min(1000000, (int)($payload['downloadFailures'] ?? 0)));
    $regionBucket = net_panel_region_bucket($payload['countryCode'] ?? '');
    $operatorBucket = net_panel_operator_bucket($operator);
    $now = time();
    $database = net_panel_db();
    $database->exec('BEGIN IMMEDIATE');
    try {
        $select = $database->prepare(
            'SELECT id, total_bytes, online_seconds FROM usage_devices
             WHERE user_id = :user_id AND client_id_hash = :client_id_hash LIMIT 1'
        );
        $select->execute([':user_id' => $userId, ':client_id_hash' => $clientIdHash]);
        $device = $select->fetch();
        if (is_array($device)) {
            $previousBytes = max(0.0, (float)$device['total_bytes']);
            $previousSeconds = max(0.0, (float)$device['online_seconds']);
            $deltaBytes = $totalBytes >= $previousBytes ? $totalBytes - $previousBytes : 0.0;
            $deltaSeconds = $onlineSeconds >= $previousSeconds ? $onlineSeconds - $previousSeconds : 0.0;
            $update = $database->prepare(
                'UPDATE usage_devices SET total_bytes = MAX(total_bytes, :total_bytes),
                    online_seconds = MAX(online_seconds, :online_seconds),
                    average_mbps = :average_mbps, bandwidth_mbps = :bandwidth_mbps,
                    operator = :operator, location = :location,
                    node_id = CASE WHEN :node_id <> \'\' THEN :node_id ELSE node_id END,
                    threads = CASE WHEN :threads > 0 THEN :threads ELSE threads END,
                    speed_limit_mbps = :speed_limit_mbps,
                    last_seen = :last_seen WHERE id = :id'
            );
            $update->execute([
                ':total_bytes' => $totalBytes,
                ':online_seconds' => $onlineSeconds,
                ':average_mbps' => $averageMbps,
                ':bandwidth_mbps' => $bandwidthMbps,
                ':operator' => $operator,
                ':location' => $location,
                ':node_id' => $nodeId,
                ':threads' => $threads,
                ':speed_limit_mbps' => $speedLimitMbps,
                ':last_seen' => $now,
                ':id' => (int)$device['id'],
            ]);
        } else {
            $deltaBytes = 0.0;
            $deltaSeconds = 0.0;
            $insert = $database->prepare(
                'INSERT INTO usage_devices (user_id, client_id_hash, total_bytes, online_seconds, average_mbps,
                    bandwidth_mbps, operator, location, node_id, threads, speed_limit_mbps, last_seen)
                 VALUES (:user_id, :client_id_hash, :total_bytes, :online_seconds, :average_mbps,
                    :bandwidth_mbps, :operator, :location, :node_id, :threads, :speed_limit_mbps, :last_seen)'
            );
            $insert->execute([
                ':user_id' => $userId,
                ':client_id_hash' => $clientIdHash,
                ':total_bytes' => $totalBytes,
                ':online_seconds' => $onlineSeconds,
                ':average_mbps' => $averageMbps,
                ':bandwidth_mbps' => $bandwidthMbps,
                ':operator' => $operator,
                ':location' => $location,
                ':node_id' => $nodeId,
                ':threads' => $threads,
                ':speed_limit_mbps' => $speedLimitMbps,
                ':last_seen' => $now,
            ]);
        }

        if ($deltaBytes > 0 || $deltaSeconds > 0) {
            $bucketStart = net_panel_hour_start($now);
            $speedSeconds = max(1.0, $deltaSeconds);
            $database->prepare(
                'INSERT OR IGNORE INTO usage_hourly
                    (user_id, bucket_start, bytes_delta, online_seconds_delta, speed_weight, speed_seconds, updated_at)
                 VALUES (:user_id, :bucket_start, 0, 0, 0, 0, :updated_at)'
            )->execute([':user_id' => $userId, ':bucket_start' => $bucketStart, ':updated_at' => $now]);
            $bucket = $database->prepare(
                'UPDATE usage_hourly SET bytes_delta = bytes_delta + :bytes_delta,
                    online_seconds_delta = online_seconds_delta + :seconds_delta,
                    speed_weight = speed_weight + :speed_weight,
                    speed_seconds = speed_seconds + :speed_seconds,
                    updated_at = :updated_at
                 WHERE user_id = :user_id AND bucket_start = :bucket_start'
            );
            $bucket->execute([
                ':bytes_delta' => $deltaBytes,
                ':seconds_delta' => $deltaSeconds,
                ':speed_weight' => $averageMbps * $speedSeconds,
                ':speed_seconds' => $speedSeconds,
                ':updated_at' => $now,
                ':user_id' => $userId,
                ':bucket_start' => $bucketStart,
            ]);
        }
        if ($nodeId !== '' && ($deltaBytes > 0 || $deltaSeconds > 0 || $downloadFailures > 0)) {
            $bucketStart = net_panel_hour_start($now);
            $speedSeconds = $deltaBytes > 0 || $deltaSeconds > 0 ? max(1.0, $deltaSeconds) : 0.0;
            $database->prepare(
                'INSERT OR IGNORE INTO node_usage_hourly
                    (bucket_start, node_id, region_bucket, operator_bucket, bytes_delta,
                     online_seconds_delta, speed_weight, speed_seconds, failure_count, updated_at)
                 VALUES (:bucket_start, :node_id, :region_bucket, :operator_bucket, 0, 0, 0, 0, 0, :updated_at)'
            )->execute([
                ':bucket_start' => $bucketStart,
                ':node_id' => $nodeId,
                ':region_bucket' => $regionBucket,
                ':operator_bucket' => $operatorBucket,
                ':updated_at' => $now,
            ]);
            $nodeBucket = $database->prepare(
                'UPDATE node_usage_hourly SET bytes_delta = bytes_delta + :bytes_delta,
                    online_seconds_delta = online_seconds_delta + :seconds_delta,
                    speed_weight = speed_weight + :speed_weight,
                    speed_seconds = speed_seconds + :speed_seconds,
                    failure_count = failure_count + :failure_count,
                    updated_at = :updated_at
                 WHERE bucket_start = :bucket_start AND node_id = :node_id
                   AND region_bucket = :region_bucket AND operator_bucket = :operator_bucket'
            );
            $nodeBucket->execute([
                ':bytes_delta' => $deltaBytes,
                ':seconds_delta' => $deltaSeconds,
                ':speed_weight' => $averageMbps * $speedSeconds,
                ':speed_seconds' => $speedSeconds,
                ':failure_count' => $downloadFailures,
                ':updated_at' => $now,
                ':bucket_start' => $bucketStart,
                ':node_id' => $nodeId,
                ':region_bucket' => $regionBucket,
                ':operator_bucket' => $operatorBucket,
            ]);
        }
        $database->exec('COMMIT');
    } catch (Throwable $error) {
        try {
            $database->exec('ROLLBACK');
        } catch (Throwable $ignored) {
        }
        throw $error;
    }
}

function net_panel_period_bounds(string $period, bool $previous): array
{
    $timezone = new DateTimeZone('Asia/Shanghai');
    $now = new DateTimeImmutable('now', $timezone);
    if ($period === 'day') {
        $currentStart = $now->setTime(0, 0, 0);
        $previousStart = $currentStart->modify('-1 day');
    } elseif ($period === 'month') {
        $currentStart = $now->modify('first day of this month')->setTime(0, 0, 0);
        $previousStart = $currentStart->modify('-1 month');
    } elseif ($period === 'year') {
        $currentStart = $now->setDate((int)$now->format('Y'), 1, 1)->setTime(0, 0, 0);
        $previousStart = $currentStart->modify('-1 year');
    } else {
        $period = 'hour';
        $currentStart = $now->setTime((int)$now->format('H'), 0, 0);
        $previousStart = $currentStart->modify('-1 hour');
    }
    return $previous
        ? [$previousStart->getTimestamp(), $currentStart->getTimestamp(), $period]
        : [$currentStart->getTimestamp(), $now->getTimestamp() + 1, $period];
}

function net_panel_parse_date_key(string $value, DateTimeZone $timezone): DateTimeImmutable
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
        throw new InvalidArgumentException('Invalid date');
    }
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value, $timezone);
    $errors = DateTimeImmutable::getLastErrors();
    if (!$date instanceof DateTimeImmutable
        || (is_array($errors) && ((int)$errors['warning_count'] > 0 || (int)$errors['error_count'] > 0))
        || $date->format('Y-m-d') !== $value) {
        throw new InvalidArgumentException('Invalid date');
    }
    return $date;
}

function net_panel_custom_date_bounds(string $startDate, string $endDate): array
{
    $timezone = new DateTimeZone('Asia/Shanghai');
    $start = net_panel_parse_date_key($startDate, $timezone);
    $end = net_panel_parse_date_key($endDate !== '' ? $endDate : $startDate, $timezone);
    if ($end < $start) {
        $swap = $start;
        $start = $end;
        $end = $swap;
    }
    $today = new DateTimeImmutable('today', $timezone);
    if ($start > $today) {
        throw new InvalidArgumentException('Date is in the future');
    }
    if ($end > $today) {
        $end = $today;
    }
    return [
        $start->getTimestamp(),
        $end->modify('+1 day')->getTimestamp(),
        'custom',
        $start->format('Y-m-d'),
        $end->format('Y-m-d'),
    ];
}

function net_panel_available_ranking_dates(): array
{
    $bounds = net_panel_db()->query(
        'SELECT COALESCE(MIN(bucket_start), 0) AS first_bucket,
                COALESCE(MAX(bucket_start), 0) AS last_bucket FROM usage_hourly'
    )->fetch();
    $timezone = new DateTimeZone('Asia/Shanghai');
    $today = new DateTimeImmutable('today', $timezone);
    $first = max(0, (int)($bounds['first_bucket'] ?? 0));
    $last = max(0, (int)($bounds['last_bucket'] ?? 0));
    return [
        'availableStartDate' => $first > 0
            ? (new DateTimeImmutable('@' . $first))->setTimezone($timezone)->format('Y-m-d')
            : $today->format('Y-m-d'),
        'availableEndDate' => $last > 0
            ? min($today->format('Y-m-d'), (new DateTimeImmutable('@' . $last))->setTimezone($timezone)->format('Y-m-d'))
            : $today->format('Y-m-d'),
    ];
}

function net_panel_user_summary(int $userId): array
{
    $timezone = new DateTimeZone('Asia/Shanghai');
    $now = new DateTimeImmutable('now', $timezone);
    $dayStart = $now->setTime(0, 0, 0)->getTimestamp();
    $monthStart = $now->modify('first day of this month')->setTime(0, 0, 0)->getTimestamp();
    $statement = net_panel_db()->prepare(
        'SELECT COALESCE(SUM(bytes_delta), 0) AS total_bytes,
                COALESCE(SUM(online_seconds_delta), 0) AS online_seconds,
                COALESCE(SUM(CASE WHEN bucket_start >= :day_start THEN bytes_delta ELSE 0 END), 0) AS today_bytes,
                COALESCE(SUM(CASE WHEN bucket_start >= :month_start THEN bytes_delta ELSE 0 END), 0) AS month_bytes,
                CASE WHEN SUM(online_seconds_delta) > 0
                    THEN SUM(bytes_delta) * 8.0 / (SUM(online_seconds_delta) * 1000000.0)
                    WHEN SUM(speed_seconds) > 0 THEN SUM(speed_weight) / SUM(speed_seconds)
                    ELSE 0 END AS average_mbps
         FROM usage_hourly WHERE user_id = :user_id'
    );
    $statement->execute([':user_id' => $userId, ':day_start' => $dayStart, ':month_start' => $monthStart]);
    $summary = $statement->fetch();
    $deviceStatement = net_panel_db()->prepare(
        'SELECT COUNT(*) AS device_count, COALESCE(MAX(last_seen), 0) AS last_sync_at
         FROM usage_devices WHERE user_id = :user_id'
    );
    $deviceStatement->execute([':user_id' => $userId]);
    $devices = $deviceStatement->fetch();
    return [
        'totalBytes' => max(0.0, (float)($summary['total_bytes'] ?? 0)),
        'onlineSeconds' => max(0.0, (float)($summary['online_seconds'] ?? 0)),
        'averageMbps' => max(0.0, (float)($summary['average_mbps'] ?? 0)),
        'todayBytes' => max(0.0, (float)($summary['today_bytes'] ?? 0)),
        'monthBytes' => max(0.0, (float)($summary['month_bytes'] ?? 0)),
        'deviceCount' => max(0, (int)($devices['device_count'] ?? 0)),
        'lastSyncAt' => max(0, (int)($devices['last_sync_at'] ?? 0)),
    ];
}

function net_panel_leaderboard(
    string $metric,
    string $period,
    bool $previous,
    int $currentUserId = 0,
    int $page = 1,
    int $pageSize = 10,
    string $customStartDate = '',
    string $customEndDate = ''
): array
{
    if (!in_array($metric, ['total', 'average', 'online'], true)) {
        $metric = 'total';
    }
    $allowedPageSizes = [5, 10, 15, 20, 30, 50, 100, 200, 500];
    if (!in_array($pageSize, $allowedPageSizes, true)) {
        $pageSize = 10;
    }
    $page = max(1, min(1000000, $page));
    $rangeStartDate = '';
    $rangeEndDate = '';
    if ($period === 'custom' || $customStartDate !== '') {
        [$start, $end, $period, $rangeStartDate, $rangeEndDate] = net_panel_custom_date_bounds(
            $customStartDate,
            $customEndDate
        );
        $previous = false;
    } else {
        [$start, $end, $period] = net_panel_period_bounds($period, $previous);
    }
    $sortExpression = 'SUM(h.bytes_delta)';
    if ($metric === 'online') {
        $sortExpression = 'SUM(h.online_seconds_delta)';
    } elseif ($metric === 'average') {
        $sortExpression = '(CASE WHEN SUM(h.online_seconds_delta) > 0 '
            . 'THEN SUM(h.bytes_delta) * 8.0 / (SUM(h.online_seconds_delta) * 1000000.0) '
            . 'WHEN SUM(h.speed_seconds) > 0 THEN SUM(h.speed_weight) / SUM(h.speed_seconds) ELSE 0 END)';
    }
    $fromSql = ' FROM users u
            INNER JOIN usage_hourly h ON h.user_id = u.id
            WHERE u.rank_enabled = 1 AND h.bucket_start >= :start AND h.bucket_start < :end';
    $groupSql = ' GROUP BY u.id HAVING ' . $sortExpression . ' > 0';
    $countSql = 'SELECT COUNT(*) AS total FROM (
            SELECT u.id, ' . $sortExpression . ' AS sort_value'
            . $fromSql . $groupSql . ') ranked';
    $countStatement = net_panel_db()->prepare($countSql);
    $countStatement->execute([':start' => $start, ':end' => $end]);
    $total = max(0, (int)($countStatement->fetchColumn() ?: 0));
    $pageCount = max(1, (int)ceil($total / $pageSize));
    $page = min($page, $pageCount);
    $offset = ($page - 1) * $pageSize;

    $sql = 'SELECT u.id, u.provider, u.nickname, u.avatar_url,
                SUM(h.bytes_delta) AS total_bytes,
                SUM(h.online_seconds_delta) AS online_seconds,
                CASE WHEN SUM(h.online_seconds_delta) > 0
                    THEN SUM(h.bytes_delta) * 8.0 / (SUM(h.online_seconds_delta) * 1000000.0)
                    WHEN SUM(h.speed_seconds) > 0 THEN SUM(h.speed_weight) / SUM(h.speed_seconds)
                    ELSE 0 END AS average_mbps,
                (SELECT d.operator FROM usage_devices d WHERE d.user_id = u.id AND d.operator <> \'\'
                    ORDER BY d.last_seen DESC LIMIT 1) AS operator,
                (SELECT d.location FROM usage_devices d WHERE d.user_id = u.id AND d.location <> \'\'
                    ORDER BY d.last_seen DESC LIMIT 1) AS location,
                ' . $sortExpression . ' AS sort_value
            ' . $fromSql . $groupSql . '
            ORDER BY sort_value DESC, u.last_login_at DESC
            LIMIT ' . $pageSize . ' OFFSET ' . $offset;
    $statement = net_panel_db()->prepare($sql);
    $statement->execute([':start' => $start, ':end' => $end]);
    $rows = [];
    $rank = $offset;
    while ($row = $statement->fetch()) {
        $rank += 1;
        $rows[] = [
            'rank' => $rank,
            'name' => (string)$row['provider'] === 'guest'
                ? net_panel_clean_text($row['nickname'] ?? '', 32)
                : net_panel_mask_name((string)$row['nickname']),
            'avatar' => net_panel_safe_avatar($row['avatar_url'] ?? ''),
            'isGuest' => (string)$row['provider'] === 'guest',
            'totalBytes' => max(0.0, (float)$row['total_bytes']),
            'onlineSeconds' => max(0.0, (float)$row['online_seconds']),
            'averageMbps' => max(0.0, (float)$row['average_mbps']),
            'operator' => net_panel_clean_text($row['operator'] ?? '', 40),
            'location' => net_panel_clean_text($row['location'] ?? '', 48),
            'isMe' => $currentUserId > 0 && (int)$row['id'] === $currentUserId,
        ];
    }
    return [
        'metric' => $metric,
        'period' => $period,
        'previous' => $previous,
        'start' => $start,
        'end' => $end,
        'startDate' => $rangeStartDate,
        'endDate' => $rangeEndDate,
        'page' => $page,
        'pageSize' => $pageSize,
        'pageCount' => $pageCount,
        'total' => $total,
        'rows' => $rows,
    ] + net_panel_available_ranking_dates();
}
