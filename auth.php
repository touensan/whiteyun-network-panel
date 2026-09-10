<?php
declare(strict_types=1);

define('NET_PANEL_INTERNAL', true);
require __DIR__ . DIRECTORY_SEPARATOR . 'private' . DIRECTORY_SEPARATOR . 'bootstrap.php';

header('Cache-Control: no-store, private');
header('Pragma: no-cache');
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = (string)($_GET['action'] ?? (isset($_GET['code']) ? 'callback' : 'status'));

if (strpos($action, 'qr_') === 0) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Not Found';
    exit;
}

try {
    if ($action === 'status' && $method === 'GET') {
        auth_status();
    }
    if ($action === 'login' && $method === 'GET') {
        auth_start_login();
    }
    if ($action === 'callback' && $method === 'GET') {
        auth_callback();
    }
    if ($action === 'logout' && $method === 'POST') {
        auth_logout();
    }
    if ($action === 'qr_create' && $method === 'POST') {
        auth_qr_create();
    }
    if ($action === 'qr_open' && $method === 'GET') {
        auth_qr_open();
    }
    if ($action === 'qr_authorize' && $method === 'POST') {
        auth_qr_authorize();
    }
    if ($action === 'qr_status' && $method === 'POST') {
        auth_qr_status();
    }
    if ($action === 'qr_mobile_status' && $method === 'POST') {
        auth_qr_mobile_status();
    }
    if ($action === 'qr_claim' && $method === 'POST') {
        auth_qr_claim();
    }
    if ($action === 'qr_cancel' && $method === 'POST') {
        auth_qr_cancel();
    }
    if (in_array($action, ['qr_open', 'qr_authorize'], true)) {
        auth_qr_message_page('请求方式无效', '请返回电脑刷新二维码后重试。', 'error');
    }
    if (($action === 'login' || $action === 'callback') && $method !== 'GET') {
        auth_finish(false, false, '登录回调方式无效');
    }
    net_panel_json(405, ['success' => false, 'message' => 'Method not allowed']);
} catch (Throwable $error) {
    error_log('Network panel auth error: ' . get_class($error) . ' - ' . $error->getMessage());
    if ($action === 'login' || $action === 'callback') {
        net_panel_start_session();
        auth_finish(!empty($_SESSION['oauth_last_popup']), false, 'QQ 登录服务暂不可用，请稍后重试');
    }
    if (in_array($action, ['qr_open', 'qr_authorize'], true)) {
        auth_qr_message_page('登录暂未完成', 'QQ 登录服务暂不可用，请返回电脑刷新二维码后重试。', 'error');
    }
    net_panel_json(500, ['success' => false, 'message' => '登录服务暂不可用']);
}

function auth_status()
{
    net_panel_start_session();
    $userId = net_panel_current_user_id(true);
    $csrfToken = net_panel_csrf_token();
    $user = net_panel_user($userId);
    if (!is_array($user)) {
        unset($_SESSION['user_id']);
        net_panel_json(200, [
            'success' => true,
            'authenticated' => false,
            'csrfToken' => $csrfToken,
        ]);
    }
    net_panel_ensure_remember_login((int)$user['id']);
    net_panel_json(200, [
        'success' => true,
        'authenticated' => true,
        'csrfToken' => $csrfToken,
        'user' => [
            'nickname' => (string)$user['nickname'],
            'displayName' => net_panel_mask_name((string)$user['nickname']),
            'avatar' => net_panel_safe_avatar($user['avatar_url'] ?? ''),
            'gender' => net_panel_clean_text($user['gender'] ?? '', 12),
            'providerLocation' => net_panel_clean_text($user['provider_location'] ?? '', 80),
            'rankEnabled' => !empty($user['rank_enabled']),
            'joinedAt' => (int)$user['created_at'],
            'lastLoginAt' => (int)$user['last_login_at'],
        ],
        'summary' => net_panel_user_summary((int)$user['id']),
    ]);
}

function auth_start_login()
{
    net_panel_start_session();
    $popup = isset($_GET['popup']) && $_GET['popup'] === '1';
    $state = bin2hex(random_bytes(32));
    $now = time();
    $states = isset($_SESSION['oauth_states']) && is_array($_SESSION['oauth_states'])
        ? $_SESSION['oauth_states']
        : [];
    foreach ($states as $key => $record) {
        if (!is_array($record) || (int)($record['created_at'] ?? 0) < $now - 600) {
            unset($states[$key]);
        }
    }
    $states[$state] = [
        'created_at' => $now,
        'popup' => $popup,
        'state_hash' => hash('sha256', $state),
    ];
    if (count($states) > 5) {
        $states = array_slice($states, -5, null, true);
    }
    $_SESSION['oauth_states'] = $states;
    $_SESSION['oauth_last_popup'] = $popup;
    $config = net_panel_config();
    $response = net_panel_provider_request([
        'act' => 'login',
        'appid' => (string)$config['appid'],
        'appkey' => (string)$config['appkey'],
        'type' => 'qq',
        'redirect_uri' => (string)$config['callback'],
        'state' => $state,
    ]);
    if ((int)($response['code'] ?? -1) !== 0) {
        unset($_SESSION['oauth_states'][$state]);
        auth_finish($popup, false, 'QQ 登录服务拒绝了本次请求，请稍后重试');
    }
    header('Location: ' . net_panel_valid_login_url($response['url'] ?? ''), true, 302);
    exit;
}

