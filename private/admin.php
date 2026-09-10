<?php
declare(strict_types=1);

if (!defined('NET_PANEL_INTERNAL')) {
    http_response_code(404);
    exit;
}

function net_panel_admin_db(): PDO
{
    static $database;
    if ($database instanceof PDO) {
        return $database;
    }
    $config = net_panel_config();
    $adminConfig = isset($config['admin_mysql']) && is_array($config['admin_mysql']) ? $config['admin_mysql'] : [];
    $password = isset($adminConfig['password']) ? (string)$adminConfig['password'] : substr(hash_hmac('sha256', 'admin-mysql-v1', net_panel_security_key()), 0, 32);
    $database = new PDO(
        (string)($adminConfig['dsn'] ?? 'mysql:host=127.0.0.1;port=3306;dbname=net_whiteyun_admin;charset=utf8mb4'),
        (string)($adminConfig['username'] ?? 'netwy_admin'),
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS admin_users (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            social_key CHAR(64) NOT NULL,
            role VARCHAR(16) NOT NULL DEFAULT \'admin\',
            status TINYINT UNSIGNED NOT NULL DEFAULT 1,
            created_at BIGINT UNSIGNED NOT NULL,
            created_by_social_key CHAR(64) NULL,
            last_access_at BIGINT UNSIGNED NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_admin_social_key (social_key),
            KEY idx_admin_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS admin_audit_logs (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            actor_social_key CHAR(64) NOT NULL,
            action_name VARCHAR(64) NOT NULL,
            target_type VARCHAR(32) NOT NULL DEFAULT \'\',
            target_ref VARCHAR(96) NOT NULL DEFAULT \'\',
            detail_json LONGTEXT NOT NULL,
            ip_hash CHAR(64) NOT NULL,
            user_agent_hash CHAR(64) NOT NULL,
            created_at BIGINT UNSIGNED NOT NULL,
            PRIMARY KEY (id),
            KEY idx_audit_created (created_at),
            KEY idx_audit_actor (actor_social_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS admin_settings (
            setting_key VARCHAR(64) NOT NULL,
            setting_value LONGTEXT NOT NULL,
            updated_by_social_key CHAR(64) NOT NULL,
            updated_at BIGINT UNSIGNED NOT NULL,
            PRIMARY KEY (setting_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS admin_credentials (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            username VARCHAR(64) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(16) NOT NULL DEFAULT \'owner\',
            status TINYINT UNSIGNED NOT NULL DEFAULT 1,
            password_version INT UNSIGNED NOT NULL DEFAULT 1,
            created_at BIGINT UNSIGNED NOT NULL,
            updated_at BIGINT UNSIGNED NOT NULL,
            last_login_at BIGINT UNSIGNED NULL,
            last_access_at BIGINT UNSIGNED NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_admin_username (username),
            KEY idx_admin_credential_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    $database->exec(
        'CREATE TABLE IF NOT EXISTS admin_login_attempts (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            scope_hash CHAR(64) NOT NULL,
            username_hash CHAR(64) NOT NULL,
            success TINYINT UNSIGNED NOT NULL DEFAULT 0,
            created_at BIGINT UNSIGNED NOT NULL,
            PRIMARY KEY (id),
            KEY idx_login_scope_time (scope_hash, username_hash, created_at),
            KEY idx_login_created (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    return $database;
}

function net_panel_admin_user_key(int $userId): string
{
    if ($userId <= 0) {
        return '';
    }
    $statement = net_panel_db()->prepare(
        'SELECT social_key FROM users WHERE id = :id AND provider = :provider LIMIT 1'
    );
    $statement->execute([':id' => $userId, ':provider' => 'qq']);
    $key = (string)($statement->fetchColumn() ?: '');
    return preg_match('/^[a-f0-9]{64}$/', $key) ? $key : '';
}

function net_panel_admin_identity(): ?array
{
    net_panel_start_session();
    $credentialId = max(0, (int)($_SESSION['admin_credential_id'] ?? 0));
    $credentialVersion = max(0, (int)($_SESSION['admin_password_version'] ?? 0));
    if ($credentialId > 0 && $credentialVersion > 0) {
        $credentialStatement = net_panel_admin_db()->prepare(
            'SELECT id, username, role, status, password_version
             FROM admin_credentials WHERE id = :id AND status = 1 LIMIT 1'
        );
        $credentialStatement->execute([':id' => $credentialId]);
        $credential = $credentialStatement->fetch();
        if (is_array($credential) && (int)$credential['password_version'] === $credentialVersion) {
            $updateCredential = net_panel_admin_db()->prepare(
                'UPDATE admin_credentials SET last_access_at = :now WHERE id = :id'
            );
            $updateCredential->execute([':now' => time(), ':id' => $credentialId]);
            return [
                'id' => $credentialId,
                'user_id' => 0,
                'social_key' => net_panel_token_hash('admin-local:' . (string)$credential['username']),
                'role' => (string)$credential['role'],
                'nickname' => (string)$credential['username'],
                'auth_type' => 'password',
            ];
        }
        unset($_SESSION['admin_credential_id'], $_SESSION['admin_password_version'], $_SESSION['admin_login_at']);
    }
    $userId = net_panel_current_user_id(false);
    $socialKey = net_panel_admin_user_key($userId);
    if ($socialKey === '') {
        return null;
    }
    $statement = net_panel_admin_db()->prepare(
        'SELECT id, role, status FROM admin_users WHERE social_key = :social_key AND status = 1 LIMIT 1'
    );
    $statement->execute([':social_key' => $socialKey]);
    $admin = $statement->fetch();
    if (!is_array($admin)) {
        return null;
    }
    $user = net_panel_user($userId);
    if (!is_array($user)) {
        return null;
    }
    $update = net_panel_admin_db()->prepare(
        'UPDATE admin_users SET last_access_at = :now WHERE id = :id'
    );
    $update->execute([':now' => time(), ':id' => (int)$admin['id']]);
    return [
        'id' => (int)$admin['id'],
        'user_id' => $userId,
        'social_key' => $socialKey,
        'role' => (string)$admin['role'],
        'nickname' => (string)$user['nickname'],
        'auth_type' => 'qq',
    ];
}

function net_panel_admin_initialize_credential(string $username, string $password): bool
{
    $username = strtolower(trim($username));
    if (!preg_match('/^[a-z0-9_.-]{3,64}$/', $username) || strlen($password) < 8) {
        return false;
    }
    $passwordHash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
    if (!is_string($passwordHash) || $passwordHash === '') {
        return false;
    }
    $now = time();
    $statement = net_panel_admin_db()->prepare(
        'INSERT IGNORE INTO admin_credentials
            (username, password_hash, role, status, password_version, created_at, updated_at)
         VALUES (:username, :password_hash, :role, 1, 1, :created_at, :updated_at)'
    );
    $statement->execute([
        ':username' => $username,
        ':password_hash' => $passwordHash,
        ':role' => 'owner',
        ':created_at' => $now,
        ':updated_at' => $now,
    ]);
    $verify = net_panel_admin_db()->prepare('SELECT COUNT(*) FROM admin_credentials WHERE username = :username');
    $verify->execute([':username' => $username]);
    return (int)$verify->fetchColumn() === 1;
}

function net_panel_admin_login_scope(): string
{
    return net_panel_token_hash(
        'admin-login:' . (string)($_SERVER['REMOTE_ADDR'] ?? 'cli') . ':'
        . (string)($_SERVER['HTTP_USER_AGENT'] ?? 'cli')
    );
}

function net_panel_admin_password_login(string $username, string $password): array
{
    $username = strtolower(trim($username));
    $database = net_panel_admin_db();
    $now = time();
    $scopeHash = net_panel_admin_login_scope();
    $usernameHash = net_panel_token_hash('admin-username:' . $username);
    $database->prepare('DELETE FROM admin_login_attempts WHERE created_at < :cutoff')
        ->execute([':cutoff' => $now - 86400]);
    $limit = $database->prepare(
        'SELECT COUNT(*) FROM admin_login_attempts
         WHERE scope_hash = :scope_hash AND username_hash = :username_hash
           AND success = 0 AND created_at >= :cutoff'
    );
    $limit->execute([
        ':scope_hash' => $scopeHash,
        ':username_hash' => $usernameHash,
        ':cutoff' => $now - 900,
    ]);
    if ((int)$limit->fetchColumn() >= 5) {
        return ['success' => false, 'locked' => true];
    }
    $statement = $database->prepare(
        'SELECT id, username, password_hash, role, password_version
         FROM admin_credentials WHERE username = :username AND status = 1 LIMIT 1'
    );
    $statement->execute([':username' => $username]);
    $credential = $statement->fetch();
    $valid = is_array($credential) && password_verify($password, (string)$credential['password_hash']);
    $attempt = $database->prepare(
        'INSERT INTO admin_login_attempts (scope_hash, username_hash, success, created_at)
         VALUES (:scope_hash, :username_hash, :success, :created_at)'
    );
    $attempt->execute([
        ':scope_hash' => $scopeHash,
        ':username_hash' => $usernameHash,
        ':success' => $valid ? 1 : 0,
        ':created_at' => $now,
    ]);
    if (!$valid) {
        usleep(300000);
        return ['success' => false, 'locked' => false];
    }
    $database->prepare(
        'DELETE FROM admin_login_attempts
         WHERE scope_hash = :scope_hash AND username_hash = :username_hash AND success = 0'
    )->execute([':scope_hash' => $scopeHash, ':username_hash' => $usernameHash]);
    $database->prepare('UPDATE admin_credentials SET last_login_at = :login_at, last_access_at = :access_at WHERE id = :id')
        ->execute([':login_at' => $now, ':access_at' => $now, ':id' => (int)$credential['id']]);
    session_regenerate_id(true);
    $_SESSION['admin_credential_id'] = (int)$credential['id'];
    $_SESSION['admin_password_version'] = (int)$credential['password_version'];
    $_SESSION['admin_login_at'] = $now;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    return ['success' => true, 'locked' => false];
}

function net_panel_admin_password_logout(): void
{
    net_panel_start_session();
    unset($_SESSION['admin_credential_id'], $_SESSION['admin_password_version'], $_SESSION['admin_login_at']);
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    session_regenerate_id(true);
}

function net_panel_admin_change_password(array $admin, string $currentPassword, string $newPassword): bool
{
    if ((string)($admin['auth_type'] ?? '') !== 'password' || strlen($newPassword) < 8) {
        return false;
    }
    $database = net_panel_admin_db();
    $statement = $database->prepare(
        'SELECT id, password_hash, password_version FROM admin_credentials WHERE id = :id AND status = 1 LIMIT 1'
    );
    $statement->execute([':id' => (int)$admin['id']]);
    $credential = $statement->fetch();
    if (!is_array($credential) || !password_verify($currentPassword, (string)$credential['password_hash'])) {
        return false;
    }
    $passwordHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]);
    if (!is_string($passwordHash) || $passwordHash === '') {
        return false;
    }
    $newVersion = (int)$credential['password_version'] + 1;
    $update = $database->prepare(
        'UPDATE admin_credentials SET password_hash = :password_hash, password_version = :password_version,
            updated_at = :updated_at WHERE id = :id'
    );
    $update->execute([
        ':password_hash' => $passwordHash,
        ':password_version' => $newVersion,
        ':updated_at' => time(),
        ':id' => (int)$credential['id'],
    ]);
    $_SESSION['admin_password_version'] = $newVersion;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    session_regenerate_id(true);
    return true;
}

function net_panel_admin_not_found(): void
{
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store, private');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    echo 'Not Found';
    exit;
}

function net_panel_admin_require(): array
{
    $admin = net_panel_admin_identity();
    if (!is_array($admin)) {
        net_panel_admin_not_found();
    }
    return $admin;
}

function net_panel_admin_require_post(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        net_panel_admin_not_found();
    }
    $expectedOrigin = 'https://' . (string)($_SERVER['HTTP_HOST'] ?? 'net.whiteyun.com');
    $origin = rtrim((string)($_SERVER['HTTP_ORIGIN'] ?? ''), '/');
    $referer = (string)($_SERVER['HTTP_REFERER'] ?? '');
    if (($origin !== '' && !hash_equals($expectedOrigin, $origin))
        || ($referer !== '' && strpos($referer, $expectedOrigin . '/') !== 0)) {
        net_panel_admin_not_found();
    }
    $submitted = (string)($_POST['csrf_token'] ?? '');
    if ($submitted === '' || !hash_equals(net_panel_csrf_token(), $submitted)) {
        net_panel_admin_not_found();
    }
}

function net_panel_admin_grant_user(int $userId, string $role, string $creatorKey = ''): bool
{
    $socialKey = net_panel_admin_user_key($userId);
    if ($socialKey === '') {
        return false;
    }
    $role = $role === 'owner' ? 'owner' : 'admin';
    $statement = net_panel_admin_db()->prepare(
        'INSERT INTO admin_users (social_key, role, status, created_at, created_by_social_key)
         VALUES (:social_key, :role, 1, :created_at, :created_by)
         ON DUPLICATE KEY UPDATE role = VALUES(role), status = 1'
    );
    return $statement->execute([
        ':social_key' => $socialKey,
        ':role' => $role,
        ':created_at' => time(),
        ':created_by' => $creatorKey !== '' ? $creatorKey : null,
    ]);
}

function net_panel_admin_audit(array $admin, string $action, string $targetType, string $targetRef, array $detail = []): void
{
    $detailJson = json_encode($detail, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if (!is_string($detailJson)) {
        $detailJson = '{}';
    }
    $ipHash = net_panel_token_hash('admin-ip:' . (string)($_SERVER['REMOTE_ADDR'] ?? 'cli'));
    $agentHash = net_panel_token_hash('admin-ua:' . (string)($_SERVER['HTTP_USER_AGENT'] ?? 'cli'));
    $statement = net_panel_admin_db()->prepare(
        'INSERT INTO admin_audit_logs
            (actor_social_key, action_name, target_type, target_ref, detail_json, ip_hash, user_agent_hash, created_at)
         VALUES (:actor, :action_name, :target_type, :target_ref, :detail_json, :ip_hash, :user_agent_hash, :created_at)'
    );
    $statement->execute([
        ':actor' => (string)$admin['social_key'],
        ':action_name' => $action,
        ':target_type' => $targetType,
        ':target_ref' => $targetRef,
        ':detail_json' => $detailJson,
        ':ip_hash' => $ipHash,
        ':user_agent_hash' => $agentHash,
        ':created_at' => time(),
    ]);
}

function net_panel_admin_mask_key(string $key): string
{
    return strlen($key) === 64 ? substr($key, 0, 6) . '…' . substr($key, -4) : '—';
}
