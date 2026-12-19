<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/resource_guard.php');

$id = (int) pathinfo($_SERVER['HTTP_X_FILE_NAME'] ?? '', PATHINFO_FILENAME);
$resource = readResource($conn, $id);
if (!$resource) {
  failResource('Resource not found');
}

$temp = tempnam(sys_get_temp_dir(), 'sjf_resource_');
copy('php://input', $temp);
$kind = resourceFileTypes()[mime_content_type($temp)] ?? '';
if (!$kind) {
  unlink($temp);
  failResource('The file must be a PDF, MP4 or WebM video');
}

$old_path = $resource['file_kind'] ? resourceFilePath($id, $resource['file_kind']) : '';
$path = resourceFilePath($id, $kind);
if (!is_dir(dirname($path))) {
  mkdir(dirname($path), 0777, true);
}
if (!rename($temp, $path) && !(copy($temp, $path) && unlink($temp))) {
  failResource('Unable to save the file');
}
if ($old_path && $old_path !== $path && is_file($old_path)) {
  deleteFile($old_path);
}
runQuery($conn, 'UPDATE sjf_resources SET file_kind = ? WHERE id = ?', $kind, (string) $id);
logChange($conn, 'resource_file', $resource['title'] ?: "resource $id", $resource['file_kind'], $kind);

echo json_encode(array('success' => true));

exit();
