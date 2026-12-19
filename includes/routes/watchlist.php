<?php
function format_item(array $w): array {
    return ['id' => (int)$w['id'], 'movieId' => (int)$w['movie_id'], 'movieTitle' => $w['movie_title'], 'posterPath' => $w['poster_path'], 'watched' => (bool)$w['watched'], 'addedAt' => $w['added_at']];
}
function find_item(int $uid, int $movieId): ?array {
    $w = q('SELECT * FROM watchlist WHERE user_id = ? AND movie_id = ?', [$uid, $movieId])->fetch();
    return $w ?: null;
}

return [
    'GET list' => function () {
        $u = require_login();
        $sql = 'SELECT * FROM watchlist WHERE user_id = ?';
        if (($_GET['watched'] ?? '') === 'true') $sql .= ' AND watched = 1';
        if (($_GET['watched'] ?? '') === 'false') $sql .= ' AND watched = 0';
        $rows = q($sql . ' ORDER BY added_at DESC, id DESC', [(int)$u['id']])->fetchAll();
        json_out(['items' => array_map('format_item', $rows)]);
    },

    'POST add' => function () {
        $u = require_login();
        $movieId = int_field(body(), 'movieId', 1, 99999999, 'movieId');
        if (!find_item((int)$u['id'], $movieId)) {
            $m = movie_meta($movieId);
            q('INSERT IGNORE INTO watchlist (user_id, movie_id, movie_title, poster_path) VALUES (?,?,?,?)', [(int)$u['id'], $movieId, $m['title'], $m['poster']]);
        }
        json_out(['item' => format_item(find_item((int)$u['id'], $movieId))], 201);
    },

    'POST watched' => function () {
        $u = require_login();
        $b = body();
        $movieId = int_field($b, 'movieId', 1, 99999999, 'movieId');
        if (!isset($b['watched']) || !is_bool($b['watched'])) fail('watched must be true or false', 422);
        if (!find_item((int)$u['id'], $movieId)) fail('Movie is not in your watchlist', 404);
        q('UPDATE watchlist SET watched = ? WHERE user_id = ? AND movie_id = ?', [$b['watched'] ? 1 : 0, (int)$u['id'], $movieId]);
        json_out(['item' => format_item(find_item((int)$u['id'], $movieId))]);
    },

    'POST remove' => function () {
        $u = require_login();
        $movieId = int_field(body(), 'movieId', 1, 99999999, 'movieId');
        if (q('DELETE FROM watchlist WHERE user_id = ? AND movie_id = ?', [(int)$u['id'], $movieId])->rowCount() === 0) fail('Movie is not in your watchlist', 404);
        json_out(['message' => 'Removed from watchlist']);
    },
];
