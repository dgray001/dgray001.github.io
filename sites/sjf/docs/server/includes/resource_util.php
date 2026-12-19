<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/content_read.php');
require_once(__DIR__ . '/migration_util.php');
require_once(__DIR__ . '/changelog_util.php');

function resourceSections(): array {
  return array('christifidelis', 'priests', 'parishes', 'faithful', 'religious', 'position_papers', 'videos');
}

function resourceFileTypes(): array {
  return array('application/pdf' => 'pdf', 'video/mp4' => 'mp4', 'video/webm' => 'webm');
}

function resourcesInDb(mysqli $conn): bool {
  return in_array('004_resources', appliedMigrations($conn), true);
}

function resourceFilePath(int $id, string $kind): string {
  require(__DIR__ . '/config_path.php');
  return $config_path . 'resource_files/' . $id . '.' . $kind;
}

function readResources(mysqli $conn, string $section): array {
  mysqli_set_charset($conn, 'utf8mb4');
  $rows = selectRows($conn, 'SELECT id, title, summary, file_kind FROM sjf_resources WHERE section = ? ORDER BY id DESC', $section);
  return array_map(fn(array $row): array => array(
    'id' => (int) $row['id'], 'title' => $row['title'], 'summary' => $row['summary'] ?? '', 'file_kind' => $row['file_kind'],
  ), $rows);
}

function readResource(mysqli $conn, int $id): ?array {
  mysqli_set_charset($conn, 'utf8mb4');
  return selectRows($conn, 'SELECT id, section, title, summary, file_kind FROM sjf_resources WHERE id = ?', (string) $id)[0] ?? null;
}

function resourceLogFields(array $resource): array {
  return array('section' => $resource['section'], 'title' => $resource['title'], 'summary' => $resource['summary'] ?? '', 'file' => $resource['file_kind']);
}

function runQuery(mysqli $conn, string $sql, string ...$params): void {
  $stmt = mysqli_prepare($conn, $sql);
  mysqli_stmt_bind_param($stmt, str_repeat('s', count($params)), ...$params);
  mysqli_stmt_execute($stmt);
}
