<?php

require_once(__DIR__ . '/../includes/prevent_get.php');

require_once(__DIR__ . '/../includes/config_path.php');
require_once($config_path . '/permissions.php');
require_once(__DIR__ . '/../includes/login_util.php');

// not logged in
if (!loggedIn()) {
  header('location: /server/logout.php?redirect=admin_dashboard');
  exit(1);
}

// logged in but doesn't have permission
if (!hasPermission('positionPapers', $_SESSION["user_role"])) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'You don\'t have permission to modify position papers',
  ));
  exit(1);
}

require_once(__DIR__ . '/../includes/file_util.php');

// get post data
$received_data = json_decode(file_get_contents('php://input'), true);

$filename = $received_data['filename'] ?? '';
if (!str_starts_with($filename, '/data/position_papers/') || !isSafePdfPath($filename)) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Invalid file name',
  ));
  exit(1);
}

$path = $_SERVER['DOCUMENT_ROOT'] . $filename;
if (!is_file($path)) {
  echo json_encode(array(
    'success' => true,
    'data' => array('already_deleted' => true),
  ));
  exit();
}

$err = deleteFile($path);

if ($err) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Error attempting to delete file: ' . $err,
  ));
} else {
  require_once(__DIR__ . '/../includes/changelog_util.php');
  logChange($conn, 'position_paper_file_delete', $filename, $filename);
  echo json_encode(array(
    'success' => true,
  ));
}

exit();
