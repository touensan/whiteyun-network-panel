<?php
declare(strict_types=1);

define('NET_PANEL_INTERNAL', true);
require dirname(__DIR__) . '/private/bootstrap.php';
require dirname(__DIR__) . '/private/admin.php';

net_panel_start_session();
header('Cache-Control: no-store, private');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header("Content-Security-Policy: default-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' https://qlogo.cn https://*.qlogo.cn https://qpic.cn https://*.qpic.cn; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");

function admin_h($value): string { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); }
function admin_bytes(float $bytes): string
{
    if ($bytes >= 1099511627776) return number_format($bytes / 1099511627776, 2) . ' TB';
    if ($bytes >= 1073741824) return number_format($bytes / 1073741824, 2) . ' GB';
    if ($bytes >= 1048576) return number_format($bytes / 1048576, 2) . ' MB';
    return number_format($bytes / 1024, 2) . ' KB';
}
function admin_time($timestamp): string
{
    $timestamp = (int)$timestamp;
    return $timestamp > 0 ? date('Y-m-d H:i', $timestamp) : '—';
}
function admin_password_identity(): ?array
{
    $identity = net_panel_admin_identity();
    return is_array($identity) && ($identity['auth_type'] ?? '') === 'password' ? $identity : null;
}

$adminDb = net_panel_admin_db();
$loginError = '';
$passwordError = '';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    net_panel_admin_require_post();
    $action = (string)($_POST['action'] ?? '');
    if ($action === 'login') {
        $login = net_panel_admin_password_login(
            (string)($_POST['username'] ?? ''),
            (string)($_POST['credential'] ?? '')
        );
        if (!empty($login['success'])) {
            $admin = admin_password_identity();
            if (is_array($admin)) {
                net_panel_admin_audit($admin, 'password_login', 'admin', (string)$admin['id']);
            }
            header('Location: ./', true, 303);
            exit;
        }
        $loginError = !empty($login['locked'])
            ? '登录尝试过多，请 15 分钟后重试。'
            : '用户名或密码错误。';
    } else {
        $admin = admin_password_identity();
        if (!is_array($admin)) {
            net_panel_admin_not_found();
        }
        if ($action === 'logout') {
            net_panel_admin_audit($admin, 'password_logout', 'admin', (string)$admin['id']);
            net_panel_admin_password_logout();
            header('Location: ./', true, 303);
            exit;
        }
        if ($action === 'change_password') {
            $newPassword = (string)($_POST['credential_new'] ?? '');
            $confirmation = (string)($_POST['credential_confirm'] ?? '');
            if ($newPassword !== $confirmation) {
                $passwordError = '两次输入的新密码不一致。';
            } elseif (!net_panel_admin_change_password($admin, (string)($_POST['credential_current'] ?? ''), $newPassword)) {
                $passwordError = '当前密码不正确，或新密码少于 8 位。';
            } else {
                $admin = admin_password_identity();
                if (is_array($admin)) {
                    net_panel_admin_audit($admin, 'change_password', 'admin', (string)$admin['id']);
                }
                header('Location: ./?password_changed=1', true, 303);
                exit;
            }
        } elseif (in_array($action, ['toggle_rank', 'grant_admin', 'revoke_admin'], true)) {
            $targetUserId = max(0, (int)($_POST['user_id'] ?? 0));
            $sqlite = net_panel_db();
            if ($action === 'toggle_rank' && $targetUserId > 0) {
                $update = $sqlite->prepare('UPDATE users SET rank_enabled = CASE WHEN rank_enabled = 1 THEN 0 ELSE 1 END WHERE id = :id');
                $update->execute([':id' => $targetUserId]);
                net_panel_admin_audit($admin, 'toggle_rank', 'user', (string)$targetUserId);
            } elseif ($action === 'grant_admin' && $targetUserId > 0 && $admin['role'] === 'owner') {
                if (net_panel_admin_grant_user($targetUserId, 'admin', (string)$admin['social_key'])) {
                    net_panel_admin_audit($admin, 'grant_admin', 'user', (string)$targetUserId);
                }
            } elseif ($action === 'revoke_admin' && $targetUserId > 0 && $admin['role'] === 'owner') {
                $targetKey = net_panel_admin_user_key($targetUserId);
                if ($targetKey !== '') {
                    $update = $adminDb->prepare('UPDATE admin_users SET status = 0 WHERE social_key = :social_key AND role <> :owner_role');
                    $update->execute([':social_key' => $targetKey, ':owner_role' => 'owner']);
                    net_panel_admin_audit($admin, 'revoke_admin', 'user', (string)$targetUserId);
                }
            }
            header('Location: ./?updated=1', true, 303);
            exit;
        }
    }
}

