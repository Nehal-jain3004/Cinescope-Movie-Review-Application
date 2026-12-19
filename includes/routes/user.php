<?php
require_once __DIR__ . '/../reviews_lib.php';

return [
    'GET dashboard' => function () {
        $u = require_login();
        $uid = (int)$u['id'];
        $rows = q(REVIEW_SELECT . 'WHERE r.user_id = :uid ORDER BY r.created_at DESC', [':me' => $uid, ':uid' => $uid])->fetchAll();
        $reviews = array_map('format_review', $rows);
        $w = q('SELECT COUNT(*) total, COALESCE(SUM(watched),0) watched FROM watchlist WHERE user_id = ?', [$uid])->fetch();
        $count = count($reviews);
        json_out([
            'user' => public_user($u),
            'stats' => [
                'totalReviews' => $count,
                'averageRating' => $count ? round(array_sum(array_column($reviews, 'rating')) / $count, 1) : null,
                'moviesWatched' => (int)$w['watched'], 'watchlistCount' => (int)$w['total'],
                'totalLikesReceived' => array_sum(array_column($reviews, 'likesCount')),
            ],
            'recentReviews' => array_slice($reviews, 0, 5),
            'reviews' => $reviews,
        ]);
    },
];
