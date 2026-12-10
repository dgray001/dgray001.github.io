<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/faith_fact_guard.php');

$received_data = json_decode(file_get_contents('php://input'), true);

$error = deleteFaithFact($conn, (int) ($received_data['id'] ?? 0));

echo json_encode(array(
  'success' => !$error,
  'error_message' => $error,
));

exit();
