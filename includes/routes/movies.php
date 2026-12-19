<?php
/** Build a movie card payload from an aggregated reviews row. */
function review_row_to_movie(array $r): array {
    return [
        'id' => (int)$r['movie_id'], 'title' => $r['title'], 'overview' => '', 'poster_path' => $r['poster'] ?: null, 'backdrop_path' => null,
        'release_date' => $r['rdate'], 'vote_average' => round((float)$r['avg'], 1), 'userRating' => round((float)$r['avg'], 1),
        'reviewCount' => (int)$r['cnt'], 'vote_count' => 0,
        'genre_ids' => $r['genres'] === '' ? [] : array_map('intval', explode(',', $r['genres'])),
    ];
}
const AGG = 'SELECT movie_id, MAX(movie_title) title, MAX(poster_path) poster, MAX(release_date) rdate, MAX(genre_ids) genres, AVG(rating) avg, COUNT(*) cnt, MAX(updated_at) last FROM reviews GROUP BY movie_id';

return [
    'GET list' => function () {
        $paths = ['trending' => '/trending/movie/week', 'top_rated' => '/movie/top_rated', 'popular' => '/movie/popular', 'upcoming' => '/movie/upcoming'];
        $type = (string)($_GET['type'] ?? '');
        if (!isset($paths[$type])) fail('Unknown category', 400);
        json_out(paged(tmdb($paths[$type], ['page' => page_param()])));
    },

    'GET genres' => function () { json_out(['genres' => tmdb('/genre/movie/list')['genres'] ?? []]); },

    'GET search' => function () {
        $q = trim((string)($_GET['q'] ?? ''));
        if ($q === '') json_out(['results' => [], 'page' => 1, 'total_pages' => 0, 'total_results' => 0]);
        $year = preg_match('/^\d{4}$/', (string)($_GET['year'] ?? '')) ? $_GET['year'] : null;
        json_out(paged(tmdb('/search/movie', ['query' => $q, 'page' => page_param(), 'primary_release_year' => $year, 'include_adult' => 'false'])));
    },

    'GET discover' => function () {
        $sorts = ['popularity' => 'popularity.desc', 'release_date' => 'primary_release_date.desc', 'rating' => 'vote_average.desc'];
        $sort = $sorts[$_GET['sort'] ?? 'popularity'] ?? $sorts['popularity'];
        $p = ['page' => page_param(), 'sort_by' => $sort, 'include_adult' => 'false'];
        if (preg_match('/^\d+$/', (string)($_GET['genre'] ?? ''))) $p['with_genres'] = $_GET['genre'];
        if (preg_match('/^\d{4}$/', (string)($_GET['year'] ?? ''))) $p['primary_release_year'] = $_GET['year'];
        if (preg_match('/^\d(\.\d)?$|^10$/', (string)($_GET['minRating'] ?? ''))) $p['vote_average.gte'] = $_GET['minRating'];
        if ($sort === 'vote_average.desc') $p['vote_count.gte'] = 300;
        if ($sort === 'primary_release_date.desc') $p['primary_release_date.lte'] = gmdate('Y-m-d');
        json_out(paged(tmdb('/discover/movie', $p)));
    },

    // Movies ranked by the average rating given by CineScope users
    'GET community' => function () {
        $page = page_param(); $size = 20;
        $rows = q('SELECT * FROM (' . AGG . ') a ORDER BY avg DESC, cnt DESC LIMIT ? OFFSET ?', [$size, ($page - 1) * $size])->fetchAll();
        $total = (int)q('SELECT COUNT(DISTINCT movie_id) FROM reviews')->fetchColumn();
        json_out(['results' => array_map('review_row_to_movie', $rows), 'page' => $page, 'total_pages' => (int)ceil($total / $size), 'total_results' => $total]);
    },

    'GET recent' => function () {
        $rows = q('SELECT * FROM (' . AGG . ') a ORDER BY last DESC LIMIT 12')->fetchAll();
        json_out(['results' => array_map('review_row_to_movie', $rows)]);
    },

    'GET details' => function () {
        $id = (int)($_GET['id'] ?? 0);
        if ($id <= 0) fail('Invalid movie id', 400);
        $d = tmdb('/movie/' . $id, ['append_to_response' => 'credits,videos,similar']);

        $trailer = null;
        foreach (['official', 'trailer', 'any'] as $mode) {
            foreach ($d['videos']['results'] ?? [] as $v) {
                if (($v['site'] ?? '') !== 'YouTube') continue;
                $ok = $mode === 'official' ? (($v['type'] ?? '') === 'Trailer' && !empty($v['official'])) : ($mode === 'trailer' ? ($v['type'] ?? '') === 'Trailer' : true);
                if ($ok) { $trailer = $v['key']; break 2; }
            }
        }
        $director = null;
        foreach ($d['credits']['crew'] ?? [] as $c) if (($c['job'] ?? '') === 'Director') { $director = $c['name']; break; }

        $stats = q('SELECT AVG(rating) a, COUNT(*) c FROM reviews WHERE movie_id = ?', [$id])->fetch();
        $out = pick_movie($d);
        $out += [
            'tagline' => $d['tagline'] ?? '', 'runtime' => $d['runtime'] ?? null, 'status' => $d['status'] ?? '',
            'genres' => $d['genres'] ?? [],
            'production_companies' => array_map(fn($c) => ['id' => $c['id'], 'name' => $c['name']], $d['production_companies'] ?? []),
            'director' => $director,
            'cast' => array_map(fn($c) => ['id' => $c['id'], 'name' => $c['name'], 'character' => $c['character'] ?? '', 'profile_path' => $c['profile_path'] ?? null], array_slice($d['credits']['cast'] ?? [], 0, 12)),
            'trailerKey' => $trailer,
            'similar' => array_map('pick_movie', array_slice($d['similar']['results'] ?? [], 0, 12)),
            'community' => ['average' => $stats['c'] ? round((float)$stats['a'], 1) : null, 'count' => (int)$stats['c']],
        ];
        json_out($out);
    },
];
