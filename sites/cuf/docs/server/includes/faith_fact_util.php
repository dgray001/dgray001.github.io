<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/file_util.php');
require_once(__DIR__ . '/changelog_util.php');

function faithFactLogFields(string $category, string $title, ?string $question, string $summary): array {
  return array('category' => $category, 'title' => $title, 'question' => $question, 'summary' => $summary);
}

function faithFactPath(string $slug, string $filename): string {
  global $config_path;
  return $config_path . "faith_fact_pdfs/$slug/$filename.pdf";
}

function faithFactById(mysqli $conn, int $id): ?array {
  $sql = 'SELECT f.*, c.slug FROM cuf_faith_facts f JOIN cuf_faith_fact_categories c ON c.id = f.category_id WHERE f.id = ?';
  return selectRows($conn, $sql, (string) $id)[0] ?? null;
}

function faithFactPdfUsers(mysqli $conn, int $category_id, string $filename): int {
  $sql = 'SELECT COUNT(*) AS n FROM cuf_faith_facts WHERE category_id = ? AND pdf_filename = ?';
  return selectRows($conn, $sql, (string) $category_id, $filename)[0]['n'];
}

function runQuery(mysqli $conn, string $sql, ?string ...$params): void {
  $stmt = mysqli_prepare($conn, $sql);
  mysqli_stmt_bind_param($stmt, str_repeat('s', count($params)), ...$params);
  mysqli_stmt_execute($stmt);
}

function deleteFaithFact(mysqli $conn, int $id): string {
  $fact = faithFactById($conn, $id);
  if (!$fact) {
    return 'Faith fact not found';
  }
  $path = faithFactPath($fact['slug'], $fact['pdf_filename']);
  if (is_file($path) && faithFactPdfUsers($conn, $fact['category_id'], $fact['pdf_filename']) === 1 && deleteFile($path)) {
    return 'Unable to delete the PDF';
  }
  runQuery($conn, 'DELETE FROM cuf_faith_facts WHERE id = ?', (string) $id);
  logDiff($conn, 'faith_fact_delete', $fact['title'], faithFactLogFields($fact['slug'], $fact['title'], $fact['question'], $fact['summary']), array());
  return '';
}

function saveFaithFactPdf(mysqli $conn, int $id, string $content): string {
  $fact = faithFactById($conn, $id);
  if (!$fact || str_contains($fact['pdf_filename'], '/')) {
    return 'Faith fact not found, or its title contains "/"';
  }
  if ((new finfo(FILEINFO_MIME_TYPE))->buffer($content) !== 'application/pdf') {
    return 'Faith fact upload must be a pdf';
  }
  $path = faithFactPath($fact['slug'], $fact['pdf_filename']);
  $existed = is_file($path);
  $error = forceFilePutContents($path, $content) ? 'Unable to save the PDF' : '';
  if (!$error) {
    logChange($conn, 'faith_fact_pdf', $fact['title'], $existed ? $fact['pdf_filename'] . '.pdf' : null, $fact['pdf_filename'] . '.pdf');
  }
  return $error;
}

function writeFaithFact(mysqli $conn, ?array $old, int $category, array $fields): int {
  list($title, $question, $summary, $filename) = $fields;
  $position = $old && $old['category_id'] === $category ? $old['position']
    : selectRows($conn, 'SELECT COALESCE(MAX(position) + 1, 0) AS n FROM cuf_faith_facts WHERE category_id = ?', (string) $category)[0]['n'];
  $row = array('category_id' => $category, 'title' => $title, 'question' => $question, 'summary' => $summary,
    'pdf_filename' => $filename, 'position' => $position);
  if (!$old) {
    return insertRow($conn, 'cuf_faith_facts', $row);
  }
  runQuery($conn, 'UPDATE cuf_faith_facts SET category_id = ?, title = ?, question = ?, summary = ?, pdf_filename = ?, position = ? WHERE id = ?',
    ...array_values($row + array('id' => $old['id'])));
  return $old['id'];
}

function moveFaithFactPdf(string $from, string $to, bool $keep_original): string {
  try {
    if (!is_dir(dirname($to))) {
      mkdir(dirname($to), 0777, true);
    }
    $keep_original ? copy($from, $to) : rename($from, $to);
    return '';
  } catch (ErrorException $e) {
    return 'Saved, but unable to rename the PDF';
  }
}

function saveFaithFact(mysqli $conn, array $data): array {
  $title = trim($data['title']);
  $filename = faithFactFilename($title);
  $category = selectRows($conn, 'SELECT id FROM cuf_faith_fact_categories WHERE slug = ?', $data['category'])[0]['id'] ?? null;
  $old = isset($data['id']) ? faithFactById($conn, (int) $data['id']) : null;
  if ($category === null || (isset($data['id']) && !$old)) {
    return array(null, 'Faith fact or category not found');
  }
  $moved = !$old || $old['pdf_filename'] !== $filename || $old['category_id'] !== $category;
  $from = $old ? faithFactPath($old['slug'], $old['pdf_filename']) : '';
  $to = faithFactPath($data['category'], $filename);
  if ($moved && ($filename === '' || str_contains($filename, '/') || faithFactPdfUsers($conn, $category, $filename)
    || (is_file($from) && is_file($to)))) {
    return array(null, 'Title is empty, contains "/", or is already used in this category');
  }
  try {
    $id = writeFaithFact($conn, $old, $category, array($title, $data['question'] ?? null, $data['summary'], $filename));
  } catch (mysqli_sql_exception $e) {
    return array(null, 'Unable to save faith fact: ' . $e->getMessage());
  }
  $old_fields = $old ? faithFactLogFields($old['slug'], $old['title'], $old['question'], $old['summary']) : array();
  logDiff($conn, $old ? 'faith_fact_edit' : 'faith_fact_add', $title, $old_fields, faithFactLogFields($data['category'], $title, $data['question'] ?? null, $data['summary']));
  $error = $moved && is_file($from) ? moveFaithFactPdf($from, $to, faithFactPdfUsers($conn, $old['category_id'], $old['pdf_filename']) > 0) : '';
  return array($id, $error);
}
