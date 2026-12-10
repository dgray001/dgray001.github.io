<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/import_util.php');
require_once(__DIR__ . '/cuf_content_import.php');

function orphanFaithFacts(): array {
  return array(
    array(
      'category' => 'groups_and_people',
      'title' => 'LUISA PICCARRETA AND THE “KINGDOM OF THE DIVINE WILL”',
      'question' => '[PLACEHOLDER]',
      'summary' => '',
    ),
    array(
      'category' => 'groups_and_people',
      'title' => 'ST. MARY MAGDALENE',
      'question' => '[PLACEHOLDER]',
      'summary' => '',
    ),
    array(
      'category' => 'liturgy_and_sacraments',
      'title' => 'COMMUNION IN THE HAND',
      'question' => '[PLACEHOLDER]',
      'summary' => '',
    ),
  );
}

function faithFactDbValue(mysqli $conn, string $sql, array $params): ?string {
  $stmt = mysqli_prepare($conn, $sql);
  mysqli_stmt_bind_param($stmt, str_repeat('s', count($params)), ...$params);
  mysqli_stmt_execute($stmt);
  $row = mysqli_fetch_row(mysqli_stmt_get_result($stmt));
  return $row === null ? null : (string) $row[0];
}

function addOrphanFaithFactToDb(mysqli $conn, array $fact): void {
  $category_id = faithFactDbValue($conn, 'SELECT id FROM cuf_faith_fact_categories WHERE slug = ?', array($fact['category']));
  if ($category_id === null) {
    throw new RuntimeException("faith fact category {$fact['category']} not found");
  }
  if (faithFactDbValue($conn, 'SELECT id FROM cuf_faith_facts WHERE category_id = ? AND title = ?', array($category_id, $fact['title'])) !== null) {
    return;
  }
  $position = faithFactDbValue($conn, 'SELECT COUNT(*) FROM cuf_faith_facts WHERE category_id = ? AND title < ?', array($category_id, $fact['title']));
  $shift = mysqli_prepare($conn, 'UPDATE cuf_faith_facts SET position = position + 1 WHERE category_id = ? AND position >= ?');
  mysqli_stmt_bind_param($shift, 'ss', $category_id, $position);
  mysqli_stmt_execute($shift);
  insertRow($conn, 'cuf_faith_facts', array(
    'category_id' => $category_id, 'title' => $fact['title'], 'question' => $fact['question'],
    'summary' => $fact['summary'], 'pdf_filename' => faithFactFilename($fact['title']), 'position' => $position,
  ));
}

function writeDataJson(string $file, mixed $data): void {
  $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  $halved = preg_replace_callback('/^ +/m', fn(array $m): string => str_repeat(' ', intdiv(strlen($m[0]), 2)), $json);
  file_put_contents($_SERVER['DOCUMENT_ROOT'] . '/data/' . $file, $halved . "\n");
}

function addOrphanFaithFactToJson(array $fact): void {
  $file = "faith_facts/{$fact['category']}.json";
  $data = readDataJson($file);
  $titles = array_column($data['faith_facts'], 'title');
  if (in_array($fact['title'], $titles, true)) {
    return;
  }
  $position = count(array_filter($titles, fn(string $title): bool => strcmp($title, $fact['title']) < 0));
  array_splice($data['faith_facts'], $position, 0, array(array(
    'title' => $fact['title'], 'question' => $fact['question'], 'summary' => $fact['summary'],
  )));
  writeDataJson($file, $data);
  $control = readDataJson('data_control.json');
  $control[$file] = time();
  file_put_contents($_SERVER['DOCUMENT_ROOT'] . '/data/data_control.json', json_encode($control));
}

function addOrphanFaithFacts(mysqli $conn): void {
  prepareContentConnection($conn);
  foreach (orphanFaithFacts() as $fact) {
    addOrphanFaithFactToDb($conn, $fact);
    addOrphanFaithFactToJson($fact);
  }
}
