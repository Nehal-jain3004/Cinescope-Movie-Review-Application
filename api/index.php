<?php
declare(strict_types=1);
require __DIR__ . '/../includes/bootstrap.php';

try {
    $route  = trim((string)($_GET['r'] ?? ''), '/');
    $method = $_SERVER['REQUEST_METHOD'];

    if ($route === 'health') {
        $dbOk = true;
        try { db()->query('SELECT 1'); } catch (Throwable $e) { $dbOk = false; }
        json_out(['status' => $dbOk ? 'ok' : 'degraded', 'database' => $dbOk, 'time' => gmdate('c')], $dbOk ? 200 : 503);
    }

    if ($method !== 'GET') check_csrf();

    $parts  = explode('/', $route, 2);
    $group  = $parts[0];
    $action = $parts[1] ?? '';
    if (!in_array($group, ['auth', 'movies', 'reviews', 'watchlist', 'user', 'admin'], true)) fail('Route not found', 404);

    $handlers = require __DIR__ . '/../includes/routes/' . $group . '.php';
    $key = $method . ' ' . $action;
    if (!isset($handlers[$key])) fail('Route not found', 404);
    $handlers[$key]();
} catch (PDOException $e) {
    error_log('CineScope DB error: ' . $e->getMessage());
    if ($e->getCode() === '23000') fail('That already exists', 409);
    fail(cfg('DEBUG', false) ? $e->getMessage() : 'Database error', 500);
} catch (Throwable $e) {
    error_log('CineScope error: ' . $e->getMessage());
    fail(cfg('DEBUG', false) ? $e->getMessage() : 'Something went wrong', 500);
}