function auth_callback()
{
    net_panel_start_session();
    $state = (string)($_GET['state'] ?? '');
    if (!auth_valid_token($state)) {
        auth_finish(!empty($_SESSION['oauth_last_popup']), false, '登录验证已失效，请重新发起 QQ 登录');
    }
    $states = isset($_SESSION['oauth_states']) && is_array($_SESSION['oauth_states'])
        ? $_SESSION['oauth_states']
        : [];
    $record = isset($states[$state]) && is_array($states[$state]) ? $states[$state] : null;
    $popup = is_array($record) ? !empty($record['popup']) : !empty($_SESSION['oauth_last_popup']);
    $stateHash = hash('sha256', $state);
    if (!is_array($record)
        || empty($record['state_hash'])
        || !hash_equals((string)$record['state_hash'], $stateHash)
        || (int)$record['created_at'] < time() - 600) {
        auth_finish($popup, false, '登录验证已失效，请重新发起 QQ 登录');
    }
    unset($_SESSION['oauth_states'][$state]);
    $code = trim((string)($_GET['code'] ?? ''));
    if ($code === '' || strlen($code) > 512) {
        auth_finish($popup, false, '未收到有效的 QQ 授权结果');
    }
    $response = auth_provider_callback($code);
    if ((int)($response['code'] ?? -1) !== 0) {
        $message = (int)($response['code'] ?? -1) === 2
            ? 'QQ 登录尚未完成，请重新授权'
            : 'QQ 登录失败，请稍后重试';
        auth_finish($popup, false, $message);
    }
    $userId = net_panel_upsert_user($response);
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    net_panel_issue_remember_login($userId);
    unset($_SESSION['oauth_states'], $_SESSION['oauth_last_popup']);
    auth_finish($popup, true, 'QQ 登录成功');
}

function auth_provider_callback(string $code): array
{
    $config = net_panel_config();
    return net_panel_provider_request([
        'act' => 'callback',
        'appid' => (string)$config['appid'],
        'appkey' => (string)$config['appkey'],
        'type' => 'qq',
        'code' => $code,
    ]);
}

function auth_qr_create()
{
    $body = auth_json_body();
    auth_require_same_origin_csrf($body);
    $now = time();
    $expiresAt = $now + 300;
    $ticket = bin2hex(random_bytes(32));
    $claimSecret = bin2hex(random_bytes(32));
    $creatorHash = net_panel_token_hash(net_panel_session_binding('qr_creator_binding'));
    $database = net_panel_db();
    $database->exec('BEGIN IMMEDIATE');
    try {
        auth_qr_cleanup($database, $now);
        $rate = $database->prepare(
            'SELECT COUNT(*) FROM qr_login_tickets WHERE creator_binding_hash = :creator AND created_at >= :since'
        );
        $rate->execute([':creator' => $creatorHash, ':since' => $now - 60]);
        if ((int)$rate->fetchColumn() >= 6) {
            $database->exec('ROLLBACK');
            net_panel_json(429, ['success' => false, 'message' => '二维码刷新过于频繁，请稍后再试']);
        }
        $cancel = $database->prepare(
            "UPDATE qr_login_tickets SET status = 'cancelled', updated_at = :updated_at, version = version + 1
             WHERE creator_binding_hash = :creator AND status IN
             ('issued','opened','authorizing','exchanging','awaiting_confirm','authorized')"
        );
        $cancel->execute([':updated_at' => $now, ':creator' => $creatorHash]);
        $insert = $database->prepare(
            'INSERT INTO qr_login_tickets
                (public_hash, claim_hash, creator_binding_hash, display_code, status,
                 created_at, expires_at, updated_at)
             VALUES (:public_hash, :claim_hash, :creator_hash, :display_code, :status,
                 :created_at, :expires_at, :updated_at)'
        );
        $insert->execute([
            ':public_hash' => net_panel_token_hash($ticket),
            ':claim_hash' => net_panel_token_hash($claimSecret),
            ':creator_hash' => $creatorHash,
            ':display_code' => '',
            ':status' => 'issued',
            ':created_at' => $now,
            ':expires_at' => $expiresAt,
            ':updated_at' => $now,
        ]);
        $database->exec('COMMIT');
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->exec('ROLLBACK');
        }
        throw $error;
    }
    net_panel_json(201, [
        'success' => true,
        'ticket' => $ticket,
        'claimSecret' => $claimSecret,
        'qrPayload' => 'https://net.whiteyun.com/auth.php?action=qr_open&t=' . rawurlencode($ticket),
        'expiresAt' => $expiresAt,
        'pollAfterMs' => 1500,
    ]);
}

