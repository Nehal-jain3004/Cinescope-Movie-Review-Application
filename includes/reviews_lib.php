<?php
function format_review(array $r): array {
    return [
        'id' => (int)$r['id'], 'movieId' => (int)$r['movie_id'], 'movieTitle' => $r['movie_title'], 'posterPath' => $r['poster_path'],
        'rating' => (int)$r['rating'], 'reviewTitle' => $r['review_title'], 'reviewText' => $r['review_text'],
        'createdAt' => $r['created_at'], 'updatedAt' => $r['updated_at'],
        'likesCount' => (int)($r['likes'] ?? 0), 'likedByMe' => !empty($r['liked']),
        'user' => ['id' => (int)$r['user_id'], 'name' => $r['name'], 'avatar' => $r['avatar']],
    ];
}
const REVIEW_SELECT = 'SELECT r.*, u.name, u.avatar,
    (SELECT COUNT(*) FROM review_likes l WHERE l.review_id = r.id) AS likes,
    EXISTS(SELECT 1 FROM review_likes l2 WHERE l2.review_id = r.id AND l2.user_id = :me) AS liked
  FROM reviews r JOIN users u ON u.id = r.user_id ';

function fetch_review(int $id, int $me): ?array {
    $r = q(REVIEW_SELECT . 'WHERE r.id = :rid', [':me' => $me, ':rid' => $id])->fetch();
    return $r ?: null;
}
