<?php

declare(strict_types=1);

$root = dirname(__DIR__);
$api = $root . DIRECTORY_SEPARATOR . 'bartardigital-api';
$app = $api . DIRECTORY_SEPARATOR . 'app';

if (!is_dir($app)) {
    fwrite(STDERR, "[ERROR] Missing Laravel app directory: {$app}\n");
    exit(1);
}

/** @return list<string> */
function phpFiles(string $directory): array
{
    $files = [];
    $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($directory, FilesystemIterator::SKIP_DOTS));
    foreach ($iterator as $file) {
        if ($file->isFile() && strtolower($file->getExtension()) === 'php') {
            $files[] = $file->getPathname();
        }
    }
    return $files;
}

$classes = [];
foreach (phpFiles($app) as $file) {
    $text = file_get_contents($file) ?: '';
    if (!preg_match('/namespace\s+([^;]+);/', $text, $namespace)) {
        continue;
    }
    if (preg_match_all('/\b(?:class|interface|trait|enum)\s+([A-Za-z_][A-Za-z0-9_]*)/', $text, $matches)) {
        foreach ($matches[1] as $name) {
            $classes[trim($namespace[1]) . '\\' . $name] = $file;
        }
    }
}

$scanDirectories = [$app, $api . DIRECTORY_SEPARATOR . 'routes', $api . DIRECTORY_SEPARATOR . 'database'];
$missingImports = [];
$importCount = 0;
foreach ($scanDirectories as $directory) {
    if (!is_dir($directory)) continue;
    foreach (phpFiles($directory) as $file) {
        $text = file_get_contents($file) ?: '';
        if (!preg_match_all('/^use\s+(App\\\\[^;{]+);/m', $text, $uses)) continue;
        foreach ($uses[1] as $name) {
            $name = trim(preg_split('/\s+as\s+/i', trim($name))[0]);
            if (str_contains($name, ',') || str_contains($name, '\\{')) continue;
            $importCount++;
            if (!isset($classes[$name])) {
                $missingImports[] = [$file, $name];
            }
        }
    }
}

$controllerMethods = [];
$controllerRoot = $app . DIRECTORY_SEPARATOR . 'Http' . DIRECTORY_SEPARATOR . 'Controllers';
foreach (phpFiles($controllerRoot) as $file) {
    $text = file_get_contents($file) ?: '';
    if (!preg_match('/namespace\s+([^;]+);/', $text, $namespace) || !preg_match('/\bclass\s+(\w+)/', $text, $class)) continue;
    $fqcn = trim($namespace[1]) . '\\' . $class[1];
    preg_match_all('/\bfunction\s+(\w+)\s*\(/', $text, $methodMatches);
    $controllerMethods[$fqcn] = array_fill_keys($methodMatches[1], true);
}

$routeIssues = [];
$routeCount = 0;
$routeRoot = $api . DIRECTORY_SEPARATOR . 'routes';
foreach (phpFiles($routeRoot) as $file) {
    $text = file_get_contents($file) ?: '';
    $aliases = [];
    if (preg_match_all('/^use\s+([^;]+);/m', $text, $useMatches)) {
        foreach ($useMatches[1] as $use) {
            $parts = preg_split('/\s+as\s+/i', trim($use));
            $fqcn = trim($parts[0]);
            $alias = isset($parts[1]) ? trim($parts[1]) : substr($fqcn, strrpos($fqcn, '\\') + 1);
            $aliases[$alias] = $fqcn;
        }
    }
    if (preg_match_all('/\[\s*([A-Za-z_][A-Za-z0-9_]*)::class\s*,\s*[\'\"]([^\'\"]+)[\'\"]\s*\]/', $text, $matches, PREG_SET_ORDER)) {
        foreach ($matches as $match) {
            [$all, $alias, $method] = $match;
            $fqcn = $aliases[$alias] ?? null;
            if (!$fqcn || !str_starts_with($fqcn, 'App\\Http\\Controllers\\')) continue;
            $routeCount++;
            if (!isset($controllerMethods[$fqcn])) {
                $routeIssues[] = [$file, $fqcn, $method, 'controller missing'];
            } elseif (!isset($controllerMethods[$fqcn][$method])) {
                $routeIssues[] = [$file, $fqcn, $method, 'method missing'];
            }
        }
    }
}

$creates = [];
$migrationRoot = $api . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'migrations';
foreach (glob($migrationRoot . DIRECTORY_SEPARATOR . '*.php') ?: [] as $file) {
    $text = file_get_contents($file) ?: '';
    if (preg_match_all('/Schema::create\([\'\"]([^\'\"]+)/', $text, $matches)) {
        foreach ($matches[1] as $table) $creates[$table][] = basename($file);
    }
}
$duplicateTables = array_filter($creates, static fn (array $files): bool => count($files) > 1);

$failed = false;
foreach ($missingImports as [$file, $name]) {
    $failed = true;
    fwrite(STDERR, '[MISSING CLASS] ' . str_replace($root . DIRECTORY_SEPARATOR, '', $file) . " -> {$name}\n");
}
foreach ($routeIssues as [$file, $fqcn, $method, $reason]) {
    $failed = true;
    fwrite(STDERR, '[ROUTE ERROR] ' . str_replace($root . DIRECTORY_SEPARATOR, '', $file) . " -> {$fqcn}::{$method} ({$reason})\n");
}
foreach ($duplicateTables as $table => $files) {
    $failed = true;
    fwrite(STDERR, '[MIGRATION DUPLICATE] ' . $table . ' -> ' . implode(', ', $files) . "\n");
}

printf("[OK] Laravel classes: %d; App imports: %d; missing=%d\n", count($classes), $importCount, count($missingImports));
printf("[OK] Laravel route actions checked: %d; issues=%d\n", $routeCount, count($routeIssues));
printf("[OK] Migration tables checked: %d; duplicate creates=%d\n", count($creates), count($duplicateTables));

if ($failed) {
    fwrite(STDERR, "\nLaravel source integrity FAILED.\n");
    exit(1);
}

echo "\nLaravel source integrity PASSED.\n";