function auth_qr_open()
{
    net_panel_start_session();
    $ticket = (string)($_GET['t'] ?? '');
    if (!auth_valid_token($ticket)) {
        auth_qr_message_page('二维码无效', '请返回电脑刷新二维码后重新扫描。', 'error');
    }
    $row = auth_qr_public_ticket($ticket);
    if (!is_array($row)) {
        auth_qr_message_page('二维码无效', '该登录二维码不存在或已经失效。', 'error');
    }
    $now = time();
    if ((int)$row['expires_at'] <= $now || in_array((string)$row['status'], ['expired', 'cancelled', 'failed', 'claimed'], true)) {
        auth_qr_expire((int)$row['id'], $now);
        auth_qr_message_page('二维码已失效', '请返回电脑刷新二维码后重新扫描。', 'error');
    }
    if ((string)$row['status'] === 'issued') {
        $update = net_panel_db()->prepare(
            "UPDATE qr_login_tickets SET status = 'opened', opened_at = :opened_at,
                updated_at = :updated_at, version = version + 1 WHERE id = :id AND status = 'issued'"
        );
        $update->execute([':opened_at' => $now, ':updated_at' => $now, ':id' => (int)$row['id']]);
    }
    auth_qr_open_page($ticket, (int)$row['expires_at']);
}

function auth_qr_authorize()
{
    $body = $_POST;
    auth_require_mobile_form_csrf($body);
    $ticket = (string)($body['ticket'] ?? '');
    if (!auth_valid_token($ticket)) {
        auth_qr_message_page('二维码无效', '请返回电脑刷新二维码后重新扫描。', 'error');
    }
    $now = time();
    $state = bin2hex(random_bytes(32));
    $mobileHash = net_panel_token_hash(net_panel_session_binding('qr_mobile_binding'));
    $database = net_panel_db();
    $database->exec('BEGIN IMMEDIATE');
    try {
        $select = $database->prepare('SELECT * FROM qr_login_tickets WHERE public_hash = :public_hash LIMIT 1');
        $select->execute([':public_hash' => net_panel_token_hash($ticket)]);
        $row = $select->fetch();
        if (!is_array($row) || (int)$row['expires_at'] <= $now) {
            $database->exec('ROLLBACK');
            auth_qr_message_page('二维码已失效', '请返回电脑刷新二维码后重新扫描。', 'error');
        }
        if (!in_array((string)$row['status'], ['issued', 'opened'], true)) {
            $database->exec('ROLLBACK');
            auth_qr_message_page('授权已开始', '请在当前页面完成 QQ 授权，或返回电脑刷新二维码。', 'info');
        }
        if ((string)$row['mobile_binding_hash'] !== ''
            && !hash_equals((string)$row['mobile_binding_hash'], $mobileHash)) {
            $database->exec('ROLLBACK');
            auth_qr_message_page('二维码已被打开', '为保护账号安全，请返回电脑刷新二维码后重试。', 'error');
        }
        $update = $database->prepare(
            "UPDATE qr_login_tickets SET status = 'authorizing', mobile_binding_hash = :mobile_hash,
                provider_state_hash = :state_hash, auth_started_at = :auth_started_at,
                updated_at = :updated_at, version = version + 1
             WHERE id = :id AND status IN ('issued','opened')"
        );
        $update->execute([
            ':mobile_hash' => $mobileHash,
            ':state_hash' => net_panel_token_hash($state),
            ':auth_started_at' => $now,
            ':updated_at' => $now,
            ':id' => (int)$row['id'],
        ]);
        if ($update->rowCount() !== 1) {
            throw new RuntimeException('Unable to start QR authorization');
        }
        $database->exec('COMMIT');
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->exec('ROLLBACK');
        }
        throw $error;
    }
    try {
        $config = net_panel_config();
        $response = net_panel_provider_request([
            'act' => 'login',
            'appid' => (string)$config['appid'],
            'appkey' => (string)$config['appkey'],
            'type' => 'qq',
            'redirect_uri' => (string)$config['callback'],
            'state' => $state,
        ]);
        if ((int)($response['code'] ?? -1) !== 0) {
            throw new RuntimeException('Provider rejected QR authorization');
        }
        $url = net_panel_valid_login_url($response['url'] ?? '');
    } catch (Throwable $error) {
        auth_qr_fail_ticket((int)$row['id'], 'provider_start');
        auth_qr_message_page('授权服务不可用', '请返回电脑刷新二维码后重试。', 'error');
    }
    header('Location: ' . $url, true, 302);
    exit;
}

