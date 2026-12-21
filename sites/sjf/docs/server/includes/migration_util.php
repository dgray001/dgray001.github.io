<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/migrations.php');

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

function appliedMigrations(mysqli $conn): array {
  if (mysqli_num_rows(mysqli_query($conn, "SHOW TABLES LIKE 'sjf_migrations'")) === 0) {
    return array();
  }
  $result = mysqli_query($conn, 'SELECT name FROM sjf_migrations');
  return array_column(mysqli_fetch_all($result, MYSQLI_ASSOC), 'name');
}

function applyMigration(mysqli $conn, string $name): string {
  if (mysqli_fetch_row(mysqli_query($conn, "SELECT GET_LOCK('sjf_migrations', 0)"))[0] != 1) {
    return 'Another migration is running';
  }
  $pending = array_values(array_diff(array_keys(migrations()), appliedMigrations($conn)));
  if (($pending[0] ?? null) !== $name) {
    return 'Not the next unapplied migration';
  }
  mysqli_begin_transaction($conn);
  foreach (migrations()[$name] as $step) {
    $step instanceof Closure ? $step($conn) : mysqli_query($conn, $step);
  }
  $stmt = mysqli_prepare($conn, 'INSERT INTO sjf_migrations (name, applied_at) VALUES (?, UNIX_TIMESTAMP())');
  mysqli_stmt_bind_param($stmt, 's', $name);
  mysqli_stmt_execute($stmt);
  mysqli_commit($conn);
  return '';
}
