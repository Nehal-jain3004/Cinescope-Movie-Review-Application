<?php
require_once __DIR__ . '/../reviews_lib.php';
const ADMIN_PAGE = 15;

return [
    'GET stats' => function () {
        require_admin();
        $recent = q('SELECT * FROM users ORDER BY created_at DESC, id DESC LIMIT 5')->fetchAll();
        json_out([
            'users' => (int)q('SELECT COUNT(*) FROM users')->fetchColumn(),
            'reviews' => (int)q('SELECT COUNT(*) FROM reviews')->fetchColumn(),
            'moviesReviewed' => (int)q('SELECT COUNT(DISTINCT movie_id) FROM reviews')->fetchColumn(),
            'recentUsers' => array_map('public_user', $recent),
        ]);
    },

    'GET users' => function () {
        require_admin();
        $page = page_param();
        $s = trim((string)($_GET['search'] ?? ''));
        $where = $s !== '' ? 'WHERE u.name LIKE :s1 OR u.email LIKE :s2' : '';
        $bind = $s !== '' ? [':s1' => like($s), ':s2' => like($s)] : [];
        $total = (int)q("SELECT COUNT(*) FROM users u $where", $bind)->fetchColumn();
        $rows = q("SELECT u.*, (SELECT COUNT(*) FROM reviews r WHERE r.user_id = u.id) AS review_count FROM users u $where ORDER BY u.created_at DESC, u.id DESC LIMIT :lim OFFSET :off",
                  $bind + [':lim' => ADMIN_PAGE, ':off' => ($page - 1) * ADMIN_PAGE])->fetchAll();
        json_out(['users' => array_map(fn($r) => public_user($r) + ['reviewCount' => (int)$r['review_count']], $rows),
                  'page' => $page, 'totalPages' => max(1, (int)ceil($total / ADMIN_PAGE)), 'total' => $total]);
    },

    'POST role' => function () {
        $me = require_admin();
        $b = body();
        $id = int_field($b, 'id', 1, PHP_INT_MAX, 'id');
        if ($id === (int)$me['id']) fail("You can't change your own role", 400);
        $role = $b['role'] ?? '';
        if (!in_array($role, ['user', 'admin'], true)) fail('Invalid role', 422);
        if (q('SELECT id FROM users WHERE id = ?', [$id])->fetch() === false) fail('User not found', 404);
        q('UPDATE users SET role = ? WHERE id = ?', [$role, $id]);
        json_out(['user' => public_user(q('SELECT * FROM users WHERE id = ?', [$id])->fetch())]);
    },

    'POST delete-user' => function () {
        $me = require_admin();
        $id = int_field(body(), 'id', 1, PHP_INT_MAX, 'id');
        if ($id === (int)$me['id']) fail("You can't delete your own account here", 400);
        if (q('DELETE FROM users WHERE id = ?', [$id])->rowCount() === 0) fail('User not found', 404); // FK cascade removes reviews, likes, watchlist
        json_out(['message' => 'User and their data deleted']);
    },

    'GET reviews' => function () {
        $me = require_admin();
        $page = page_param();
        $s = trim((string)($_GET['search'] ?? ''));
        $where = $s !== '' ? 'WHERE r.movie_title LIKE :s1 OR r.review_title LIKE :s2 OR r.review_text LIKE :s3' : '';
        $bind = $s !== '' ? [':s1' => like($s), ':s2' => like($s), ':s3' => like($s)] : [];
        $total = (int)q("SELECT COUNT(*) FROM reviews r $where", $bind)->fetchColumn();
        $rows = q(REVIEW_SELECT . "$where ORDER BY r.created_at DESC, r.id DESC LIMIT :lim OFFSET :off",
                  $bind + [':me' => (int)$me['id'], ':lim' => ADMIN_PAGE, ':off' => ($page - 1) * ADMIN_PAGE])->fetchAll();
        json_out(['reviews' => array_map('format_review', $rows), 'page' => $page, 'totalPages' => max(1, (int)ceil($total / ADMIN_PAGE)), 'total' => $total]);
    },

    'POST delete-review' => function () {
        require_admin();
        $id = int_field(body(), 'id', 1, PHP_INT_MAX, 'id');
        if (q('DELETE FROM reviews WHERE id = ?', [$id])->rowCount() === 0) fail('Review not found', 404);
        json_out(['message' => 'Review removed']);
    },
];
