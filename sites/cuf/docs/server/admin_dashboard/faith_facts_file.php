<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/faith_fact_guard.php');

$id = (int) pathinfo($_SERVER['HTTP_X_FILE_NAME'] ?? '', PATHINFO_FILENAME);

$error = saveFaithFactPdf($conn, $id, file_get_contents('php://input'));

echo json_encode(array(
  'success' => !$error,
  'error_message' => $error,
));

exit();
