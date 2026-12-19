<?php

require_once(__DIR__ . '/includes/prevent_post.php');
require_once(__DIR__ . '/includes/db_connection.php');
require_once(__DIR__ . '/includes/page_content_util.php');

$page = $_GET['page'] ?? '';

if (!isset(pageContentPages()[$page])) {
  header('HTTP/1.0 404 Not Found', TRUE, 404);
  exit();
}

header('Content-Type: application/json');
header('Cache-Control: no-store');

$conn = connectToTable();

echo json_encode(pageContentInDb($conn) ? readPageContent($conn, $page) : array('legacy' => true));

exit();
