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

$filename = $_SERVER['HTTP_X_FILE_NAME'] ?? '';
if (!isSafePdfPath($filename)) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Invalid file name',
  ));
  exit(1);
}

$in = fopen('php://input', 'r');
$filetype = mime_content_type($in);

if ($filetype !== 'application/pdf') {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Position paper upload must be a pdf',
  ));
  exit(1);
}

require_once(__DIR__ . '/../includes/changelog_util.php');

$path = $_SERVER['DOCUMENT_ROOT'] . '/data/position_papers/' . $filename;
$existed = is_file($path);
$err = forceFilePutContents($path, $in);

if ($err) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Error attempting to create file: ' . $err,
  ));
  exit(1);
}

logChange($conn, 'position_paper_file', $filename, $existed ? $filename : null, $filename);

echo json_encode(array(
  'success' => true,
));

exit();
