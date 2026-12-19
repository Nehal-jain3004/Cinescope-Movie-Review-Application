# CineScope

A movie review platform built with **HTML, CSS, JavaScript, PHP and MySQL**, using real movie data from TMDB. No frameworks and no build step: copy the folder to any PHP host and it runs.

**Features:** trending / top-rated / popular / upcoming / recently-reviewed rows, live search suggestions, filters (genre, year, rating) and sorting (popularity, release date, TMDB rating, average user rating), movie pages with cast, director, trailer and similar films, reviews (write, edit, delete, like, sort; one per user per movie), watchlist with watched filter, user dashboard, admin dashboard (stats, user management, review moderation), registration/login, and role-based authorization.

```
cinescope/
  index.html, browse.html, movie.html, login.html, register.html,
  watchlist.html, dashboard.html, profile.html, admin.html      pages
  assets/css/style.css   assets/js/core.js   assets/js/pages/*.js
  api/index.php          single REST-style endpoint (?r=group/action)
  includes/              bootstrap, route handlers, config (blocked from the web)
  database/schema.sql    MySQL tables
  cache/                 TMDB response cache (must be writable)
  docs/API.md
```

## Security

- Passwords are hashed with bcrypt (`password_hash`); sessions are HttpOnly and SameSite cookies with session-id regeneration on login.
- Every SQL query is a prepared statement (PDO). Output is HTML-escaped in the browser. State-changing requests need a CSRF token. Login attempts are rate limited.
- The TMDB key, database password and admin email live only in `includes/config.php`, which is git-ignored and denied by `includes/.htaccess`. The browser never sees the key; PHP calls TMDB for it.
- Movie titles and posters saved with reviews and watchlist items come from TMDB on the server, not from the browser.

## 1. Get a TMDB key

Create a free account at themoviedb.org, then Settings > API > Create (choose Developer, fill the short form). Copy the **API Key (v3)** or the **API Read Access Token**. Either works.

## 2. Run locally with XAMPP

Requires PHP 7.4+ with `pdo_mysql`, `curl` and `mbstring` (all included in XAMPP) and MySQL 5.7+ / MariaDB 10.3+.

1. Copy this folder to `C:\xampp\htdocs\cinescope`. Start **Apache** and **MySQL** in the XAMPP control panel.
2. Open `http://localhost/phpmyadmin`, create a database named `cinescope` (collation `utf8mb4_unicode_ci`), choose it, then **Import** > `database/schema.sql`.
3. Copy `includes/config.example.php` to `includes/config.php` and fill in:
   - `DB_USER` / `DB_PASS` (XAMPP defaults: `root` and empty)
   - `TMDB_API_KEY`
   - `ADMIN_EMAIL`: the account that registers or logs in with this email becomes an admin
4. Open `http://localhost/cinescope/`. Check `http://localhost/cinescope/api/index.php?r=health` shows `"status":"ok"`.

(Without XAMPP you can run `php -S localhost:8000` inside this folder.)

## 3. Deploy to shared hosting (cPanel, Hostinger, InfinityFree, etc.)

1. In the host's control panel create a **MySQL database and user**, and note the host name (often `localhost`, sometimes something like `sql123.example.com`).
2. Open phpMyAdmin for that database and import `database/schema.sql`.
3. Upload everything in this folder to `public_html` (or `htdocs`), either into the root or a subfolder such as `cinescope/`. All links are relative, so both work.
4. Create `includes/config.php` from the example with the host's database name, user, password and host, your TMDB key and admin email. Keep `DEBUG` as `false`.
5. Make sure `cache/` is writable (permissions 755 or 775).
6. Enable HTTPS (free SSL in most panels). Cookies automatically become `Secure` over HTTPS.
7. Visit `/api/index.php?r=health`, then register with your `ADMIN_EMAIL` to get the admin panel.

The host must allow outgoing HTTPS requests from PHP (cURL), since the server contacts TMDB. Some free hosts restrict this; if movies don't load, check the host's documentation or error log.

## Troubleshooting

- **"Server not configured":** `includes/config.php` is missing.
- **health shows `database: false`:** wrong DB host, name, user or password, or the schema isn't imported.
- **"TMDB_API_KEY is not configured" / "Could not reach TMDB":** key missing, or the host blocks outgoing requests.
- **Posters don't load but data does:** some Indian ISPs block TMDB's image domain; switching your DNS to 1.1.1.1 or 8.8.8.8 usually fixes it.
- **Blank page / script errors:** open the site through `http://` (XAMPP or `php -S`), not by double-clicking the HTML files, because the JavaScript uses ES modules.

See `docs/API.md` for the endpoint reference.