function auth_qr_callback(array $ticket, string $state)
{
    $now = time();
    if (!hash_equals((string)$ticket['provider_state_hash'], net_panel_token_hash($state))
        || (int)$ticket['expires_at'] <= $now) {
        auth_qr_message_page('登录验证已失效', '请返回电脑刷新二维码后重新扫描。', 'error');
    }
    $database = net_panel_db();
    $database->exec('BEGIN IMMEDIATE');
    try {
        $update = $database->prepare(
            "UPDATE qr_login_tickets SET status = 'exchanging', provider_state_hash = NULL,
                callback_at = :callback_at, updated_at = :updated_at, version = version + 1
             WHERE id = :id AND status = 'authorizing' AND provider_state_hash = :state_hash"
        );
        $update->execute([
            ':callback_at' => $now,
            ':updated_at' => $now,
            ':id' => (int)$ticket['id'],
            ':state_hash' => net_panel_token_hash($state),
        ]);
        if ($update->rowCount() !== 1) {
            $database->exec('ROLLBACK');
            auth_qr_message_page('授权已处理', '本次 QQ 授权已经处理，请返回电脑查看结果。', 'info');
        }
        $database->exec('COMMIT');
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->exec('ROLLBACK');
        }
        throw $error;
    }

    $code = trim((string)($_GET['code'] ?? ''));
    if ($code === '' || strlen($code) > 512) {
        auth_qr_fail_ticket((int)$ticket['id'], 'missing_code');
        auth_qr_message_page('未收到授权结果', '请返回电脑刷新二维码后重试。', 'error');
    }
    try {
        $response = auth_provider_callback($code);
        if ((int)($response['code'] ?? -1) !== 0) {
            throw new RuntimeException('Provider callback rejected');
        }
        $userId = net_panel_upsert_user($response);
    } catch (Throwable $error) {
        auth_qr_fail_ticket((int)$ticket['id'], 'provider_callback');
        auth_qr_message_page('QQ 登录未完成', '请返回电脑刷新二维码后重试。', 'error');
    }

    $database->exec('BEGIN IMMEDIATE');
    try {
        $update = $database->prepare(
            "UPDATE qr_login_tickets SET status = 'authorized', user_id = :user_id,
                confirm_hash = NULL, confirmed_at = :confirmed_at,
                updated_at = :updated_at, version = version + 1
             WHERE id = :id AND status = 'exchanging' AND expires_at > :updated_at"
        );
        $updatedAt = time();
        $update->execute([
            ':user_id' => $userId,
            ':confirmed_at' => $updatedAt,
            ':updated_at' => $updatedAt,
            ':id' => (int)$ticket['id'],
        ]);
        if ($update->rowCount() !== 1) {
            throw new RuntimeException('Unable to finalize QR authorization');
        }
        $database->exec('COMMIT');
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->exec('ROLLBACK');
        }
        throw $error;
    }
    auth_qr_message_page('登录成功', '电脑端正在自动登录，现在可以关闭此页面。', 'success');
}

function auth_qr_status()
{
    $body = auth_json_body();
    auth_require_same_origin_csrf($body);
    $row = auth_qr_desktop_ticket($body);
    $now = time();
    if ((int)$row['expires_at'] <= $now && !in_array((string)$row['status'], ['claimed', 'cancelled', 'expired', 'failed'], true)) {
        auth_qr_expire((int)$row['id'], $now);
        $row['status'] = 'expired';
    }
    $statusMap = [
        'issued' => 'waiting',
        'opened' => 'opened',
        'authorizing' => 'authorizing',
        'exchanging' => 'authorizing',
        'awaiting_confirm' => 'confirming',
        'authorized' => 'authorized',
        'claimed' => 'claimed',
        'cancelled' => 'cancelled',
        'expired' => 'expired',
        'failed' => 'failed',
    ];
    net_panel_json(200, [
        'success' => true,
        'status' => $statusMap[(string)$row['status']] ?? 'failed',
        'expiresAt' => (int)$row['expires_at'],
        'remainingSeconds' => max(0, (int)$row['expires_at'] - $now),
    ]);
}

function auth_qr_mobile_status()
{
    $body = $_POST;
    auth_require_mobile_form_csrf($body);
    $ticket = (string)($body['ticket'] ?? '');
    if (!auth_valid_token($ticket)) {
        net_panel_json(400, ['success' => false, 'status' => 'failed', 'message' => '二维码凭证无效']);
    }
    $row = auth_qr_public_ticket($ticket);
    if (!is_array($row)) {
        net_panel_json(404, ['success' => false, 'status' => 'failed', 'message' => '二维码不存在']);
    }
    $mobileBinding = (string)($row['mobile_binding_hash'] ?? '');
    if ($mobileBinding !== '') {
        $currentBinding = net_panel_token_hash(net_panel_session_binding('qr_mobile_binding'));
        if (!hash_equals($mobileBinding, $currentBinding)) {
            net_panel_json(403, ['success' => false, 'status' => 'failed', 'message' => '二维码与当前手机不匹配']);
        }
    }
    $now = time();
    if ((int)$row['expires_at'] <= $now
        && !in_array((string)$row['status'], ['claimed', 'cancelled', 'expired', 'failed'], true)) {
        auth_qr_expire((int)$row['id'], $now);
        $row['status'] = 'expired';
    }
    $statusMap = [
        'issued' => 'waiting',
        'opened' => 'waiting',
        'authorizing' => 'authorizing',
        'exchanging' => 'authorizing',
        'awaiting_confirm' => 'authorizing',
        'authorized' => 'success',
        'claimed' => 'success',
        'cancelled' => 'cancelled',
        'expired' => 'expired',
        'failed' => 'failed',
    ];
    net_panel_json(200, [
        'success' => true,
        'status' => $statusMap[(string)$row['status']] ?? 'failed',
        'remainingSeconds' => max(0, (int)$row['expires_at'] - $now),
    ]);
}

