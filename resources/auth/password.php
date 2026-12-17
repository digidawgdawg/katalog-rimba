<?php

use Illuminate\Config\Repository;
use Illuminate\Container\Container;
use Illuminate\Hashing\HashManager;

// Private stdio helper: PHP/Laravel remains the authority for existing password hashes.
if (PHP_SAPI !== 'cli') {
    exit(1);
}

try {
    require dirname(__DIR__, 2).'/vendor/autoload.php';
    $input = json_decode(stream_get_contents(STDIN, 16385), true, 16, JSON_THROW_ON_ERROR);
    if (! is_array($input) || ! is_string($input['password'] ?? null) || strlen($input['password']) > 4096) {
        throw new RuntimeException;
    }
    $configuration = $input['config'] ?? ['driver' => 'bcrypt'];
    if (! in_array($configuration['driver'] ?? '', ['bcrypt', 'argon', 'argon2id'], true)) {
        throw new RuntimeException;
    }
    $container = new Container;
    $container->instance('config', new Repository(['hashing' => $configuration]));
    $hashes = new HashManager($container);
    $hash = $input['hash'] ?? null;
    $driver = is_string($hash) && strlen($hash) <= 1024 ? match (password_get_info($hash)['algoName']) {
        'bcrypt' => 'bcrypt',
        'argon2i' => 'argon',
        'argon2id' => 'argon2id',
        default => null,
    } : null;
    $result = match ($input['operation'] ?? null) {
        'verify' => $driver !== null && $hashes->driver($driver)->check($input['password'], $hash),
        'hash' => $hashes->driver()->make($input['password']),
        default => throw new RuntimeException,
    };
    echo json_encode(['result' => $result], JSON_THROW_ON_ERROR);
} catch (Throwable) {
    // Never print passwords, hashes, framework exceptions or environment values.
    fwrite(STDERR, 'Password operation failed.');
    exit(1);
}
