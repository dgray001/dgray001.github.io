<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/import_util.php');

function contentKeys(): array {
  return array('news', 'jobs_available', 'position_papers', 'prayer', 'involvement', 'chapters', 'links', 'lay_witness');
}

function prepareContentConnection(mysqli $conn): void {
  mysqli_set_charset($conn, 'utf8mb4');
  mysqli_query($conn, "SET SESSION sql_mode = 'STRICT_ALL_TABLES'");
}

function importContent(mysqli $conn, string $key, mixed $json): void {
  match ($key) {
    'chapters' => importChapters($conn, $json),
    'links' => importLinks($conn, $json),
    'lay_witness' => importLayWitness($conn, $json),
    default => importEntries($conn, $key, $json),
  };
}

function importCufContent(mysqli $conn): void {
  prepareContentConnection($conn);
  foreach (contentKeys() as $key) {
    importContent($conn, $key, readDataJson("$key/$key.json"));
  }
  importFaithFacts($conn);
}

function importEntry(mysqli $conn, string $key, string $kind, array $entry, int $position): void {
  checkShape($entry, array(), array('title' => 'string', 'titlelink' => 'string', 'description' => 'string'), "$key $kind $position");
  insertRow($conn, 'cuf_entries', array(
    'section_key' => $key, 'kind' => $kind, 'title' => $entry['title'] ?? null,
    'title_link' => $entry['titlelink'] ?? null, 'description' => $entry['description'] ?? null,
    'position' => $position,
  ));
}

function importEntries(mysqli $conn, string $key, mixed $json): void {
  foreach (importSection($conn, $key, $json) as $position => $entry) {
    importEntry($conn, $key, 'item', $entry, $position);
  }
}

function importSection(mysqli $conn, string $key, mixed $json): array {
  $data = checkShape($json, array('header' => 'string', 'content' => 'array'),
    array('headerlink' => 'string', 'subheader' => 'array', 'content_empty' => 'array'), $key);
  insertRow($conn, 'cuf_sections', array(
    'section_key' => $key, 'header' => $data['header'], 'header_link' => $data['headerlink'] ?? null,
  ));
  foreach (array('subheader' => 'subheader', 'content_empty' => 'empty') as $field => $kind) {
    if (isset($data[$field])) {
      importEntry($conn, $key, $kind, $data[$field], 0);
    }
  }
  return $data['content'];
}

function importChapters(mysqli $conn, mixed $json): void {
  foreach (importSection($conn, 'chapters', $json) as $position => $chapter) {
    checkShape($chapter, array('name' => 'string', 'other_lines' => 'array'),
      array('website' => 'string', 'email' => 'string', 'facebook' => 'string'), "chapters $position");
    insertRow($conn, 'cuf_chapters', array(
      'name' => $chapter['name'], 'other_lines' => json_encode($chapter['other_lines'], JSON_UNESCAPED_UNICODE),
      'website' => $chapter['website'] ?? null, 'email' => $chapter['email'] ?? null,
      'facebook' => $chapter['facebook'] ?? null, 'position' => $position,
    ));
  }
}

function importLinks(mysqli $conn, mixed $json): void {
  $data = checkShape($json, array('header' => 'string', 'groups' => 'array'),
    array('headerlink' => 'string'), 'links');
  insertRow($conn, 'cuf_sections', array(
    'section_key' => 'links', 'header' => $data['header'], 'header_link' => $data['headerlink'] ?? null,
  ));
  foreach ($data['groups'] as $group_position => $group) {
    checkShape($group, array('subheader' => 'string', 'links' => 'array'), array(), "links group $group_position");
    foreach ($group['links'] as $position => $link) {
      checkShape($link, array(), array('title' => 'string', 'titlelink' => 'string', 'description' => 'string'), "links $group_position-$position");
      insertRow($conn, 'cuf_links', array(
        'group_name' => $group['subheader'], 'group_position' => $group_position, 'title' => $link['title'] ?? null,
        'url' => $link['titlelink'] ?? null, 'description' => $link['description'] ?? null, 'position' => $position,
      ));
    }
  }
}

function faithFactFilename(string $title): string {
  $filename = str_replace(array(' ', '-'), '_', trim(strip_tags(mb_strtolower($title))));
  return trim(str_replace(array(':', '?', ',', "'", '"', '.', '‘', '’', '“', '”', '!'), '', $filename));
}

function importFaithFacts(mysqli $conn): void {
  $index = checkShape(readDataJson('faith_facts/faith_facts.json'), array('faith_fact_categories' => 'array'), array(), 'faith_facts');
  $shape = array('category' => 'string', 'category_display' => 'string');
  foreach ($index['faith_fact_categories'] as $position => $category) {
    $slug = checkShape($category, $shape, array(), "faith_facts category $position")['category'];
    $data = checkShape(readDataJson("faith_facts/$slug.json"), $shape + array('faith_facts' => 'array'), array(), $slug);
    $id = insertRow($conn, 'cuf_faith_fact_categories', array(
      'slug' => $slug, 'display_name' => $category['category_display'], 'position' => $position,
    ));
    foreach ($data['faith_facts'] as $i => $fact) {
      checkShape($fact, array('title' => 'string', 'summary' => 'string'), array('question' => 'string'), "$slug $i");
      insertRow($conn, 'cuf_faith_facts', array(
        'category_id' => $id, 'title' => $fact['title'], 'question' => $fact['question'] ?? null,
        'summary' => $fact['summary'], 'pdf_filename' => faithFactFilename($fact['title']), 'position' => $i,
      ));
    }
  }
}

function importLayWitness(mysqli $conn, mixed $json): void {
  $data = checkShape($json, array('volumes' => 'array'), array(), 'lay_witness');
  foreach ($data['volumes'] as $volume) {
    checkShape($volume, array('number' => 'int', 'year' => 'int', 'issues' => 'array'), array(), 'lay_witness volume');
    foreach ($volume['issues'] as $issue) {
      checkShape($issue, array('number' => 'int', 'title' => 'string'),
        array('insert' => 'int', 'addendum' => 'int'), "lay_witness volume {$volume['number']}");
      insertRow($conn, 'cuf_lay_witness_issues', array(
        'volume' => $volume['number'], 'year' => $volume['year'], 'issue' => $issue['number'],
        'title' => $issue['title'], 'insert_number' => $issue['insert'] ?? null,
        'addendum_number' => $issue['addendum'] ?? null,
      ));
    }
  }
}
