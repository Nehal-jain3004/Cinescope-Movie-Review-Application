# CineScope API

Single endpoint: `api/index.php?r=<group>/<action>`. Same-origin, cookie session (`cinescope`, HttpOnly, SameSite=Lax).
Every non-GET request must send the header `X-CSRF-Token` (value returned by `auth/me`), otherwise it gets 403.
Bodies are JSON. Errors are `{ "message": "..." }` with status 400/401/403/404/409/422/429/5xx.

| Method | Route | Auth | Params / body |
|---|---|---|---|
| GET | `health` | - | DB connectivity check |
| GET | `auth/me` | - | returns `{user|null, csrf}` |
| POST | `auth/register` | - | `name, email, password (8-72), confirmPassword` |
| POST | `auth/login` | - | `email, password` (8 failures per 10 min per session => 429) |
| POST | `auth/logout` | - | |
| POST | `auth/profile` | user | `name?, avatar? (http/https URL), currentPassword + newPassword?` |
| GET | `movies/list` | - | `type` = trending, top_rated, popular, upcoming; `page` |
| GET | `movies/genres` | - | |
| GET | `movies/search` | - | `q, page, year` |
| GET | `movies/discover` | - | `genre, year, minRating, sort` (popularity, release_date, rating), `page` |
| GET | `movies/community` | - | movies ranked by average CineScope user rating; `page` |
| GET | `movies/recent` | - | recently reviewed movies |
| GET | `movies/details` | - | `id`: details, director, cast, trailerKey, similar, community stats |
| GET | `reviews/movie` | optional | `movieId, sort` (newest, oldest, highest) |
| GET | `reviews/mine` | user | |
| POST | `reviews/create` | user | `movieId, rating 1-10, reviewTitle 3-100, reviewText 10-2000`; 409 if already reviewed |
| POST | `reviews/update` | owner | `id, rating, reviewTitle, reviewText` |
| POST | `reviews/delete` | owner/admin | `id` |
| POST | `reviews/like` | user | `id` (toggle; can't like own review) |
| GET | `watchlist/list` | user | `watched=true|false` |
| POST | `watchlist/add` | user | `movieId` (idempotent) |
| POST | `watchlist/watched` | user | `movieId, watched (boolean)` |
| POST | `watchlist/remove` | user | `movieId` |
| GET | `user/dashboard` | user | stats, recentReviews, reviews |
| GET | `admin/stats` | admin | |
| GET | `admin/users` | admin | `search, page` |
| POST | `admin/role` | admin | `id, role (user|admin)` |
| POST | `admin/delete-user` | admin | `id` (cascades to reviews, likes, watchlist) |
| GET | `admin/reviews` | admin | `search, page` |
| POST | `admin/delete-review` | admin | `id` |

## Tables
`users` (id, name, email UNIQUE, password_hash, role, avatar, created_at) ·
`reviews` (id, user_id FK, movie_id, movie_title, poster_path, release_date, genre_ids, rating, review_title, review_text, created_at, updated_at, UNIQUE(user_id, movie_id)) ·
`review_likes` (review_id, user_id, PK both) ·
`watchlist` (id, user_id FK, movie_id, movie_title, poster_path, watched, added_at, UNIQUE(user_id, movie_id)).
Movie title, poster, date and genres are always fetched from TMDB by the server, never trusted from the browser.