function auth_qr_claim()
{
    $body = auth_json_body();
    auth_require_same_origin_csrf($body);
    $row = auth_qr_desktop_ticket($body);
    $now = time();
    $database = net_panel_db();
    $database->exec('BEGIN IMMEDIATE');
    try {
        $select = $database->prepare('SELECT * FROM qr_login_tickets WHERE id = :id LIMIT 1');
        $select->execute([':id' => (int)$row['id']]);
        $current = $select->fetch();
        if (!is_array($current) || (int)$current['expires_at'] <= $now || (int)$current['user_id'] <= 0) {
            $database->exec('ROLLBACK');
            net_panel_json(410, ['success' => false, 'status' => 'expired', 'message' => '二维码已过期']);
        }
        if (!in_array((string)$current['status'], ['authorized', 'claimed'], true)) {
            $database->exec('ROLLBACK');
            net_panel_json(409, ['success' => false, 'status' => (string)$current['status'], 'message' => '手机端尚未确认授权']);
        }
        if ((string)$current['status'] === 'authorized') {
            $claim = $database->prepare(
                "UPDATE qr_login_tickets SET status = 'claimed', claimed_at = :claimed_at,
                    updated_at = :updated_at, version = version + 1 WHERE id = :id AND status = 'authorized'"
            );
            $claim->execute([':claimed_at' => $now, ':updated_at' => $now, ':id' => (int)$current['id']]);
            if ($claim->rowCount() !== 1) {
                throw new RuntimeException('Unable to claim QR login');
            }
        }
        $cancel = $database->prepare(
            "UPDATE qr_login_tickets SET status = 'cancelled', updated_at = :updated_at, version = version + 1
             WHERE creator_binding_hash = :creator AND id <> :id AND status IN
             ('issued','opened','authorizing','exchanging','awaiting_confirm','authorized')"
        );
        $cancel->execute([
            ':updated_at' => $now,
            ':creator' => (string)$current['creator_binding_hash'],
            ':id' => (int)$current['id'],
        ]);
        $database->exec('COMMIT');
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->exec('ROLLBACK');
        }
        throw $error;
    }
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$current['user_id'];
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    net_panel_issue_remember_login((int)$current['user_id']);
    net_panel_json(200, ['success' => true, 'authenticated' => true, 'status' => 'claimed']);
}

function auth_qr_cancel()
{
    $body = auth_json_body();
    auth_require_same_origin_csrf($body);
    $row = auth_qr_desktop_ticket($body);
    $statement = net_panel_db()->prepare(
        "UPDATE qr_login_tickets SET status = 'cancelled', updated_at = :updated_at, version = version + 1
         WHERE id = :id AND status IN
         ('issued','opened','authorizing','exchanging','awaiting_confirm','authorized')"
    );
    $statement->execute([':updated_at' => time(), ':id' => (int)$row['id']]);
    net_panel_json(200, ['success' => true, 'status' => 'cancelled']);
}

function auth_qr_desktop_ticket(array $body): array
{
    $ticket = (string)($body['ticket'] ?? '');
    $claimSecret = (string)($body['claimSecret'] ?? '');
    if (!auth_valid_token($ticket) || !auth_valid_token($claimSecret)) {
        net_panel_json(400, ['success' => false, 'message' => '二维码凭证无效']);
    }
    $creatorHash = net_panel_token_hash(net_panel_session_binding('qr_creator_binding'));
    $statement = net_panel_db()->prepare('SELECT * FROM qr_login_tickets WHERE public_hash = :public_hash LIMIT 1');
    $statement->execute([':public_hash' => net_panel_token_hash($ticket)]);
    $row = $statement->fetch();
    if (!is_array($row)
        || !hash_equals((string)$row['claim_hash'], net_panel_token_hash($claimSecret))
        || !hash_equals((string)$row['creator_binding_hash'], $creatorHash)) {
        net_panel_json(403, ['success' => false, 'message' => '二维码凭证不匹配']);
    }
    return $row;
}

function auth_qr_public_ticket(string $ticket)
{
    $statement = net_panel_db()->prepare('SELECT * FROM qr_login_tickets WHERE public_hash = :public_hash LIMIT 1');
    $statement->execute([':public_hash' => net_panel_token_hash($ticket)]);
    $row = $statement->fetch();
    return is_array($row) ? $row : null;
}

function auth_qr_cleanup(PDO $database, int $now): void
{
    $expire = $database->prepare(
        "UPDATE qr_login_tickets SET status = 'expired', updated_at = :updated_at, version = version + 1
         WHERE expires_at <= :updated_at AND status IN
         ('issued','opened','authorizing','exchanging','awaiting_confirm','authorized')"
    );
    $expire->execute([':updated_at' => $now]);
    $delete = $database->prepare(
        "DELETE FROM qr_login_tickets WHERE updated_at < :cutoff
         AND status IN ('claimed','cancelled','expired','failed')"
    );
    $delete->execute([':cutoff' => $now - 86400]);
}

