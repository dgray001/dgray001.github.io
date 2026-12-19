<?php

require_once(__DIR__ . '/force_include.php');

function selectRows(mysqli $conn, string $sql, string ...$params): array {
  $stmt = mysqli_prepare($conn, $sql);
  if ($params) {
    mysqli_stmt_bind_param($stmt, str_repeat('s', count($params)), ...$params);
  }
  mysqli_stmt_execute($stmt);
  return mysqli_fetch_all(mysqli_stmt_get_result($stmt), MYSQLI_ASSOC);
}

function withoutNulls(array $row): array {
  return array_filter($row, fn(mixed $value): bool => $value !== null);
}
