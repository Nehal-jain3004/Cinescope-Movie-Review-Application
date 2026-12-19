<?php
require_once __DIR__ . '/../reviews_lib.php';

function review_fields(): array {
    $b = body();
    return [int_field($b, 'rating', 1, 10, 'Rating'), text_field($b, 'reviewTitle', 3, 100, 'Review title'), text_field($b, 'reviewText', 10, 2000, 'Review')];
}

return [
    'GET movie' => function () {
        $movieId = (int)($_GET['movieId'] ?? 0);
        if ($movieId <= 0) fail('Invalid movie id', 400);
        $order = ['newest' => 'r.created_at DESC, r.id DESC', 'oldest' => 'r.created_at ASC, r.id ASC', 'highest' => 'r.rating DESC, r.created_at DESC'][$_GET['sort'] ?? 'newest'] ?? 'r.created_at DESC';
        $me = current_user();
        $meId = $me ? (int)$me['id'] : 0;
        $rows = q(REVIEW_SELECT . "WHERE r.movie_id = :mid ORDER BY $order LIMIT 200", [':me' => $meId, ':mid' => $movieId])->fetchAll();
        $reviews = array_map('format_review', $rows);
        $mine = null;
        foreach ($reviews as $r) if ($meId && $r['user']['id'] === $meId) $mine = $r;
        $avg = $reviews ? round(array_sum(array_column($reviews, 'rating')) / count($reviews), 1) : null;
        json_out(['reviews' => $reviews, 'myReview' => $mine, 'stats' => ['average' => $avg, 'count' => count($reviews)]]);
    },

    'GET mine' => function () {
        $u = require_login();
        $rows = q(REVIEW_SELECT . 'WHERE r.user_id = :uid ORDER BY r.created_at DESC', [':me' => (int)$u['id'], ':uid' => (int)$u['id']])->fetchAll();
        json_out(['reviews' => array_map('format_review', $rows)]);
    },

    'POST create' => function () {
        $u = require_login();
        $movieId = int_field(body(), 'movieId', 1, 99999999, 'movieId');
        [$rating, $title, $text] = review_fields();
        if (q('SELECT id FROM reviews WHERE user_id = ? AND movie_id = ?', [(int)$u['id'], $movieId])->fetch())
            fail('You have already reviewed this movie. Edit your existing review instead.', 409);
        $m = movie_meta($movieId);
        q('INSERT INTO reviews (user_id, movie_id, movie_title, poster_path, release_date, genre_ids, rating, review_title, review_text) VALUES (?,?,?,?,?,?,?,?,?)',
          [(int)$u['id'], $movieId, $m['title'], $m['poster'], $m['date'], $m['genres'], $rating, $title, $text]);
        json_out(['review' => format_review(fetch_review((int)db()->lastInsertId(), (int)$u['id']))], 201);
    },

    'POST update' => function () {
        $u = require_login();
        $id = int_field(body(), 'id', 1, PHP_INT_MAX, 'id');
        $r = fetch_review($id, (int)$u['id']);
        if (!$r) fail('Review not found', 404);
        if ((int)$r['user_id'] !== (int)$u['id']) fail('You can only edit your own review', 403);
        [$rating, $title, $text] = review_fields();
        q('UPDATE reviews SET rating = ?, review_title = ?, review_text = ? WHERE id = ?', [$rating, $title, $text, $id]);
        json_out(['review' => format_review(fetch_review($id, (int)$u['id']))]);
    },

    'POST delete' => function () {
        $u = require_login();
        $id = int_field(body(), 'id', 1, PHP_INT_MAX, 'id');
        $r = q('SELECT user_id FROM reviews WHERE id = ?', [$id])->fetch();
        if (!$r) fail('Review not found', 404);
        if ((int)$r['user_id'] !== (int)$u['id'] && $u['role'] !== 'admin') fail('You cannot delete this review', 403);
        q('DELETE FROM reviews WHERE id = ?', [$id]);
        json_out(['message' => 'Review deleted']);
    },

    'POST like' => function () {
        $u = require_login();
        $id = int_field(body(), 'id', 1, PHP_INT_MAX, 'id');
        $r = q('SELECT user_id FROM reviews WHERE id = ?', [$id])->fetch();
        if (!$r) fail('Review not found', 404);
        if ((int)$r['user_id'] === (int)$u['id']) fail("You can't like your own review", 400);
        $del = q('DELETE FROM review_likes WHERE review_id = ? AND user_id = ?', [$id, (int)$u['id']]);
        $liked = $del->rowCount() === 0;
        if ($liked) q('INSERT IGNORE INTO review_likes (review_id, user_id) VALUES (?, ?)', [$id, (int)$u['id']]);
        $count = (int)q('SELECT COUNT(*) FROM review_likes WHERE review_id = ?', [$id])->fetchColumn();
        json_out(['liked' => $liked, 'likesCount' => $count]);
    },
];
