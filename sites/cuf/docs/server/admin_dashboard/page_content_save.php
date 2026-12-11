<?php

require_once(__DIR__ . '/../includes/prevent_get.php');

require_once(__DIR__ . '/../includes/config_path.php');
require_once($config_path . '/permissions.php');
require_once(__DIR__ . '/../includes/login_util.php');
require_once(__DIR__ . '/../includes/page_content_util.php');
require_once(__DIR__ . '/../includes/changelog_util.php');

// not logged in
if (!loggedIn()) {
  header('location: /server/logout.php?redirect=admin_dashboard');
  exit(1);
}

function failPageSave(string $message): void {
  echo json_encode(array(
    'success' => false,
    'error_message' => $message,
  ));
  exit(1);
}

if (!hasPermission('pageContent', $_SESSION["user_role"])) {
  failPageSave('You don\'t have permission to modify page content');
}

$data = json_decode(file_get_contents('php://input'), true);
$page = is_array($data) ? ($data['page'] ?? '') : '';
$error = is_string($page) ? validatePageContent($page, $data) : 'Unknown page';
if ($error) {
  failPageSave($error);
}

$conn = connectToTable();
if (!pageContentInDb($conn)) {
  failPageSave('Apply migration 006_page_content first');
}

$old = readPageContent($conn, $page);
try {
  savePageContent($conn, $page, $data['description'], $data['sections']);
} catch (mysqli_sql_exception $e) {
  mysqli_rollback($conn);
  failPageSave('Unable to save: ' . $e->getMessage());
}
logDiff($conn, 'page_content', $page, $old, readPageContent($conn, $page));

echo json_encode(array(
  'success' => true,
));

exit();
