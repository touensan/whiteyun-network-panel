<?php
declare(strict_types=1);

define('NET_PANEL_INTERNAL', true);
require __DIR__ . DIRECTORY_SEPARATOR . 'private' . DIRECTORY_SEPARATOR . 'bootstrap.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($method !== 'GET') {
    net_panel_json(405, ['success' => false, 'message' => 'Method not allowed']);
}

try {
    $metric = (string)($_GET['metric'] ?? 'total');
    $period = (string)($_GET['period'] ?? 'day');
    $previous = isset($_GET['previous']) && $_GET['previous'] === '1';
    $page = max(1, (int)($_GET['page'] ?? 1));
    $pageSize = (int)($_GET['pageSize'] ?? 10);
    $startDate = trim((string)($_GET['startDate'] ?? ''));
    $endDate = trim((string)($_GET['endDate'] ?? ''));
    $currentUserId = net_panel_current_user_id(false);
    $leaderboard = net_panel_leaderboard(
        $metric,
        $period,
        $previous,
        $currentUserId,
        $page,
        $pageSize,
        $startDate,
        $endDate
    );
    net_panel_json(200, ['success' => true] + $leaderboard);
} catch (InvalidArgumentException $error) {
    net_panel_json(400, ['success' => false, 'message' => '日期格式无效']);
} catch (Throwable $error) {
    error_log('Network panel ranking error: ' . get_class($error) . ' - ' . $error->getMessage());
    net_panel_json(500, ['success' => false, 'message' => '排行榜暂不可用']);
}
