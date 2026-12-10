<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/faith_fact_guard.php');

require_once(__DIR__ . '/../includes/util.php');
$data = json_decode(file_get_contents('php://input'), true);
if (!validateData($data, array('category', 'title', 'summary'))) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Bad faith fact data sent to server',
  ));
  exit(1);
}

list($id, $error) = saveFaithFact($conn, $data);

echo json_encode(array(
  'success' => !$error,
  'error_message' => $error,
  'data' => array('id' => $id),
));

exit();
