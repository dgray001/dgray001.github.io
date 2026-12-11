<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/content_read.php');
require_once(__DIR__ . '/import_util.php');
require_once(__DIR__ . '/migration_util.php');

function pageContentPages(): array {
  return array(
    'about' => array(),
    'involvement' => array('chapters_list'),
    'information_services' => array('faith_fact_categories'),
    'faith_and_life_series' => array(),
    'lay_witness' => array('lay_witness_list'),
  );
}

function pageContentInDb(mysqli $conn): bool {
  return in_array('006_page_content', appliedMigrations($conn), true);
}

function pageContentSlug(string $text): string {
  return trim(preg_replace('/[^a-z0-9]+/', '-', mb_strtolower(strip_tags($text))), '-');
}

function pageContentUniqueAnchor(string $title, int $index, array $used): string {
  $base = pageContentSlug($title) ?: 'section-' . ($index + 1);
  $anchor = $base;
  for ($n = 2; in_array($anchor, $used, true); $n++) {
    $anchor = "$base-$n";
  }
  return $anchor;
}

function pageContentAssignAnchors(array $sections): array {
  $used = array_filter(array_column($sections, 'anchor'));
  foreach ($sections as $index => $section) {
    if (($section['anchor'] ?? '') === '') {
      $sections[$index]['anchor'] = pageContentUniqueAnchor($section['title'], $index, $used);
      $used[] = $sections[$index]['anchor'];
    }
  }
  return $sections;
}

function readPageContent(mysqli $conn, string $page): array {
  mysqli_set_charset($conn, 'utf8mb4');
  $description = selectRows($conn, 'SELECT description FROM cuf_pages WHERE page_key = ?', $page)[0]['description'] ?? '';
  $rows = selectRows($conn, 'SELECT kind, level, anchor, title, special_key, html FROM cuf_page_sections WHERE page_key = ? ORDER BY position', $page);
  $sections = array_map(fn(array $row): array => withoutNulls(array_merge($row, array('level' => (int) $row['level']))), $rows);
  return array('page' => $page, 'description' => $description, 'sections' => $sections);
}

function validatePageSection(mixed $section): string {
  $anchor = is_array($section) ? ($section['anchor'] ?? '') : null;
  if (!is_array($section) || !in_array($section['kind'] ?? null, array('html', 'special'), true)
    || !in_array($section['level'] ?? null, array(2, 3), true) || !is_string($section['title'] ?? null)
    || mb_strlen($section['title']) > 255 || !is_string($anchor)
    || !preg_match('/^([a-z0-9][a-z0-9_-]{0,127})?$/', $anchor)) {
    return 'Bad section sent to server';
  }
  if ($section['kind'] === 'html' && (!is_string($section['html'] ?? null) || strlen($section['html']) > 200000)) {
    return 'Section html is missing or too long';
  }
  return '';
}

function validatePageContent(string $page, mixed $data): string {
  if (!isset(pageContentPages()[$page])) {
    return 'Unknown page';
  }
  $sections = is_array($data) ? ($data['sections'] ?? null) : null;
  if (!is_string($data['description'] ?? null) || mb_strlen($data['description']) > 270) {
    return 'The description must be at most 270 characters';
  }
  if (!is_array($sections) || !array_is_list($sections) || count($sections) > 100) {
    return 'Bad sections sent to server';
  }
  $special_keys = array();
  foreach ($sections as $section) {
    $error = validatePageSection($section);
    if ($error) {
      return $error;
    }
    if ($section['kind'] === 'special') {
      $special_keys[] = $section['special_key'] ?? '';
    }
  }
  $required = pageContentPages()[$page];
  sort($special_keys);
  sort($required);
  $anchors = array_filter(array_column($sections, 'anchor'));
  if ($special_keys !== $required) {
    return 'This page must keep exactly its special sections';
  }
  return count($anchors) === count(array_unique($anchors)) ? '' : 'Section anchors must be unique';
}

function savePageContent(mysqli $conn, string $page, string $description, array $sections): void {
  mysqli_begin_transaction($conn);
  writePageContent($conn, $page, $description, $sections);
  mysqli_commit($conn);
}

function writePageContent(mysqli $conn, string $page, string $description, array $sections): void {
  mysqli_set_charset($conn, 'utf8mb4');
  $stmt = mysqli_prepare($conn, 'INSERT INTO cuf_pages (page_key, description) VALUES (?, ?) ON DUPLICATE KEY UPDATE description = VALUES(description)');
  mysqli_stmt_bind_param($stmt, 'ss', $page, $description);
  mysqli_stmt_execute($stmt);
  $stmt = mysqli_prepare($conn, 'DELETE FROM cuf_page_sections WHERE page_key = ?');
  mysqli_stmt_bind_param($stmt, 's', $page);
  mysqli_stmt_execute($stmt);
  foreach (pageContentAssignAnchors($sections) as $position => $section) {
    insertRow($conn, 'cuf_page_sections', array(
      'page_key' => $page, 'position' => $position, 'kind' => $section['kind'], 'level' => $section['level'],
      'anchor' => $section['anchor'], 'title' => $section['title'],
      'special_key' => $section['kind'] === 'special' ? $section['special_key'] : null,
      'html' => $section['kind'] === 'html' ? $section['html'] : null,
    ));
  }
}