function auth_qr_expire(int $ticketId, int $now): void
{
    $statement = net_panel_db()->prepare(
        "UPDATE qr_login_tickets SET status = 'expired', updated_at = :updated_at, version = version + 1
         WHERE id = :id AND status IN
         ('issued','opened','authorizing','exchanging','awaiting_confirm','authorized')"
    );
    $statement->execute([':updated_at' => $now, ':id' => $ticketId]);
}

function auth_qr_fail_ticket(int $ticketId, string $code): void
{
    $statement = net_panel_db()->prepare(
        "UPDATE qr_login_tickets SET status = 'failed', failure_code = :failure_code,
            updated_at = :updated_at, version = version + 1
         WHERE id = :id AND status IN ('authorizing','exchanging','awaiting_confirm')"
    );
    $statement->execute([
        ':failure_code' => net_panel_clean_text($code, 32),
        ':updated_at' => time(),
        ':id' => $ticketId,
    ]);
}

function auth_valid_token(string $value): bool
{
    return (bool)preg_match('/^[a-f0-9]{64}$/', $value);
}

function auth_json_body(): array
{
    $raw = file_get_contents('php://input');
    $data = is_string($raw) && $raw !== '' ? json_decode($raw, true) : [];
    if (!is_array($data)) {
        net_panel_json(400, ['success' => false, 'message' => '请求内容无效']);
    }
    return $data;
}

function auth_require_same_origin_csrf(array $body): void
{
    net_panel_start_session();
    if (!auth_same_origin_request()) {
        net_panel_json(403, ['success' => false, 'message' => '请求来源无效']);
    }
    $token = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($body['csrf_token'] ?? ($body['csrfToken'] ?? '')));
    $expected = (string)($_SESSION['csrf_token'] ?? '');
    if ($token === '' || $expected === '' || !hash_equals($expected, $token)) {
        net_panel_json(403, ['success' => false, 'message' => '安全校验已失效，请刷新后重试']);
    }
}

function auth_require_mobile_form_csrf(array $body): void
{
    net_panel_start_session();
    $contentType = strtolower(trim((string)($_SERVER['CONTENT_TYPE'] ?? '')));
    if ($contentType !== '' && strpos($contentType, 'application/x-www-form-urlencoded') !== 0) {
        auth_reject_mobile_form('请求内容无效', '请返回扫码页面后重新操作。');
    }

    $origin = strtolower(rtrim(trim((string)($_SERVER['HTTP_ORIGIN'] ?? '')), '/'));
    if ($origin !== '' && $origin !== 'null' && !hash_equals('https://net.whiteyun.com', $origin)) {
        auth_reject_mobile_form('请求来源无效', '请只在白云网络面板的扫码页面继续授权。');
    }
    $referer = trim((string)($_SERVER['HTTP_REFERER'] ?? ''));
    if ($referer !== '' && strpos($referer, 'https://net.whiteyun.com/') !== 0) {
        auth_reject_mobile_form('请求来源无效', '请只在白云网络面板的扫码页面继续授权。');
    }
    $fetchSite = strtolower(trim((string)($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '')));
    if ($fetchSite !== '' && !in_array($fetchSite, ['same-origin', 'same-site', 'none'], true)) {
        auth_reject_mobile_form('请求来源无效', '请只在白云网络面板的扫码页面继续授权。');
    }

    $token = (string)($body['csrf_token'] ?? '');
    $expected = (string)($_SESSION['csrf_token'] ?? '');
    if ($token === '' || $expected === '' || !hash_equals($expected, $token)) {
        auth_reject_mobile_form('安全校验已失效', '请返回电脑刷新二维码后重新扫描。');
    }
}

function auth_reject_mobile_form(string $title, string $message): void
{
    http_response_code(403);
    auth_qr_message_page($title, $message, 'error');
}

function auth_logout()
{
    net_panel_start_session();
    if (!auth_same_origin_request()) {
        net_panel_json(403, ['success' => false, 'message' => '请求来源无效']);
    }
    $token = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $expected = (string)($_SESSION['csrf_token'] ?? '');
    if ($token === '' || $expected === '' || !hash_equals($expected, $token)) {
        net_panel_json(403, ['success' => false, 'message' => '登录状态已失效']);
    }
    $rememberToken = net_panel_remember_cookie_token();
    if ($rememberToken !== '') {
        net_panel_db()->prepare('DELETE FROM auth_remember_tokens WHERE token_hash = :token_hash')
            ->execute([':token_hash' => net_panel_token_hash($rememberToken)]);
    }
    net_panel_clear_remember_cookie();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        setcookie(net_panel_session_name(), '', time() - 42000, '/', '', true, true);
    }
    session_destroy();
    net_panel_json(200, ['success' => true, 'authenticated' => false]);
}

function auth_same_origin_request(): bool
{
    $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin !== '') {
        return hash_equals('https://net.whiteyun.com', strtolower(rtrim($origin, '/')));
    }
    $referer = trim((string)($_SERVER['HTTP_REFERER'] ?? ''));
    return strpos($referer, 'https://net.whiteyun.com/') === 0;
}

