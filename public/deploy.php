<?php

/**
 * AURA BEAUTY STUDIO: deployment page for shared hosting.
 *
 * A standalone script, so it still works when Laravel cannot boot yet
 * (no vendor/ folder, no APP_KEY). It is protected by DEPLOY_KEY in .env:
 *
 *   - The page is disabled while DEPLOY_KEY is empty or shorter than 32 characters.
 *   - The key is checked with hash_equals; 5 wrong attempts lock an IP out for 15 minutes.
 *   - Actions are POST-only, need a per-session CSRF token and run a fixed list
 *     of commands. Nothing the visitor types ever reaches the shell.
 *   - Every action is written to storage/logs/deploy.log.
 *
 * Remove the DEPLOY_KEY line from .env to switch the page off.
 */

declare(strict_types=1);

const BASE_DIR = __DIR__.'/..';
const MIN_KEY_LENGTH = 32;
const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 900;
const SESSION_IDLE_SECONDS = 1800;
const GIT_BRANCH = 'main';

header('Cache-Control: no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");

/* ─────────────────────────── helpers ─────────────────────────── */

function path(string $relative = ''): string
{
    return rtrim(BASE_DIR, '/\\').($relative === '' ? '' : '/'.ltrim($relative, '/'));
}

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Minimal .env reader: KEY=VALUE lines, quotes stripped, comments ignored. */
function read_env(): array
{
    $file = path('.env');
    if (! is_file($file)) {
        return [];
    }
    $values = [];
    foreach (file($file, FILE_IGNORE_NEW_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || ! str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = array_map('trim', explode('=', $line, 2));
        if (strlen($value) >= 2 && ($value[0] === '"' || $value[0] === "'") && $value[-1] === $value[0]) {
            $value = substr($value, 1, -1);
        }
        $values[$key] = $value;
    }

    return $values;
}

function set_env_value(string $key, string $value): bool
{
    $file = path('.env');
    $contents = is_file($file) ? (string) file_get_contents($file) : '';
    $line = $key.'='.$value;
    $pattern = '/^'.preg_quote($key, '/').'=.*$/m';
    $contents = preg_match($pattern, $contents) ? preg_replace($pattern, $line, $contents) : rtrim($contents)."\n".$line."\n";

    return file_put_contents($file, $contents, LOCK_EX) !== false;
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
}

function deploy_log(string $message): void
{
    $dir = path('storage/logs');
    if (is_dir($dir) && is_writable($dir)) {
        @file_put_contents($dir.'/deploy.log', '['.date('Y-m-d H:i:s').'] '.client_ip().' '.$message."\n", FILE_APPEND | LOCK_EX);
    }
}

/** Remove credentials that may appear in Git or Composer output. */
function scrub(string $text): string
{
    $text = preg_replace('#(https?://)[^/\s:@]+(:[^/\s@]*)?@#i', '$1***@', $text) ?? $text;

    return preg_replace('/(APP_KEY|DEPLOY_KEY|PASSWORD|TOKEN|SECRET)(\S*\s*[=:]\s*)\S+/i', '$1$2***', $text) ?? $text;
}

/* ─────────────────────────── throttling ─────────────────────────── */

function throttle_file(): string
{
    $dir = path('storage/framework');

    return (is_dir($dir) && is_writable($dir) ? $dir : sys_get_temp_dir()).'/deploy-throttle.json';
}

function throttle_state(): array
{
    $data = @json_decode((string) @file_get_contents(throttle_file()), true);

    return is_array($data) ? $data : [];
}

function is_locked_out(): bool
{
    $entry = throttle_state()[client_ip()] ?? null;

    return $entry && $entry['count'] >= MAX_ATTEMPTS && time() - $entry['last'] < LOCKOUT_SECONDS;
}

function record_attempt(bool $success): void
{
    $data = array_filter(throttle_state(), fn ($e) => time() - ($e['last'] ?? 0) < LOCKOUT_SECONDS);
    if ($success) {
        unset($data[client_ip()]);
    } else {
        $entry = $data[client_ip()] ?? ['count' => 0, 'last' => 0];
        $data[client_ip()] = ['count' => $entry['count'] + 1, 'last' => time()];
    }
    @file_put_contents(throttle_file(), json_encode($data), LOCK_EX);
}

/* ─────────────────────────── processes ─────────────────────────── */

function can_run_processes(): bool
{
    $disabled = array_map('trim', explode(',', (string) ini_get('disable_functions')));

    return function_exists('proc_open') && ! in_array('proc_open', $disabled, true);
}

/** Run a fixed command (argument list, no shell) and return [exit code, output]. */
function run(array $command, int $timeout = 600): array
{
    if (! can_run_processes()) {
        return [127, 'proc_open is disabled on this server, so this step cannot run here.'];
    }
    $home = path('storage/app/deploy-home');
    if (! is_dir($home)) {
        @mkdir($home, 0755, true);
    }
    $env = [
        // Keep the account's real HOME so Git finds its SSH deploy key.
        'HOME' => getenv('HOME') ?: $home,
        'COMPOSER_HOME' => getenv('COMPOSER_HOME') ?: $home.'/composer',
        'COMPOSER_MEMORY_LIMIT' => '-1',
        'COMPOSER_NO_INTERACTION' => '1',
        'GIT_TERMINAL_PROMPT' => '0',
        'PATH' => getenv('PATH') ?: '/usr/local/bin:/usr/bin:/bin',
    ];
    $process = @proc_open($command, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, path(), $env);
    if (! is_resource($process)) {
        return [127, 'Could not start: '.implode(' ', $command)];
    }
    stream_set_blocking($pipes[1], false);
    stream_set_blocking($pipes[2], false);
    $output = '';
    $started = time();
    while (true) {
        $output .= stream_get_contents($pipes[1]).stream_get_contents($pipes[2]);
        $status = proc_get_status($process);
        if (! $status['running']) {
            $output .= stream_get_contents($pipes[1]).stream_get_contents($pipes[2]);
            break;
        }
        if (time() - $started > $timeout) {
            proc_terminate($process);
            $output .= "\nStopped after {$timeout} seconds.";
            break;
        }
        usleep(100000);
    }
    fclose($pipes[1]);
    fclose($pipes[2]);
    $code = proc_close($process);
    $code = isset($status['exitcode']) && $status['exitcode'] !== -1 ? $status['exitcode'] : $code;

    return [(int) $code, scrub(trim($output))];
}

/** Locate the command-line PHP that matches the web server's version (8.2+). */
function php_cli(): ?string
{
    static $found = false;
    if ($found !== false) {
        return $found;
    }
    $v = PHP_MAJOR_VERSION.PHP_MINOR_VERSION;
    $candidates = [
        PHP_BINDIR.'/php',
        "/opt/alt/php{$v}/usr/bin/php",
        '/usr/bin/php'.PHP_MAJOR_VERSION.'.'.PHP_MINOR_VERSION,
        '/usr/local/bin/php',
        '/usr/bin/php',
        'php',
    ];
    foreach ($candidates as $candidate) {
        if ($candidate !== 'php' && ! is_file($candidate)) {
            continue;
        }
        [$code, $out] = run([$candidate, '-r', 'echo PHP_SAPI, " ", PHP_VERSION;'], 15);
        if ($code === 0 && preg_match('/^cli (\d+\.\d+\.\d+)/', $out, $m) && version_compare($m[1], '8.2.0', '>=')) {
            return $found = $candidate;
        }
    }

    return $found = null;
}

function composer_command(): ?array
{
    $php = php_cli();
    if (is_file(path('composer.phar'))) {
        return $php ? [$php, path('composer.phar')] : null;
    }
    foreach (['/usr/local/bin/composer', '/usr/bin/composer', '/opt/cpanel/composer/bin/composer'] as $bin) {
        if (! is_file($bin)) {
            continue;
        }
        $head = (string) @file_get_contents($bin, false, null, 0, 200);
        // A phar or a "#!/usr/bin/env php" script: run it with the matching PHP.
        if ($php && (str_contains($head, 'php') || str_ends_with($bin, '.phar'))) {
            return [$php, $bin];
        }

        return [$bin];
    }
    [$code] = run(['composer', '--version'], 30);

    return $code === 0 ? ['composer'] : null;
}

/* ─────────────────────────── Laravel (in-process) ─────────────────────────── */

function clear_bootstrap_cache(): void
{
    foreach (glob(path('bootstrap/cache/*.php')) ?: [] as $file) {
        if (basename($file) !== '.gitignore') {
            @unlink($file);
        }
    }
}

/** Run Artisan commands inside this request. Returns [exit code, output]. */
function artisan(array $commands): array
{
    if (! is_file(path('vendor/autoload.php'))) {
        return [1, 'vendor/ is missing. Run "Install dependencies" first.'];
    }
    // Caches may hold an old APP_KEY or old routes: start from the .env file.
    clear_bootstrap_cache();
    $log = '';
    try {
        require_once path('vendor/autoload.php');
        $app = require path('bootstrap/app.php');
        $kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
        $kernel->bootstrap();
        foreach ($commands as [$name, $params]) {
            $log .= "\$ php artisan {$name}\n";
            $code = $kernel->call($name, $params);
            $log .= trim($kernel->output())."\n";
            if ($code !== 0) {
                return [$code, scrub($log)];
            }
        }
    } catch (Throwable $ex) {
        return [1, scrub($log.get_class($ex).': '.$ex->getMessage())];
    }

    return [0, scrub(trim($log))];
}

/* ─────────────────────────── deployment steps ─────────────────────────── */

function step_git_pull(): array
{
    if (! is_dir(path('.git'))) {
        return [0, 'Not a Git checkout: skipped. (Hostinger\'s Git deployment updates the files instead.)'];
    }
    if (! can_run_processes()) {
        return [0, 'Skipped: this server does not allow running Git from PHP. Use Deploy in hPanel to pull the latest code.'];
    }
    [$code, $out] = run(['git', 'pull', '--ff-only', 'origin', GIT_BRANCH], 300);

    return [$code, "\$ git pull --ff-only origin ".GIT_BRANCH."\n".$out];
}

function step_composer(): array
{
    if (! can_run_processes() && is_file(path('vendor/autoload.php'))) {
        return [0, 'Skipped: this server does not allow running Composer from PHP. Hostinger\'s Git deployment runs composer install for you.'];
    }
    $composer = composer_command();
    if (! $composer) {
        return [1, 'Composer was not found. Hostinger runs "composer install" automatically on a Git deployment; otherwise run it over SSH.'];
    }
    [$code, $out] = run(array_merge($composer, ['install', '--no-dev', '--optimize-autoloader', '--no-interaction', '--no-progress', '--prefer-dist']), 900);

    return [$code, "\$ composer install --no-dev --optimize-autoloader\n".$out];
}

function step_environment(): array
{
    $log = [];
    if (! is_file(path('.env'))) {
        return [1, '.env is missing. Copy .env.example to .env and set DEPLOY_KEY first.'];
    }
    $env = read_env();
    if (($env['APP_KEY'] ?? '') === '') {
        set_env_value('APP_KEY', 'base64:'.base64_encode(random_bytes(32)));
        $log[] = 'Generated a new APP_KEY.';
    } else {
        $log[] = 'APP_KEY is set.';
    }
    if (($env['DB_CONNECTION'] ?? 'sqlite') === 'sqlite') {
        $db = $env['DB_DATABASE'] ?? '';
        $db = $db === '' ? path('database/database.sqlite') : ($db[0] === '/' ? $db : path($db));
        if (! is_file($db)) {
            if (@touch($db)) {
                $log[] = 'Created the SQLite database file.';
            } else {
                return [1, implode("\n", $log)."\nCould not create the SQLite database at ".basename($db).'.'];
            }
        } else {
            $log[] = 'SQLite database file exists.';
        }
    }
    foreach (['storage/app', 'storage/framework/cache', 'storage/framework/sessions', 'storage/framework/views', 'storage/logs', 'bootstrap/cache'] as $dir) {
        if (! is_dir(path($dir))) {
            @mkdir(path($dir), 0755, true);
        }
    }

    return [0, implode("\n", $log)];
}

function step_migrate(): array
{
    return artisan([['migrate', ['--force' => true]]]);
}

function step_optimize(): array
{
    return artisan([['optimize:clear', []], ['optimize', []]]);
}

/* ─────────────────────────── status checks ─────────────────────────── */

function checks(array $env): array
{
    $writable = fn (string $p) => is_dir(path($p)) && is_writable(path($p));
    $db = $env['DB_DATABASE'] ?? '';
    $dbFile = $db === '' ? path('database/database.sqlite') : ($db[0] === '/' ? $db : path($db));

    $pending = null;
    $dbError = null;
    $driver = $env['DB_CONNECTION'] ?? 'sqlite';
    $pdo = null;
    try {
        if ($driver === 'sqlite' && is_file($dbFile) && extension_loaded('pdo_sqlite')) {
            $pdo = new PDO('sqlite:'.$dbFile);
            $hasTable = (bool) $pdo->query("SELECT name FROM sqlite_master WHERE type='table' AND name='migrations'")->fetchColumn();
        } elseif (in_array($driver, ['mysql', 'mariadb'], true) && extension_loaded('pdo_mysql')) {
            $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $env['DB_HOST'] ?? '127.0.0.1', $env['DB_PORT'] ?? '3306', $env['DB_DATABASE'] ?? '');
            $pdo = new PDO($dsn, $env['DB_USERNAME'] ?? '', $env['DB_PASSWORD'] ?? '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
            $hasTable = (bool) $pdo->query("SHOW TABLES LIKE 'migrations'")->fetchColumn();
        }
    } catch (Throwable $ex) {
        $dbError = $ex instanceof PDOException ? 'Cannot connect: check DB_HOST, DB_DATABASE, DB_USERNAME and DB_PASSWORD in .env.' : 'Cannot read the database.';
        $pdo = null;
    }
    if ($pdo) {
        try {
            $ran = $hasTable
                ? array_column($pdo->query('SELECT migration FROM migrations')->fetchAll(PDO::FETCH_ASSOC), 'migration')
                : [];
            $files = array_map(fn ($f) => basename($f, '.php'), glob(path('database/migrations/*.php')) ?: []);
            $pending = count(array_diff($files, $ran));
        } catch (Throwable) {
            $pending = null;
        }
    }

    $commit = null;
    if (is_file(path('.git/HEAD'))) {
        $head = trim((string) file_get_contents(path('.git/HEAD')));
        if (str_starts_with($head, 'ref: ')) {
            $ref = path('.git/'.substr($head, 5));
            $commit = is_file($ref) ? substr(trim((string) file_get_contents($ref)), 0, 7) : null;
            if (! $commit && is_file(path('.git/packed-refs')) && preg_match('/^([0-9a-f]{40}) '.preg_quote(substr($head, 5), '/').'$/m', (string) file_get_contents(path('.git/packed-refs')), $m)) {
                $commit = substr($m[1], 0, 7);
            }
        } else {
            $commit = substr($head, 0, 7);
        }
    }

    $missingExt = array_values(array_filter([in_array($env['DB_CONNECTION'] ?? 'sqlite', ['mysql', 'mariadb'], true) ? 'pdo_mysql' : 'pdo_sqlite', 'mbstring', 'openssl', 'fileinfo', 'tokenizer', 'xml', 'ctype', 'curl'], fn ($x) => ! extension_loaded($x)));

    return [
        ['PHP '.PHP_VERSION, version_compare(PHP_VERSION, '8.2.0', '>='), 'PHP 8.2 or newer is required. Change it in hPanel → Advanced → PHP Configuration.'],
        ['PHP extensions', ! $missingExt, 'Missing: '.implode(', ', $missingExt)],
        ['.env file', is_file(path('.env')), 'Copy .env.example to .env.'],
        ['APP_KEY set', ($env['APP_KEY'] ?? '') !== '', 'Run "Prepare environment".'],
        ['APP_ENV=production, APP_DEBUG=false', ($env['APP_ENV'] ?? '') === 'production' && in_array(strtolower($env['APP_DEBUG'] ?? ''), ['false', '0'], true), 'Edit .env: APP_ENV=production and APP_DEBUG=false, so errors never show secrets.'],
        ['APP_URL uses https', str_starts_with($env['APP_URL'] ?? '', 'https://'), 'Edit .env: APP_URL=https://your-domain'],
        ['Composer packages (vendor/)', is_file(path('vendor/autoload.php')), 'Run "Install dependencies".'],
        ['Built CSS/JS (public/build)', is_file(path('public/build/manifest.json')), 'Run "npm run build" locally and deploy public/build.'],
        ['storage/ writable', $writable('storage') && $writable('storage/framework') && $writable('storage/logs'), 'Set storage/ permissions to 755 in File Manager.'],
        ['bootstrap/cache writable', $writable('bootstrap/cache'), 'Set bootstrap/cache permissions to 755.'],
        ['Database file', ($env['DB_CONNECTION'] ?? 'sqlite') !== 'sqlite' || is_file($dbFile), 'Run "Prepare environment".'],
        ['Database connection', $dbError === null, (string) $dbError],
        ['Migrations up to date', $pending === 0, $pending === null ? 'Database not created or not readable yet.' : "{$pending} pending: run \"Run migrations\"."],
        ['Demo password changed', ($env['DEMO_ADMIN_PASSWORD'] ?? 'AuraDemo@2026') !== 'AuraDemo@2026', 'Set DEMO_ADMIN_PASSWORD in .env before seeding, or change the password after logging in.'],
        ['Can run Git/Composer here', can_run_processes(), 'proc_open is disabled: use Hostinger\'s Git deployment (it runs composer install) or SSH.'],
        ['Deployed commit', $commit !== null, 'No Git metadata found.', $commit],
    ];
}

/* ─────────────────────────── request handling ─────────────────────────── */

$env = read_env();
date_default_timezone_set($env['APP_TIMEZONE'] ?? 'Asia/Kolkata');
$deployKey = $env['DEPLOY_KEY'] ?? '';
$enabled = strlen($deployKey) >= MIN_KEY_LENGTH;

if ($enabled) {
    session_name('aura_deploy');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => (! empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
    // A changed DEPLOY_KEY signs everyone out.
    $fingerprint = hash('sha256', $deployKey);
    $authed = ($_SESSION['authed'] ?? false) === true
        && hash_equals($_SESSION['key_fp'] ?? '', $fingerprint)
        && time() - ($_SESSION['seen'] ?? 0) < SESSION_IDLE_SECONDS;
    if (! $authed) {
        unset($_SESSION['authed']);
    }
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

$error = null;
$results = [];

if ($enabled && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrfOk = hash_equals($_SESSION['csrf'], (string) ($_POST['csrf'] ?? ''));
    $action = (string) ($_POST['action'] ?? '');

    if (! $csrfOk) {
        $error = 'The form expired. Please try again.';
    } elseif ($action === 'login') {
        if (is_locked_out()) {
            $error = 'Too many wrong attempts. Try again in 15 minutes.';
            deploy_log('login blocked (locked out)');
        } elseif (hash_equals($deployKey, (string) ($_POST['key'] ?? ''))) {
            record_attempt(true);
            session_regenerate_id(true);
            $_SESSION['authed'] = true;
            $_SESSION['key_fp'] = $fingerprint;
            $_SESSION['seen'] = time();
            $authed = true;
            deploy_log('login ok');
        } else {
            record_attempt(false);
            $error = 'That deployment key is not correct.';
            deploy_log('login failed');
        }
    } elseif ($action === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        $authed = false;
    } elseif ($authed) {
        @set_time_limit(1200);
        ignore_user_abort(true);
        $_SESSION['seen'] = time();

        $steps = match ($action) {
            'deploy' => ['Pull latest code' => 'step_git_pull', 'Install dependencies' => 'step_composer', 'Prepare environment' => 'step_environment', 'Run migrations' => 'step_migrate', 'Rebuild caches' => 'step_optimize'],
            'pull' => ['Pull latest code' => 'step_git_pull'],
            'composer' => ['Install dependencies' => 'step_composer'],
            'environment' => ['Prepare environment' => 'step_environment'],
            'migrate' => ['Run migrations' => 'step_migrate'],
            'optimize' => ['Rebuild caches' => 'step_optimize'],
            'seed' => ['Seed demo data' => fn () => artisan([['db:seed', ['--force' => true]], ['optimize', []]])],
            'reset' => ($_POST['confirm'] ?? '') === 'RESET'
                ? ['Reset database with demo data' => fn () => artisan([['migrate:fresh', ['--force' => true, '--seed' => true]], ['optimize', []]])]
                : [],
            default => [],
        };

        if ($action === 'reset' && ! $steps) {
            $error = 'Type RESET to confirm wiping the database.';
        } elseif (! $steps) {
            $error = 'Unknown action.';
        }

        foreach ($steps as $label => $fn) {
            $started = microtime(true);
            [$code, $out] = $fn();
            $results[] = ['label' => $label, 'ok' => $code === 0, 'output' => $out, 'seconds' => round(microtime(true) - $started, 1)];
            deploy_log("{$action}: {$label} → ".($code === 0 ? 'ok' : "failed ({$code})"));
            if ($code !== 0) {
                break;
            }
        }
        $env = read_env();
    }
}

if (! $enabled) {
    http_response_code(403);
}

$csrf = $_SESSION['csrf'] ?? '';
$checks = ($enabled && ($authed ?? false)) ? checks($env) : [];
$passed = count(array_filter($checks, fn ($c) => $c[1]));

?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Deployment · AURA BEAUTY STUDIO</title>
<style>
    :root { --ivory:#fbf7f0; --cream:#f4ece0; --ink:#2b211c; --cocoa:#6b5648; --taupe:#9a8676; --gold:#b8893e; --gold-deep:#8f6a2c; --line:#e8dccb; --ok:#1f7a4d; --bad:#b3261e; }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--ivory); color:var(--ink); font:15px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif;
           background-image: repeating-linear-gradient(90deg, transparent 0 22px, rgba(184,137,62,.08) 22px 23px); }
    .wrap { max-width: 980px; margin: 0 auto; padding: 32px 20px 64px; }
    header { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:28px; }
    .brand { display:flex; align-items:center; gap:14px; }
    .brand img { width:46px; height:46px; border-radius:50%; box-shadow:0 0 0 1px rgba(184,137,62,.4); }
    .brand b { display:block; font-family: Georgia, "Times New Roman", serif; letter-spacing:.32em; font-size:18px; font-weight:500; }
    .brand small { color:var(--gold-deep); letter-spacing:.3em; font-size:10px; text-transform:uppercase; }
    h1 { font-family: Georgia, serif; font-weight:400; letter-spacing:.04em; font-size:30px; margin:0 0 4px; }
    h1 em { color:var(--gold-deep); }
    .muted { color:var(--taupe); }
    .card { background:#fff; border:1px solid var(--line); border-radius:22px; padding:24px; margin-bottom:20px; }
    .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:20px; }
    .eyebrow { font-size:11px; letter-spacing:.3em; text-transform:uppercase; color:var(--gold-deep); margin:0 0 14px; }
    ul.checks { list-style:none; margin:0; padding:0; }
    ul.checks li { display:flex; gap:12px; padding:10px 0; border-bottom:1px solid var(--line); }
    ul.checks li:last-child { border:0; }
    .dot { flex:none; width:22px; height:22px; border-radius:50%; display:grid; place-items:center; font-size:12px; color:#fff; margin-top:1px; }
    .dot.ok { background:var(--ok); } .dot.bad { background:var(--bad); }
    .hint { display:block; color:var(--cocoa); font-size:13px; }
    button, .btn { font:inherit; cursor:pointer; border:0; border-radius:999px; padding:11px 20px; background:var(--ink); color:var(--ivory); font-weight:500; }
    button:hover { background:var(--gold-deep); }
    button.secondary { background:transparent; color:var(--ink); border:1px solid rgba(43,33,28,.2); }
    button.secondary:hover { border-color:var(--ink); }
    button.gold { background:var(--gold); color:var(--ink); padding:14px 26px; font-size:16px; }
    button.danger { background:transparent; color:var(--bad); border:1px solid rgba(179,38,30,.35); }
    .actions form { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px 0; border-bottom:1px solid var(--line); }
    .actions form:last-child { border:0; }
    .actions p { margin:0; } .actions small { display:block; color:var(--taupe); font-size:13px; }
    input[type=password], input[type=text] { font:inherit; width:100%; padding:12px 16px; border:1px solid var(--line); border-radius:14px; background:var(--ivory); }
    input:focus, button:focus-visible { outline:2px solid var(--gold); outline-offset:2px; }
    .alert { border-radius:14px; padding:12px 16px; margin-bottom:20px; background:#fbeae8; color:var(--bad); border:1px solid rgba(179,38,30,.2); }
    .result { border:1px solid var(--line); border-radius:16px; margin-bottom:12px; overflow:hidden; }
    .result summary { cursor:pointer; padding:12px 16px; display:flex; justify-content:space-between; gap:12px; background:var(--cream); }
    .result pre { margin:0; padding:16px; background:var(--ink); color:#efe6d8; font:12.5px/1.5 ui-monospace, Consolas, monospace; white-space:pre-wrap; word-break:break-word; max-height:420px; overflow:auto; }
    .ok-text { color:var(--ok); } .bad-text { color:var(--bad); }
    .login { max-width:420px; margin:8vh auto 0; }
    code { background:var(--cream); padding:1px 6px; border-radius:6px; font-size:13px; }
</style>
</head>
<body>
<div class="wrap">
    <header>
        <div class="brand">
            <img src="/images/ig/logo-profile.jpg" alt="">
            <div><b>AURA</b><small>Deployment</small></div>
        </div>
        <?php if ($enabled && ($authed ?? false)): ?>
            <form method="post"><input type="hidden" name="csrf" value="<?= e($csrf) ?>"><input type="hidden" name="action" value="logout"><button class="secondary" type="submit">Sign out</button></form>
        <?php endif; ?>
    </header>

<?php if (! $enabled): ?>
    <div class="card login">
        <h1>Deployment is <em>off</em></h1>
        <p class="muted">To switch it on, add a <code>DEPLOY_KEY</code> of at least <?= MIN_KEY_LENGTH ?> random characters to the <code>.env</code> file on the server, then reload this page.</p>
    </div>

<?php elseif (! ($authed ?? false)): ?>
    <div class="card login">
        <h1>Deploy <em>the studio</em></h1>
        <p class="muted">Enter the deployment key from the server's <code>.env</code> file.</p>
        <?php if ($error): ?><div class="alert"><?= e($error) ?></div><?php endif; ?>
        <form method="post" autocomplete="off">
            <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
            <input type="hidden" name="action" value="login">
            <p><input type="password" name="key" placeholder="DEPLOY_KEY" required autofocus aria-label="Deployment key"></p>
            <button type="submit">Unlock</button>
        </form>
    </div>

<?php else: ?>
    <h1>Deploy <em>the studio</em></h1>
    <p class="muted" style="margin-top:0"><?= $passed ?> of <?= count($checks) ?> checks passing · branch <code><?= e(GIT_BRANCH) ?></code></p>

    <?php if ($error): ?><div class="alert"><?= e($error) ?></div><?php endif; ?>

    <?php if ($results): ?>
        <div class="card">
            <p class="eyebrow">Last run</p>
            <?php foreach ($results as $i => $r): ?>
                <details class="result" <?= (! $r['ok'] || $i === count($results) - 1) ? 'open' : '' ?>>
                    <summary><span><?= $r['ok'] ? '<span class="ok-text">✓</span>' : '<span class="bad-text">✕</span>' ?> <?= e($r['label']) ?></span><span class="muted"><?= e((string) $r['seconds']) ?> s</span></summary>
                    <pre><?= e($r['output'] !== '' ? $r['output'] : 'Done.') ?></pre>
                </details>
            <?php endforeach; ?>
        </div>
    <?php endif; ?>

    <div class="grid">
        <div class="card actions">
            <p class="eyebrow">Deploy</p>
            <form method="post">
                <input type="hidden" name="csrf" value="<?= e($csrf) ?>"><input type="hidden" name="action" value="deploy">
                <p><strong>Full deployment</strong><small>Pull, install, prepare, migrate, cache. Takes a minute or two.</small></p>
                <button class="gold" type="submit">Deploy now</button>
            </form>
            <?php foreach ([
                'pull' => ['Pull latest code', 'git pull from '.GIT_BRANCH],
                'composer' => ['Install dependencies', 'composer install --no-dev'],
                'environment' => ['Prepare environment', 'APP_KEY, database file, folders'],
                'migrate' => ['Run migrations', 'php artisan migrate --force'],
                'optimize' => ['Rebuild caches', 'Clear and rebuild config, route and view caches'],
                'seed' => ['Seed demo data', 'Run once on an empty database'],
            ] as $action => [$label, $help]): ?>
                <form method="post">
                    <input type="hidden" name="csrf" value="<?= e($csrf) ?>"><input type="hidden" name="action" value="<?= e($action) ?>">
                    <p><?= e($label) ?><small><?= e($help) ?></small></p>
                    <button class="secondary" type="submit">Run</button>
                </form>
            <?php endforeach; ?>
            <form method="post">
                <input type="hidden" name="csrf" value="<?= e($csrf) ?>"><input type="hidden" name="action" value="reset">
                <p style="flex:1">Reset demo<small>Wipes every booking and customer, then reseeds.</small>
                    <input type="text" name="confirm" placeholder="Type RESET" autocomplete="off" style="margin-top:8px" aria-label="Type RESET to confirm"></p>
                <button class="danger" type="submit">Reset</button>
            </form>
        </div>

        <div class="card">
            <p class="eyebrow">Server checks</p>
            <ul class="checks">
                <?php foreach ($checks as $c): ?>
                    <li>
                        <span class="dot <?= $c[1] ? 'ok' : 'bad' ?>"><?= $c[1] ? '✓' : '!' ?></span>
                        <span><?= e($c[0]) ?><?= isset($c[3]) && $c[3] ? ' <code>'.e($c[3]).'</code>' : '' ?>
                            <?php if (! $c[1]): ?><span class="hint"><?= e($c[2]) ?></span><?php endif; ?>
                        </span>
                    </li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>
    <p class="muted" style="font-size:13px">Every action is recorded in <code>storage/logs/deploy.log</code>. Remove <code>DEPLOY_KEY</code> from <code>.env</code> to switch this page off.</p>
<?php endif; ?>
</div>
</body>
</html>