$admin = admin_password_identity();
if (!is_array($admin)):
?>
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex,nofollow,noarchive">
  <title>白云管理台登录</title>
  <link rel="stylesheet" href="../assets/remixicon.css">
  <link rel="stylesheet" href="admin.css?v=20260824-2">
</head>
<body class="admin-login-page">
  <main class="login-shell">
    <section class="login-panel" aria-labelledby="login-title">
      <div class="login-brand"><span><i class="ri-cloud-line"></i></span><div><strong>白云管理台</strong><small>NETWORK ADMIN</small></div></div>
      <div class="login-heading"><span>ADMIN ACCESS</span><h1 id="login-title">管理员登录</h1><p>管理员后台与用户中心相互独立，请使用管理账户进入。</p></div>
      <?php if ($loginError !== ''): ?><div class="login-error" role="alert"><i class="ri-error-warning-line"></i><?= admin_h($loginError) ?></div><?php endif; ?>
      <form class="login-form" method="post" autocomplete="on">
        <input type="hidden" name="csrf_token" value="<?= admin_h(net_panel_csrf_token()) ?>">
        <input type="hidden" name="action" value="login">
        <label><span>用户名</span><div><i class="ri-user-line"></i><input name="username" value="admin" autocomplete="username" required maxlength="64"></div></label>
        <label><span>密码</span><div><i class="ri-lock-password-line"></i><input type="password" name="credential" autocomplete="current-password" required minlength="8"></div></label>
        <button type="submit"><span>进入管理台</span><i class="ri-arrow-right-line"></i></button>
      </form>
      <a class="login-back" href="../"><i class="ri-arrow-left-line"></i>返回白云网络面板</a>
    </section>
    <p class="login-foot"><i class="ri-shield-check-line"></i>受会话保护与登录频率限制</p>
  </main>
</body>
</html>
<?php
exit;
endif;

$sqlite = net_panel_db();
$now = time();
list($dayStart, $dayEnd) = net_panel_period_bounds('day', false);
$counts = [
    'users' => (int)$sqlite->query("SELECT COUNT(*) FROM users WHERE provider = 'qq'")->fetchColumn(),
    'guests' => (int)$sqlite->query("SELECT COUNT(*) FROM users WHERE provider = 'guest'")->fetchColumn(),
    'devices' => (int)$sqlite->query('SELECT COUNT(*) FROM usage_devices')->fetchColumn(),
    'pending' => (int)$sqlite->query("SELECT COUNT(*) FROM qr_login_tickets WHERE status IN ('issued','opened','authorizing','exchanging','authorized')")->fetchColumn(),
];
$todayStatement = $sqlite->prepare('SELECT COALESCE(SUM(bytes_delta), 0) FROM usage_hourly WHERE bucket_start >= :start AND bucket_start < :end');
$todayStatement->execute([':start' => $dayStart, ':end' => $dayEnd]);
$todayBytes = (float)$todayStatement->fetchColumn();
$users = $sqlite->query(
    'SELECT u.id, u.provider, u.nickname, u.rank_enabled, u.created_at, u.last_login_at,
            COALESCE((SELECT SUM(h.bytes_delta) FROM usage_hourly h WHERE h.user_id = u.id), 0) AS total_bytes,
            (SELECT COUNT(*) FROM usage_devices d WHERE d.user_id = u.id) AS device_count,
            COALESCE((SELECT MAX(d.last_seen) FROM usage_devices d WHERE d.user_id = u.id), 0) AS last_seen
     FROM users u ORDER BY total_bytes DESC, u.id ASC LIMIT 50'
)->fetchAll();
$adminRows = $adminDb->query('SELECT social_key, role, status, created_at, last_access_at FROM admin_users ORDER BY role DESC, id ASC')->fetchAll();
$adminByKey = [];
foreach ($adminRows as $row) $adminByKey[(string)$row['social_key']] = $row;
$auditRows = $adminDb->query('SELECT action_name, target_type, target_ref, created_at FROM admin_audit_logs ORDER BY id DESC LIMIT 20')->fetchAll();
?>
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex,nofollow,noarchive">
  <title>白云管理台</title>
  <link rel="stylesheet" href="../assets/remixicon.css">
  <link rel="stylesheet" href="admin.css?v=20260824-2">