function auth_qr_open_page(string $ticket, int $expiresAt): void
{
    $body = '<div class="brand"><span><img src="/assets/np-cloud.svg" alt=""></span><strong>白云网络面板</strong></div>'
        . '<div class="status-icon info" id="qrMobileIcon">Q</div><h1 id="qrMobileTitle">使用 QQ 登录</h1>'
        . '<p id="qrMobileMessage">点击下方按钮前往 QQ 完成授权。确认后，电脑端会自动登录白云网络面板。</p>'
        . '<p class="hint" id="qrMobileHint">本次扫码将在 ' . max(1, (int)ceil(($expiresAt - time()) / 60)) . ' 分钟内失效。</p>'
        . '<form id="qrAuthorizeForm" method="post" action="auth.php?action=qr_authorize">'
        . '<input type="hidden" name="ticket" value="' . auth_escape($ticket) . '">'
        . '<input type="hidden" name="csrf_token" value="' . auth_escape(net_panel_csrf_token()) . '">'
        . '<button class="primary" id="qrAuthorizeButton" type="submit">前往 QQ 授权</button></form>'
        . '<p class="privacy" id="qrMobilePrivacy">二维码只用于本次登录，不保存 QQ 授权令牌或访客 IP。</p>';
    auth_mobile_document('QQ 扫码登录', $body);
}

function auth_qr_message_page(string $title, string $message, string $tone): void
{
    $symbol = $tone === 'success' ? '✓' : ($tone === 'error' ? '!' : 'i');
    $body = '<div class="brand"><span><img src="/assets/np-cloud.svg" alt=""></span><strong>白云网络面板</strong></div>'
        . '<div class="status-icon ' . auth_escape($tone) . '">' . $symbol . '</div>'
        . '<h1>' . auth_escape($title) . '</h1><p>' . auth_escape($message) . '</p>';
    auth_mobile_document($title, $body);
}

