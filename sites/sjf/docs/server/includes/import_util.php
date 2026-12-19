<?php

require_once(__DIR__ . '/force_include.php');

function readDataJson(string $file): mixed {
  $path = $_SERVER['DOCUMENT_ROOT'] . '/data/' . $file;
  $data = is_file($path) ? json_decode(file_get_contents($path), true) : null;
  if ($data === null) {
    throw new RuntimeException("$file: missing or invalid JSON");
  }
  return $data;
}

function insertRow(mysqli $conn, string $table, array $row): int {
  $columns = implode(', ', array_keys($row));
  $marks = implode(', ', array_fill(0, count($row), '?'));
  $stmt = mysqli_prepare($conn, "INSERT INTO $table ($columns) VALUES ($marks)");
  $values = array_values($row);
  mysqli_stmt_bind_param($stmt, str_repeat('s', count($values)), ...$values);
  mysqli_stmt_execute($stmt);
  return mysqli_insert_id($conn);
}

function checkShape(mixed $data, array $required, array $optional, string $where): array {
  if (!is_array($data) || ($missing = array_diff_key($required, $data))) {
    throw new RuntimeException("$where: missing " . implode(', ', array_keys($missing ?? $required)));
  }
  foreach ($data as $key => $value) {
    if (($required[$key] ?? $optional[$key] ?? null) !== get_debug_type($value)) {
      throw new RuntimeException("$where: unexpected field or type for '$key'");
    }
  }
  return $data;
}
