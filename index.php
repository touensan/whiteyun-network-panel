<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-store');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$dataFile = __DIR__ . DIRECTORY_SEPARATOR . 'stats.json';

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($method === 'GET') {
    echo json_encode([
        'success' => true,
        'service' => 'network-panel',
        'timestamp' => time(),
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

if ($method !== 'POST') {
    respond(405, ['success' => false, 'message' => 'Method not allowed']);
}

try {
    $input = file_get_contents('php://input');
    if ($input === false || $input === '' || strlen($input) > 16384) {
        throw new InvalidArgumentException('Invalid request body');
    }

    $data = json_decode($input, true, 16);
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new InvalidArgumentException('Invalid JSON');
    }
    if (!is_array($data)) {
        throw new InvalidArgumentException('JSON object required');
    }

    $clientId = (string)($data['clientId'] ?? '');
    if (!preg_match('/^[a-zA-Z0-9-]{8,80}$/', $clientId)) {
        throw new InvalidArgumentException('Invalid clientId');
    }

    $totalBytes = validatedNumber($data, 'totalBytes', 0, 1.0e18);
    $bandwidth = validatedNumber($data, 'bandwidth', 0, 1000000);
    $avgSpeed = validatedNumber($data, 'avgSpeed', 0, 125000);
    $handle = fopen($dataFile, 'c+');
    if ($handle === false) {
        throw new RuntimeException('Unable to open statistics store');
    }

    try {
        if (!flock($handle, LOCK_EX)) {
            throw new RuntimeException('Unable to lock statistics store');
        }
        rewind($handle);
        $existing = stream_get_contents($handle);
        $stats = [];
        if (is_string($existing) && trim($existing) !== '') {
            $decoded = json_decode($existing, true);
            if (is_array($decoded)) {
                $stats = $decoded;
            }
        }

        $now = time();
        $stats[$clientId] = [
            'total' => $totalBytes,
            'bandwidth' => $bandwidth,
            'avgSpeed' => $avgSpeed,
            'timestamp' => $now,
        ];

        $encoded = json_encode($stats, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if ($encoded === false) {
            throw new RuntimeException('Unable to encode statistics store');
        }
        rewind($handle);
        if (!ftruncate($handle, 0) || fwrite($handle, $encoded) === false || !fflush($handle)) {
            throw new RuntimeException('Unable to write statistics store');
        }
        flock($handle, LOCK_UN);
    } finally {
        fclose($handle);
    }

    $rankingSynced = false;
    try {
        define('NET_PANEL_INTERNAL', true);
        require_once __DIR__ . DIRECTORY_SEPARATOR . 'private' . DIRECTORY_SEPARATOR . 'bootstrap.php';
        $userId = net_panel_current_user_id(false);
        $usageOwnerId = net_panel_usage_owner_id($userId, $clientId);
        $onlineSeconds = optionalNumber($data, 'onlineSeconds', 0, 315360000, 0);
        $averageMbps = optionalNumber(
            $data,
            'avgSpeedMbps',
            0,
            1000000,
            $avgSpeed * 8 * (1024 ** 2) / 1000000
        );
        $threads = optionalNumber($data, 'threads', 0, 64, 0);
        $speedLimit = optionalNumber($data, 'speedLimit', 0, 1000000, 0);
        $downloadFailures = optionalNumber($data, 'downloadFailures', 0, 1000000, 0);
        net_panel_record_usage($usageOwnerId, $clientId, [
            'totalBytes' => $totalBytes,
            'onlineSeconds' => $onlineSeconds,
            'avgSpeedMbps' => $averageMbps,
            'bandwidth' => $bandwidth,
            'operator' => is_string($data['operator'] ?? null) ? $data['operator'] : '',
            'location' => is_string($data['location'] ?? null) ? $data['location'] : '',
            'countryCode' => is_string($data['countryCode'] ?? null) ? $data['countryCode'] : '',
            'nodeId' => is_string($data['nodeId'] ?? null) ? $data['nodeId'] : '',
            'threads' => $threads,
            'speedLimit' => $speedLimit,
            'downloadFailures' => $downloadFailures,
        ]);
        $rankingSynced = $usageOwnerId > 0;
    } catch (Throwable $rankingError) {
        error_log('Network panel ranking sync error: ' . get_class($rankingError));
    }

    respond(200, [
        'success' => true,
        'message' => 'Statistics saved',
        'rankingSynced' => $rankingSynced,
    ]);
} catch (InvalidArgumentException $error) {
    respond(400, ['success' => false, 'message' => $error->getMessage()]);
} catch (Throwable $error) {
    error_log('Network panel stats error: ' . $error->getMessage());
    respond(500, ['success' => false, 'message' => 'Statistics service unavailable']);
}

function validatedNumber(array $data, string $key, float $minimum, float $maximum): float
{
    if (!array_key_exists($key, $data) || !is_numeric($data[$key])) {
        throw new InvalidArgumentException('Invalid ' . $key);
    }
    $value = (float)$data[$key];
    if (!is_finite($value) || $value < $minimum || $value > $maximum) {
        throw new InvalidArgumentException('Out-of-range ' . $key);
    }
    return $value;
}

function optionalNumber(array $data, string $key, float $minimum, float $maximum, float $fallback): float
{
    if (!array_key_exists($key, $data)) {
        return $fallback;
    }
    if (!is_numeric($data[$key])) {
        throw new InvalidArgumentException('Invalid ' . $key);
    }
    $value = (float)$data[$key];
    if (!is_finite($value) || $value < $minimum || $value > $maximum) {
        throw new InvalidArgumentException('Out-of-range ' . $key);
    }
    return $value;
}

function respond(int $status, array $payload)
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
