<?php

require_once(__DIR__ . '/../includes/prevent_get.php');

require_once(__DIR__ . '/../includes/config_path.php');
require_once($config_path . '/permissions.php');
require_once(__DIR__ . '/../includes/login_util.php');
require_once(__DIR__ . '/../includes/content_read.php');

// not logged in
if (!loggedIn()) {
  header('location: /server/logout.php?redirect=admin_dashboard');
  exit(1);
}

// logged in but doesn't have permission
if (!hasPermission('changelog',$_SESSION["user_role"])) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'You don\'t have permission to view the changelog',
  ));
  exit(1);
}

$page_size = 50;
$data = json_decode(file_get_contents('php://input'), true);
$offset = max(0, (int) ($data['page'] ?? 0)) * $page_size;
$like = '%' . addcslashes(trim((string) ($data['query'] ?? '')), '%_\\') . '%';

$conn = connectToTable();
mysqli_set_charset($conn, 'utf8mb4');
$where = 'WHERE user_email LIKE ? OR action LIKE ? OR target LIKE ?';
try {
  $total = selectRows($conn, "SELECT COUNT(*) AS n FROM cuf_changelog $where", $like, $like, $like)[0]['n'];
  $rows = selectRows(
    $conn,
    "SELECT id, changed_at, user_email, action, target, old_value, new_value FROM cuf_changelog $where ORDER BY id DESC LIMIT $page_size OFFSET $offset",
    $like, $like, $like
  );
} catch (mysqli_sql_exception $e) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Apply migration 005_changelog first',
  ));
  exit(1);
}

echo json_encode(array(
  'success' => true,
  'data' => array('total' => (int) $total, 'rows' => $rows),
), JSON_INVALID_UTF8_SUBSTITUTE);

exit();
