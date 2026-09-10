<?php

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

function net_panel_public_ip_from_header($value)
{
    $parts = preg_split('/\s*,\s*/', (string)$value);
    if (!is_array($parts)) {
        return '';
    }
    foreach ($parts as $part) {
        $ip = trim($part, " \t\n\r\0\x0B[]");
        if ($ip !== '' && filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return $ip;
        }
    }
    return '';
}

$headerKeys = array(
    'HTTP_EO_CONNECTING_IP',
    'HTTP_CF_CONNECTING_IP',
    'HTTP_ALI_CDN_REAL_IP',
    'HTTP_CDN_REAL_IP',
    'HTTP_X_FORWARDED_FOR',
    'HTTP_X_REAL_IP',
    'REMOTE_ADDR',
);

$ip = '';
foreach ($headerKeys as $key) {
    if (!isset($_SERVER[$key])) {
        continue;
    }
    $ip = net_panel_public_ip_from_header($_SERVER[$key]);
    if ($ip !== '') {
        break;
    }
}

if ($ip === '') {
    http_response_code(503);
    echo json_encode(array('ok' => false), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

echo json_encode(array('ok' => true, 'ip' => $ip), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
