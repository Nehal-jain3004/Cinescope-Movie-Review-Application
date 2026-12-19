<?php
declare(strict_types=1);

// ---------- config ----------
// Uses includes/config.php when present (local/shared hosting); otherwise falls back to
// environment variables (Render/Docker): DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS,
// DB_SSL, TMDB_API_KEY, ADMIN_EMAIL, DEBUG.
$configFile = __DIR__ . '/config.php';
if (is_file($configFile)) {
    $CONFIG = require $configFile;
} elseif (getenv('DB_HOST') !== false && getenv('DB_NAME') !== false) {
    $CONFIG = [
        'DB_HOST' => getenv('DB_HOST'),
        'DB_PORT' => (int)(getenv('DB_PORT') ?: 3306),
        'DB_NAME' => getenv('DB_NAME'),
        'DB_USER' => getenv('DB_USER') ?: '',
        'DB_PASS' => getenv('DB_PASS') ?: '',
        'DB_SSL' => in_array(strtolower((string)getenv('DB_SSL')), ['1', 'true', 'yes'], true),
        'TMDB_API_KEY' => getenv('TMDB_API_KEY') ?: '',
        'ADMIN_EMAIL' => getenv('ADMIN_EMAIL') ?: '',
        'DEBUG' => in_array(strtolower((string)getenv('DEBUG')), ['1', 'true', 'yes'], true),
    ];
} else {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['message' => 'Server not configured: create includes/config.php or set the DB_* environment variables']);
    exit;
}
function cfg(string $key, $default = null) { global $CONFIG; return $CONFIG[$key] ?? $default; }

ini_set('display_errors', cfg('DEBUG', false) ? '1' : '0');
error_reporting(E_ALL);

// ---------- session ----------
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('cinescope');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => $https]);
session_start();
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));

// ---------- output helpers ----------
function json_out($data, int $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR);
    exit;
}
function fail(string $message, int $code = 400) { json_out(['message' => $message], $code); }

// ---------- request helpers ----------
function body(): array {
    static $b = null;
    if ($b === null) {
        $raw = file_get_contents('php://input');
        $b = $raw ? (json_decode($raw, true) ?: []) : [];
        if (!is_array($b)) $b = [];
    }
    return $b;
}
function check_csrf(): void {
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($sent) || !hash_equals($_SESSION['csrf'], $sent)) fail('Security token invalid. Refresh the page and try again.', 403);
}
function text_field(array $src, string $key, int $min, int $max, string $label): string {
    $v = isset($src[$key]) && is_string($src[$key]) ? trim($src[$key]) : '';
    $len = mb_strlen($v);
    if ($len < $min || $len > $max) fail("$label must be between $min and $max characters", 422);
    return $v;
}
function int_field(array $src, string $key, int $min, int $max, string $label): int {
    $v = $src[$key] ?? null;
    if (is_string($v) && ctype_digit($v)) $v = (int)$v;
    if (!is_int($v) || $v < $min || $v > $max) fail("$label must be a number between $min and $max", 422);
    return $v;
}
function page_param(): int { return max(1, min(500, (int)($_GET['page'] ?? 1))); }

// ---------- database ----------
function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', cfg('DB_HOST', 'localhost'), (int)cfg('DB_PORT', 3306), cfg('DB_NAME'));
        $opts = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        if (cfg('DB_SSL', false)) { // cloud MySQL (TiDB, Aiven) requires TLS
            $opts[PDO::MYSQL_ATTR_SSL_CA] = '/etc/ssl/certs/ca-certificates.crt';
            $opts[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = false;
        }
        $pdo = new PDO($dsn, cfg('DB_USER'), cfg('DB_PASS'), $opts);
    }
    return $pdo;
}
/** Prepared-statement helper. Params may be positional or named (':name'); ints bind as ints. */
function q(string $sql, array $params = []): PDOStatement {
    $st = db()->prepare($sql);
    foreach ($params as $k => $v) {
        $type = is_int($v) ? PDO::PARAM_INT : (is_bool($v) ? PDO::PARAM_BOOL : (is_null($v) ? PDO::PARAM_NULL : PDO::PARAM_STR));
        $st->bindValue(is_int($k) ? $k + 1 : $k, $v, $type);
    }
    $st->execute();
    return $st;
}
function like(string $s): string { return '%' . addcslashes($s, '%_\\') . '%'; }

