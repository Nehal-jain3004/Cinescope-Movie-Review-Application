<?php
function login_session(array $u): void {
    session_regenerate_id(true);
    $_SESSION['uid'] = (int)$u['id'];
}

return [
    'GET me' => function () {
        $u = current_user();
        json_out(['user' => $u ? public_user($u) : null, 'csrf' => $_SESSION['csrf']]);
    },

    'POST register' => function () {
        $b = body();
        $name = text_field($b, 'name', 2, 60, 'Name');
        $email = strtolower(trim((string)($b['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) fail('Enter a valid email address', 422);
        $pw = (string)($b['password'] ?? '');
        if (strlen($pw) < 8 || strlen($pw) > 72) fail('Password must be 8-72 characters', 422);
        if ($pw !== (string)($b['confirmPassword'] ?? '')) fail('Passwords do not match', 422);
        if (q('SELECT id FROM users WHERE email = ?', [$email])->fetch()) fail('An account with this email already exists', 409);

        q('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
          [$name, $email, password_hash($pw, PASSWORD_BCRYPT, ['cost' => 12]), is_admin_email($email) ? 'admin' : 'user']);
        $id = (int)db()->lastInsertId();
        login_session(['id' => $id]);
        $u = q('SELECT * FROM users WHERE id = ?', [$id])->fetch();
        json_out(['user' => public_user($u)], 201);
    },

    'POST login' => function () {
        $now = time();
        $tries = array_filter($_SESSION['login_tries'] ?? [], fn($t) => $now - $t < 600);
        if (count($tries) >= 8) fail('Too many failed attempts. Try again in a few minutes.', 429);

        $b = body();
        $email = strtolower(trim((string)($b['email'] ?? '')));
        $pw = (string)($b['password'] ?? '');
        $u = q('SELECT * FROM users WHERE email = ?', [$email])->fetch();
        if (!$u || !password_verify($pw, $u['password_hash'])) {
            $tries[] = $now;
            $_SESSION['login_tries'] = $tries;
            fail('Invalid email or password', 401);
        }
        unset($_SESSION['login_tries']);
        if ($u['role'] !== 'admin' && is_admin_email($email)) {
            q("UPDATE users SET role = 'admin' WHERE id = ?", [(int)$u['id']]);
            $u['role'] = 'admin';
        }
        login_session($u);
        json_out(['user' => public_user($u)]);
    },

    'POST logout' => function () {
        unset($_SESSION['uid']);
        session_regenerate_id(true);
        json_out(['message' => 'Logged out']);
    },

    'POST profile' => function () {
        $u = require_login();
        $b = body();
        $name = array_key_exists('name', $b) ? text_field($b, 'name', 2, 60, 'Name') : $u['name'];
        $avatar = $u['avatar'];
        if (array_key_exists('avatar', $b)) {
            $avatar = trim((string)$b['avatar']);
            if ($avatar !== '' && (!preg_match('#^https?://#i', $avatar) || !filter_var($avatar, FILTER_VALIDATE_URL) || strlen($avatar) > 500))
                fail('Avatar must be a valid http(s) URL', 422);
        }
        $hash = $u['password_hash'];
        if (!empty($b['newPassword'])) {
            if (!password_verify((string)($b['currentPassword'] ?? ''), $u['password_hash'])) fail('Current password is incorrect', 400);
            $np = (string)$b['newPassword'];
            if (strlen($np) < 8 || strlen($np) > 72) fail('New password must be 8-72 characters', 422);
            $hash = password_hash($np, PASSWORD_BCRYPT, ['cost' => 12]);
        }
        q('UPDATE users SET name = ?, avatar = ?, password_hash = ? WHERE id = ?', [$name, $avatar, $hash, (int)$u['id']]);
        $fresh = q('SELECT * FROM users WHERE id = ?', [(int)$u['id']])->fetch();
        json_out(['user' => public_user($fresh)]);
    },
];
