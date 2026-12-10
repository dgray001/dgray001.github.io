<?php

require_once(__DIR__ . '/includes/prevent_post.php');
require_once(__DIR__ . '/includes/content_save.php');
require_once(__DIR__ . '/includes/content_read.php');

$key = $_GET['key'] ?? '';

if (!in_array($key, array(...contentKeys(), 'faith_facts'), true)) {
  header('HTTP/1.0 404 Not Found', TRUE, 404);
  exit();
}

header('Content-Type: application/json');
header('Cache-Control: no-store');

$category = $_GET['category'] ?? '';
$path = $_SERVER['DOCUMENT_ROOT'] . "/data/$key/" . ($category ?: $key) . '.json';

$body = null;
if ($category === '' || ($key === 'faith_facts' && preg_match('/^[a-z_]+$/', $category))) {
  if (!contentInDb($conn = connectToTable())) {
    $body = is_file($path) ? file_get_contents($path) : null;
  } else if ($key !== 'faith_facts') {
    $body = json_encode(readContent($conn, $key));
  } else {
    $data = $category === '' ? readFaithFactIndex($conn) : readFaithFactCategory($conn, $category);
    $body = $data === null ? null : json_encode($data);
  }
}

if ($body === null) {
  header('HTTP/1.0 404 Not Found', TRUE, 404);
  exit();
}

echo $body;

exit();