// ---------- auth ----------
function current_user(): ?array {
    static $u = false;
    if ($u === false) {
        $u = null;
        if (!empty($_SESSION['uid'])) {
            $row = q('SELECT * FROM users WHERE id = ?', [(int)$_SESSION['uid']])->fetch();
            if ($row) $u = $row; else unset($_SESSION['uid']);
        }
    }
    return $u;
}
function require_login(): array { $u = current_user(); if (!$u) fail('Please log in to continue', 401); return $u; }
function require_admin(): array { $u = require_login(); if ($u['role'] !== 'admin') fail('Admin access required', 403); return $u; }
function public_user(array $u): array {
    return ['id' => (int)$u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'], 'avatar' => $u['avatar'], 'createdAt' => $u['created_at']];
}
function is_admin_email(string $email): bool {
    $a = strtolower(trim((string)cfg('ADMIN_EMAIL', '')));
    return $a !== '' && $email === $a;
}

// ---------- TMDB (server-side proxy; the key never reaches the browser) ----------
function tmdb(string $path, array $params = []): array {
    $key = (string)cfg('TMDB_API_KEY', '');
    if ($key === '') fail('TMDB_API_KEY is not configured on the server', 500);
    $params = array_filter($params, fn($v) => $v !== null && $v !== '');
    ksort($params);

    $cacheDir = __DIR__ . '/../cache';
    $file = $cacheDir . '/' . md5($path . json_encode($params)) . '.json';
    if (is_file($file) && time() - filemtime($file) < 300) {
        $cached = json_decode((string)file_get_contents($file), true);
        if (is_array($cached)) return $cached;
    }

    $headers = ['Accept: application/json'];
    if (strpos($key, 'eyJ') === 0) $headers[] = 'Authorization: Bearer ' . $key; else $params['api_key'] = $key;
    $url = rtrim((string)cfg('TMDB_BASE', 'https://api.themoviedb.org/3'), '/') . $path . '?' . http_build_query($params);

    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 12, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_HTTPHEADER => $headers]);
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($res === false) fail('Could not reach TMDB. Please try again shortly.', 502);
    if ($code === 404) fail('Movie not found', 404);
    if ($code === 401) fail('TMDB rejected the API key. Check TMDB_API_KEY.', 502);
    if ($code >= 400) fail("TMDB error ($code)", 502);
    $data = json_decode($res, true);
    if (!is_array($data)) fail('Unexpected response from TMDB', 502);

    if (!is_dir($cacheDir)) @mkdir($cacheDir, 0755, true);
    if (is_dir($cacheDir) && is_writable($cacheDir)) @file_put_contents($file, $res);
    return $data;
}
function pick_movie(array $m): array {
    $genres = $m['genre_ids'] ?? array_map(fn($g) => $g['id'], $m['genres'] ?? []);
    return [
        'id' => (int)$m['id'], 'title' => $m['title'] ?? '', 'overview' => $m['overview'] ?? '',
        'poster_path' => $m['poster_path'] ?? null, 'backdrop_path' => $m['backdrop_path'] ?? null,
        'release_date' => $m['release_date'] ?? '', 'vote_average' => $m['vote_average'] ?? 0, 'vote_count' => $m['vote_count'] ?? 0,
        'genre_ids' => array_values(array_map('intval', $genres)),
    ];
}
function paged(array $d): array {
    return ['results' => array_map('pick_movie', $d['results'] ?? []), 'page' => $d['page'] ?? 1,
            'total_pages' => min((int)($d['total_pages'] ?? 1), 500), 'total_results' => $d['total_results'] ?? 0];
}
/** Authoritative movie metadata (title/poster/date/genres) fetched from TMDB, never trusted from the browser. */
function movie_meta(int $id): array {
    $m = tmdb('/movie/' . $id);
    return ['title' => mb_substr((string)($m['title'] ?? 'Untitled'), 0, 255), 'poster' => (string)($m['poster_path'] ?? ''),
            'date' => substr((string)($m['release_date'] ?? ''), 0, 10), 'genres' => implode(',', array_map(fn($g) => (int)$g['id'], $m['genres'] ?? []))];
}