</head>
<body>
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <div class="admin-brand"><span><i class="ri-cloud-line"></i></span><div><strong>白云管理台</strong><small>Network Control</small></div></div>
      <nav aria-label="管理导航">
        <a href="#overview" class="is-active"><i class="ri-dashboard-line"></i>总览</a>
        <a href="#users"><i class="ri-user-settings-line"></i>用户与排行</a>
        <a href="#admins"><i class="ri-shield-user-line"></i>管理员</a>
        <a href="#security"><i class="ri-lock-password-line"></i>账户安全</a>
        <a href="#audit"><i class="ri-file-list-3-line"></i>审计日志</a>
      </nav>
      <a class="back-link" href="../"><i class="ri-arrow-left-line"></i>返回用户前台</a>
    </aside>
    <main class="admin-main">
      <header class="admin-topbar">
        <div><p>管理员后台</p><h1>运行与用户管理</h1></div>
        <div class="topbar-actions">
          <div class="admin-profile"><span><?= admin_h(mb_substr((string)$admin['nickname'], 0, 1, 'UTF-8')) ?></span><div><strong><?= admin_h($admin['nickname']) ?></strong><small><?= admin_h($admin['role'] === 'owner' ? '所有者' : '管理员') ?></small></div></div>
          <form class="logout-form" method="post"><input type="hidden" name="csrf_token" value="<?= admin_h(net_panel_csrf_token()) ?>"><input type="hidden" name="action" value="logout"><button type="submit"><i class="ri-logout-box-r-line"></i><span>退出</span></button></form>
        </div>
      </header>

      <?php if (isset($_GET['updated'])): ?><div class="admin-notice"><i class="ri-checkbox-circle-line"></i>设置已保存，并写入审计日志。</div><?php endif; ?>
      <?php if (isset($_GET['password_changed'])): ?><div class="admin-notice"><i class="ri-shield-check-line"></i>管理密码已更新，其他旧会话将自动失效。</div><?php endif; ?>

      <section id="overview" class="section-block">
        <div class="section-heading"><div><span>OVERVIEW</span><h2>站点总览</h2></div><small>数据更新时间 <?= admin_h(date('H:i:s', $now)) ?></small></div>
        <div class="metric-cards">
          <article><i class="ri-user-smile-line"></i><div><small>QQ 用户</small><strong><?= $counts['users'] ?></strong></div></article>
          <article><i class="ri-user-shared-line"></i><div><small>游客身份</small><strong><?= $counts['guests'] ?></strong></div></article>
          <article><i class="ri-database-2-line"></i><div><small>今日流量</small><strong><?= admin_h(admin_bytes($todayBytes)) ?></strong></div></article>
          <article><i class="ri-qr-scan-2-line"></i><div><small>进行中票据</small><strong><?= $counts['pending'] ?></strong></div></article>
        </div>
      </section>

      <section id="users" class="section-block admin-card">
        <div class="section-heading"><div><span>USERS</span><h2>用户与排行榜</h2></div><small><?= $counts['devices'] ?> 台设备</small></div>
        <div class="user-list">
          <div class="user-row user-head"><span>用户</span><span>累计流量</span><span>设备 / 最近同步</span><span>权限</span><span>操作</span></div>
          <?php foreach ($users as $user): $userKey = net_panel_admin_user_key((int)$user['id']); $adminRow = $userKey !== '' && isset($adminByKey[$userKey]) && (int)$adminByKey[$userKey]['status'] === 1 ? $adminByKey[$userKey] : null; ?>
          <div class="user-row">
            <span class="user-name"><b><?= admin_h($user['nickname']) ?></b><small><?= admin_h($user['provider'] === 'qq' ? 'QQ 用户' : '游客') ?> · #<?= (int)$user['id'] ?></small></span>
            <span><b><?= admin_h(admin_bytes((float)$user['total_bytes'])) ?></b><small><?= (int)$user['rank_enabled'] === 1 ? '公开排行中' : '已隐藏排行' ?></small></span>
            <span><b><?= (int)$user['device_count'] ?> 台</b><small><?= admin_h(admin_time($user['last_seen'])) ?></small></span>
            <span><em class="role-badge <?= $adminRow ? 'is-admin' : '' ?>"><?= $adminRow ? admin_h($adminRow['role'] === 'owner' ? '所有者' : '管理员') : '普通用户' ?></em></span>
            <span class="row-actions">
              <form method="post"><input type="hidden" name="csrf_token" value="<?= admin_h(net_panel_csrf_token()) ?>"><input type="hidden" name="action" value="toggle_rank"><input type="hidden" name="user_id" value="<?= (int)$user['id'] ?>"><button type="submit"><?= (int)$user['rank_enabled'] === 1 ? '隐藏排行' : '恢复排行' ?></button></form>
              <?php if ($admin['role'] === 'owner' && $user['provider'] === 'qq' && !$adminRow): ?><form method="post"><input type="hidden" name="csrf_token" value="<?= admin_h(net_panel_csrf_token()) ?>"><input type="hidden" name="action" value="grant_admin"><input type="hidden" name="user_id" value="<?= (int)$user['id'] ?>"><button type="submit" class="primary">设为管理员</button></form><?php elseif ($admin['role'] === 'owner' && $adminRow && $adminRow['role'] !== 'owner'): ?><form method="post"><input type="hidden" name="csrf_token" value="<?= admin_h(net_panel_csrf_token()) ?>"><input type="hidden" name="action" value="revoke_admin"><input type="hidden" name="user_id" value="<?= (int)$user['id'] ?>"><button type="submit" class="danger">撤销管理员</button></form><?php endif; ?>
            </span>
          </div>
          <?php endforeach; ?>
        </div>
      </section>

      <div class="admin-grid">
        <section id="admins" class="section-block admin-card">
          <div class="section-heading"><div><span>ACCESS</span><h2>管理员账户</h2></div></div>
          <div class="compact-list">
            <div><span><i class="ri-key-2-line"></i><b><?= admin_h($admin['nickname']) ?></b><small>独立管理账户 · 当前会话</small></span><em class="online">已登录</em></div>
            <?php foreach ($adminRows as $row): ?><div><span><i class="ri-shield-check-line"></i><b><?= admin_h($row['role'] === 'owner' ? 'QQ 所有者' : 'QQ 管理员') ?></b><small><?= admin_h(net_panel_admin_mask_key((string)$row['social_key'])) ?></small></span><em class="<?= (int)$row['status'] === 1 ? 'online' : '' ?>"><?= (int)$row['status'] === 1 ? '启用' : '停用' ?></em></div><?php endforeach; ?>
          </div>
        </section>
        <section id="security" class="section-block admin-card">
          <div class="section-heading"><div><span>SECURITY</span><h2>修改管理密码</h2></div></div>
          <?php if ($passwordError !== ''): ?><div class="form-error" role="alert"><?= admin_h($passwordError) ?></div><?php endif; ?>
          <form class="security-form" method="post">
            <input type="hidden" name="csrf_token" value="<?= admin_h(net_panel_csrf_token()) ?>"><input type="hidden" name="action" value="change_password">
            <label><span>当前密码</span><input type="password" name="credential_current" autocomplete="current-password" required></label>
            <label><span>新密码</span><input type="password" name="credential_new" autocomplete="new-password" minlength="8" required></label>
            <label><span>确认新密码</span><input type="password" name="credential_confirm" autocomplete="new-password" minlength="8" required></label>
            <button type="submit">更新密码</button>
          </form>
        </section>
      </div>
      <section id="audit" class="section-block admin-card">
        <div class="section-heading"><div><span>AUDIT</span><h2>最近操作</h2></div></div>
        <div class="compact-list audit-list">
          <?php if (!$auditRows): ?><p class="empty-state">暂无管理操作</p><?php endif; ?>
          <?php foreach ($auditRows as $row): ?><div><span><i class="ri-history-line"></i><b><?= admin_h($row['action_name']) ?></b><small><?= admin_h($row['target_type'] . ' ' . $row['target_ref']) ?></small></span><time><?= admin_h(admin_time($row['created_at'])) ?></time></div><?php endforeach; ?>
        </div>
      </section>
    </main>
  </div>
</body>
</html>
