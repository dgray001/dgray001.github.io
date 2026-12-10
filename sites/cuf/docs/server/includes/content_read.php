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

function readHeader(mysqli $conn, string $key): array {
  $row = selectRows($conn, 'SELECT header, header_link FROM cuf_sections WHERE section_key = ?', $key)[0];
  return withoutNulls(array('header' => $row['header'], 'headerlink' => $row['header_link']));
}

function readChapters(mysqli $conn): array {
  $data = readSection($conn, 'chapters');
  $data['content'] = array_map(fn(array $row): array => withoutNulls(array(
    'name' => $row['name'], 'other_lines' => json_decode($row['other_lines'], true),
    'website' => $row['website'], 'email' => $row['email'], 'facebook' => $row['facebook'],
  )), selectRows($conn, 'SELECT * FROM cuf_chapters ORDER BY position'));
  return $data;
}

function readLinks(mysqli $conn): array {
  $groups = array();
  foreach (selectRows($conn, 'SELECT * FROM cuf_links ORDER BY group_position, position') as $row) {
    $groups[$row['group_position']] ??= array('subheader' => $row['group_name'], 'links' => array());
    $groups[$row['group_position']]['links'][] = (object) withoutNulls(array(
      'title' => $row['title'], 'titlelink' => $row['url'], 'description' => $row['description'],
    ));
  }
  return readHeader($conn, 'links') + array('groups' => array_values($groups));
}

function readFaithFactIndex(mysqli $conn): array {
  mysqli_set_charset($conn, 'utf8mb4');
  return array('faith_fact_categories' => selectRows($conn,
    'SELECT slug AS category, display_name AS category_display FROM cuf_faith_fact_categories ORDER BY position'));
}

function readFaithFactCategory(mysqli $conn, string $slug): ?array {
  mysqli_set_charset($conn, 'utf8mb4');
  $category = selectRows($conn, 'SELECT * FROM cuf_faith_fact_categories WHERE slug = ?', $slug)[0] ?? null;
  if (!$category) {
    return null;
  }
  require_once(__DIR__ . '/config_path.php');
  $facts = selectRows($conn, 'SELECT id, title, question, summary, pdf_filename FROM cuf_faith_facts WHERE category_id = ? ORDER BY position, id', (string) $category['id']);
  $facts = array_map(function (array $fact) use ($config_path, $slug): array {
    $fact['has_pdf'] = is_file($config_path . "faith_fact_pdfs/$slug/" . basename($fact['pdf_filename']) . '.pdf');
    unset($fact['pdf_filename']);
    return $fact;
  }, $facts);
  return array('category' => $slug, 'category_display' => $category['display_name'], 'faith_facts' => array_map('withoutNulls', $facts));
}

function readLayWitness(mysqli $conn): array {
  $volumes = array();
  foreach (selectRows($conn, 'SELECT * FROM cuf_lay_witness_issues ORDER BY id') as $row) {
    $volumes[$row['volume']] ??= array('number' => $row['volume'], 'year' => $row['year'], 'issues' => array());
    $volumes[$row['volume']]['issues'][] = withoutNulls(array(
      'number' => $row['issue'], 'title' => $row['title'],
      'insert' => $row['insert_number'], 'addendum' => $row['addendum_number'],
    ));
  }
  return array('volumes' => array_values($volumes));
}

function readContent(mysqli $conn, string $key): array {
  mysqli_set_charset($conn, 'utf8mb4');
  return match ($key) {
    'chapters' => readChapters($conn),
    'links' => readLinks($conn),
    'lay_witness' => readLayWitness($conn),
    default => readSection($conn, $key),
  };
}

function readSection(mysqli $conn, string $key): array {
  $data = readHeader($conn, $key) + array('content' => array());
  foreach (selectRows($conn, 'SELECT * FROM cuf_entries WHERE section_key = ? ORDER BY position', $key) as $row) {
    $entry = (object) withoutNulls(array('title' => $row['title'], 'titlelink' => $row['title_link'], 'description' => $row['description']));
    match ($row['kind']) {
      'item' => $data['content'][] = $entry,
      'subheader' => $data['subheader'] = $entry,
      'empty' => $data['content_empty'] = $entry,
    };
  }
  return $data;
}
