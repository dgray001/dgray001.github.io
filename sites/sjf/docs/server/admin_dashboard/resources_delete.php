<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/resource_guard.php');

$data = json_decode(file_get_contents('php://input'), true);
$id = (int) ($data['id'] ?? 0);
$resource = readResource($conn, $id);
if (!$resource) {
  failResource('Resource not found');
}

$path = $resource['file_kind'] ? resourceFilePath($id, $resource['file_kind']) : '';
if ($path && is_file($path) && deleteFile($path)) {
  failResource('Unable to delete the file');
}
runQuery($conn, 'DELETE FROM sjf_resources WHERE id = ?', (string) $id);
logDiff($conn, 'resource_delete', $resource['title'] ?: "resource $id", resourceLogFields($resource), array());

echo json_encode(array('success' => true));

exit();
