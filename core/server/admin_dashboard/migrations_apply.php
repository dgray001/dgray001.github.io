<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/require_admin.php');
require_once(__DIR__ . '/../includes/migration_util.php');

$data = json_decode(file_get_contents('php://input'), true);

try {
  $error = applyMigration(connectToTable(), $data['name'] ?? '');
} catch (RuntimeException $e) {
  $error = 'Migration failed: ' . $e->getMessage();
}

echo json_encode(array(
  'success' => !$error,
  'error_message' => $error,
));

exit();