function auth_mobile_document(string $title, string $body): void
{
    $nonce = base64_encode(random_bytes(18));
    header('Content-Type: text/html; charset=utf-8');
    header("Content-Security-Policy: default-src 'none'; script-src 'nonce-" . $nonce . "'; style-src 'nonce-" . $nonce . "'; img-src 'self' https://*.qlogo.cn https://*.qpic.cn data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    echo '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'
        . auth_escape($title) . '</title><meta name="theme-color" content="#f7f7f6"><link rel="icon" type="image/svg+xml" href="/assets/np-cloud.svg"><script nonce="' . auth_escape($nonce) . '">'
        . '(function(){var k="whiteyun-auth-theme",r=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");function g(){try{var v=localStorage.getItem(k);return v==="light"||v==="dark"?v:null}catch(e){return null}}function a(t,p){r.dataset.theme=t;r.style.colorScheme=t;var c=document.querySelector("meta[name=theme-color]");if(c)c.content=t==="dark"?"#000000":"#f7f7f6";document.querySelectorAll("[data-theme-option]").forEach(function(b){var on=b.dataset.themeOption===t;b.setAttribute("aria-pressed",String(on))});if(p)try{localStorage.setItem(k,t)}catch(e){}}a(g()||(m.matches?"dark":"light"));document.addEventListener("DOMContentLoaded",function(){a(r.dataset.theme||"light");document.querySelectorAll("[data-theme-option]").forEach(function(b){b.addEventListener("click",function(){a(b.dataset.themeOption,true)})})})})();'
        . '</script><style nonce="' . auth_escape($nonce) . '">'
        . ':root{--bg:#f7f7f6;--panel:#fff;--panel-soft:#fbfbfa;--line:#e4e5e7;--line-strong:#d9dade;--text:#16181d;--muted:#62656b;--blue:#0788b8;--blue-dark:#066f96;--blue-soft:#dff5fd;--green:#138a5b;--red:#c74b4b;--shadow:0 14px 38px rgba(31,64,104,.08);color-scheme:light}:root[data-theme=dark]{--bg:#080a0d;--panel:#0d1014;--panel-soft:#12171d;--line:#272c33;--line-strong:#3a414b;--text:#f4f5f6;--muted:#a5a9af;--blue:#56c8ef;--blue-dark:#1599c8;--blue-soft:#102d38;--green:#63d0a1;--red:#ff8585;--shadow:0 18px 46px rgba(0,0,0,.24);color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;color:var(--text);background:var(--bg);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}.auth-header{min-height:58px;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 20px;border-bottom:1px solid var(--line);background:var(--bg)}.wordmark{font-size:17px;font-weight:650;letter-spacing:-.02em}.theme-switch{display:flex;padding:3px;border:1px solid var(--line);border-radius:10px;background:var(--panel-soft)}.theme-switch button{padding:6px 10px;border:0;border-radius:7px;color:var(--muted);background:transparent;font-size:12px;cursor:pointer}.theme-switch button[aria-pressed=true]{color:#fff;background:var(--blue-dark);box-shadow:0 2px 8px rgba(31,64,104,.12)}.auth-stage{min-height:calc(100vh - 58px);display:grid;place-items:center;padding:28px 20px 40px}.card{width:min(430px,100%);padding:28px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);text-align:center}.brand{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:24px;color:var(--text)}.brand>span{width:32px;height:32px;display:grid;place-items:center;background:var(--blue-soft);border:1px solid var(--line);border-radius:9px}.brand>span img{width:21px;height:21px}.brand strong{font-size:15px}.status-icon{width:48px;height:48px;margin:0 auto 14px;display:grid;place-items:center;border-radius:50%;font-size:24px;font-weight:700}.status-icon.info{color:var(--blue);background:var(--blue-soft)}.status-icon.success{color:var(--green);background:color-mix(in srgb,var(--green) 12%,transparent)}.status-icon.error{color:var(--red);background:color-mix(in srgb,var(--red) 12%,transparent)}.card h1{margin:0 0 10px;font-size:22px;letter-spacing:-.025em}.card p{margin:0 auto 18px;color:var(--muted);font-size:14px;line-height:1.7}.hint,.privacy{font-size:12px!important}.primary{width:100%;min-height:46px;padding:0 18px;color:#fff;background:var(--blue-dark);border:1px solid var(--blue-dark);border-radius:9px;font-size:15px;font-weight:650;cursor:pointer}.primary:hover{background:var(--blue)}.privacy{margin:16px auto 0!important}@media(max-width:520px){.auth-header{padding:0 14px}.wordmark{font-size:15px}.theme-switch{padding:2px}.theme-switch button{padding:5px 7px;font-size:11px}.auth-stage{place-items:start center;padding:24px 14px 32px}.card{padding:24px 20px}}'
        . '</style></head><body><header class="auth-header"><strong class="wordmark">白云网络面板</strong><div class="theme-switch" role="group" aria-label="外观模式"><button type="button" data-theme-option="light" aria-pressed="false">明亮</button><button type="button" data-theme-option="dark" aria-pressed="false">黑暗</button></div></header><div class="auth-stage"><main class="card">' . $body . '</main></div><script nonce="' . auth_escape($nonce) . '">'
        . '(function(){var f=document.getElementById("qrAuthorizeForm");if(!f)return;var b=document.getElementById("qrAuthorizeButton"),i=document.getElementById("qrMobileIcon"),t=document.getElementById("qrMobileTitle"),m=document.getElementById("qrMobileMessage"),h=document.getElementById("qrMobileHint"),p=document.getElementById("qrMobilePrivacy"),timer=0,busy=false,done=false;function view(status){if(status==="success"){done=true;clearTimeout(timer);i.className="status-icon success";i.textContent="✓";t.textContent="登录成功";m.textContent="电脑端已经自动登录，现在可以关闭这个页面。";h.hidden=true;f.hidden=true;p.textContent="本次授权已完成，QQ 授权令牌不会保存在本站。";return}if(status==="failed"||status==="expired"||status==="cancelled"){done=true;clearTimeout(timer);i.className="status-icon error";i.textContent="!";t.textContent=status==="expired"?"二维码已失效":"登录未完成";m.textContent=status==="expired"?"请返回电脑刷新二维码后重新扫描。":"本次授权未完成，请返回电脑刷新二维码后重试。";h.hidden=true;f.hidden=true;return}if(status==="authorizing"){t.textContent="正在完成 QQ 登录";m.textContent="授权结果处理中，请稍候；完成后电脑端会自动登录。";b.disabled=true;b.textContent="QQ 授权处理中…"}}async function poll(){if(done||busy)return;busy=true;try{var q=new URLSearchParams(new FormData(f));var r=await fetch("auth.php?action=qr_mobile_status",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8","Accept":"application/json"},body:q.toString(),cache:"no-store"});var d=await r.json();view(d.status||"failed")}catch(e){}finally{busy=false;if(!done)timer=setTimeout(poll,1200)}}f.addEventListener("submit",function(){b.disabled=true;b.textContent="正在打开 QQ…";t.textContent="正在前往 QQ 授权"});window.addEventListener("pageshow",function(){clearTimeout(timer);poll()});document.addEventListener("visibilitychange",function(){if(!document.hidden){clearTimeout(timer);poll()}});poll()})();'
        . '</script></body></html>';
    exit;
}

function auth_escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function auth_finish(bool $popup, bool $success, string $message)
{
    if ($popup) {
        header('Content-Type: text/html; charset=utf-8');
        header("Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'");
        $payload = json_encode([
            'type' => 'network-panel-auth',
            'success' => $success,
            'message' => $message,
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $title = $success ? '登录成功' : '登录未完成';
        echo '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'
            . auth_escape($title)
            . '</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:Arial,"Microsoft YaHei",sans-serif;background:#f5f7fa;color:#303133}.card{padding:32px;text-align:center}.card h1{font-size:24px}.msg{color:#606266;font-size:15px}</style></head><body><div class="card"><h1>'
            . auth_escape($title) . '</h1><p class="msg">'
            . auth_escape($message)
            . '</p></div><script>if(window.opener){window.opener.postMessage(' . $payload . ',location.origin);setTimeout(function(){window.close()},450)}else{location.replace("/?login=' . ($success ? 'success' : 'error') . '")}</script></body></html>';
        exit;
    }
    header('Location: /?login=' . ($success ? 'success' : 'error'), true, 303);
    exit;
}
